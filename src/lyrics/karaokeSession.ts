import type { Player, Track } from 'aqualink'
import {
  type ComponentInteraction,
  type Message,
  MessageFlags,
  type UsingClient,
  type WebhookMessage
} from 'seyfert'
import { extractDiscordApiCode } from '../shared/errorGuard.ts'
import { getMemberVoiceState } from '../shared/interactions.ts'
import { authorizeVoiceControl } from '../voice/authorization.ts'
import {
  endedContainer,
  type KaraokeDetails,
  type KaraokeEnd,
  karaokeContainer,
  type LyricLine
} from './karaokeView.ts'
import {
  currentPosition,
  findLyricIndex,
  lineStart,
  playbackClock
} from './timing.ts'

// Interaction webhooks expire after 15 minutes. Leave time for cleanup.
const SESSION_TIMEOUT_MS = 14 * 60_000
const SONG_END_BUFFER_MS = 5000
const MAX_LEAD_MS = 500

interface KaraokeStart {
  details: KaraokeDetails
  message: Message | WebhookMessage
  lines: LyricLine[]
  player: Player
  lineIndex: number
  editLatencyMs: number
}

interface KaraokeSession extends KaraokeStart {
  timer?: NodeJS.Timeout
  collector: ReturnType<Message['createComponentCollector']>
  track: Track | null
  pendingEdit?: Promise<unknown>
  clock: ReturnType<typeof playbackClock>
  endPosition: number
}

const sessions = new Map<string, KaraokeSession>()

export function autoDelete(message: Pick<Message, 'delete'>) {
  setTimeout(() => message.delete().catch(() => null), 10_000).unref()
}

async function refreshSession(
  guildId: string,
  allowRewind = false
): Promise<void> {
  const session = sessions.get(guildId)

  if (!session || session.pendingEdit) {
    return
  }

  clearTimeout(session.timer)

  if (session.player.destroyed) {
    return cleanupKaraokeSession(guildId)
  }

  if (session.player.current !== session.track) {
    return cleanupKaraokeSession(guildId, 'changed')
  }

  const { clock, endPosition, lines, editLatencyMs } = session
  const position = currentPosition(clock)

  if (clock.speed && position >= endPosition) {
    return cleanupKaraokeSession(guildId, 'finished')
  }

  const predicted = findLyricIndex(
    lines,
    position + editLatencyMs * clock.speed
  )
  // A faster edit can reduce the lead. Only a clock correction can rewind lyrics.
  const index = allowRewind ? predicted : Math.max(session.lineIndex, predicted)

  if (index === session.lineIndex) {
    if (clock.speed) {
      const next = lines[index + 1]
      const delay = next
        ? (lineStart(next) - position) / clock.speed - editLatencyMs
        : (endPosition - position) / clock.speed
      session.timer = setTimeout(
        () => refreshSession(guildId),
        Math.max(1, Math.ceil(delay))
      )
      session.timer.unref()
    }

    return
  }

  const startedAt = performance.now()
  session.pendingEdit = session.message.edit({
    components: [karaokeContainer(session.details, lines, index)],
    flags: MessageFlags.IsComponentsV2
  })

  try {
    await session.pendingEdit
    session.lineIndex = index
    const sample = Math.min(MAX_LEAD_MS, performance.now() - startedAt)
    session.editLatencyMs = editLatencyMs
      ? 0.8 * editLatencyMs + 0.2 * sample
      : sample
  } catch (error) {
    if (sessions.get(guildId) !== session) {
      return
    }

    const code = extractDiscordApiCode(error)

    if (code === 10008 || code === 10065 || code === 10015) {
      return cleanupKaraokeSession(guildId)
    }

    // Retry on the next player update instead of creating another retry loop.
    return
  } finally {
    session.pendingEdit = undefined
  }

  // A seek or a new node sample may have arrived during the edit.
  if (sessions.get(guildId) === session) {
    return refreshSession(guildId, session.clock !== clock)
  }
}

export async function cleanupKaraokeSession(
  guildId: string,
  reason: KaraokeEnd = 'error'
) {
  const session = sessions.get(guildId)

  if (!session) {
    return
  }

  sessions.delete(guildId)
  clearTimeout(session.timer)
  session.collector.stop('cleanup')
  await session.pendingEdit?.catch(() => null)
  await session.message
    .edit({
      components: [endedContainer(session.details, reason)],
      attachments: [],
      allowed_mentions: { parse: [] },
      flags: MessageFlags.IsComponentsV2
    })
    .catch(() => null)
  autoDelete(session.message)
}

function stopCollector(
  client: UsingClient,
  guildId: string,
  start: KaraokeStart
) {
  const collector = start.message.createComponentCollector({
    filter: (i) => i.isButton() && i.customId === 'ignore_karaoke-stop',
    timeout: SESSION_TIMEOUT_MS,
    onStop: (reason) => {
      if (sessions.get(guildId)?.message === start.message) {
        void cleanupKaraokeSession(
          guildId,
          reason === 'timeout' ? 'finished' : 'error'
        )
      }
    }
  })
  collector.run<ComponentInteraction>(
    'ignore_karaoke-stop',
    async (interaction) => {
      const voice = await getMemberVoiceState(interaction)
      const player = client.aqua.players.get(guildId)
      const { t } = start.details
      const auth = authorizeVoiceControl({
        guildId,
        memberChannelId: voice?.channelId ?? null,
        playerChannelId: player?.voiceChannel ?? null,
        hasPlayer: Boolean(player),
        requirePlayer: true,
        playerDestroyed: player?.destroyed === true
      })

      if (
        !auth.ok ||
        player !== start.player ||
        sessions.get(guildId)?.message !== start.message
      ) {
        await interaction.write({ content: t.errors.sameVoice, flags: 64 })

        return
      }

      await Promise.all([
        interaction.deferUpdate(),
        cleanupKaraokeSession(guildId, { stoppedBy: interaction.user.id })
      ])
    }
  )

  return collector
}

export async function startKaraokeSession(
  client: UsingClient,
  guildId: string,
  start: KaraokeStart
) {
  // Cleanup removes the old entry synchronously. Register before yielding so
  // another command cannot take the same guild or exceed the session limit.
  const oldest = sessions.size >= 100 ? sessions.keys().next().value : undefined
  const eviction = oldest ? cleanupKaraokeSession(oldest) : undefined

  const collector = stopCollector(client, guildId, start)
  const last = start.lines.at(-1)
  sessions.set(guildId, {
    ...start,
    collector,
    track: start.player.current,
    editLatencyMs: Math.min(MAX_LEAD_MS, start.editLatencyMs),
    endPosition: (last ? lineStart(last) : 0) + SONG_END_BUFFER_MS,
    clock: playbackClock(start.player)
  })
  await Promise.all([eviction, refreshSession(guildId)])
}

export const hasKaraokeSession = (guildId: string) =>
  Boolean(sessions.get(guildId)?.player?.connected)

export function resyncKaraokeSession(
  player: Player,
  change: 'update' | 'seek' | 'state'
) {
  const guildId = player.guildId

  if (!guildId) {
    return
  }

  const session = sessions.get(guildId)

  if (!session || session.player !== player || player.destroyed) {
    return
  }

  if (change !== 'state' && !Number.isFinite(player.position)) {
    return
  }

  const position =
    change === 'state'
      ? currentPosition(session.clock)
      : change === 'seek'
        ? player.position
        : undefined
  session.clock = playbackClock(player, position)
  void refreshSession(guildId, true)
}

export async function syncKaraokeSessionTrack(
  guildId: string,
  track: Track | null | undefined
) {
  const session = sessions.get(guildId)

  if (!session) {
    return
  }

  if (!track || track !== session.track) {
    await cleanupKaraokeSession(guildId, 'changed')
  }
}

export async function cleanupAllKaraokeSessions() {
  for (const guildId of [...sessions.keys()]) {
    await cleanupKaraokeSession(guildId)
  }
}
