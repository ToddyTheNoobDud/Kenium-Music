import type { Player, Track } from 'aqualink'
import {
  type ComponentInteraction,
  type Message,
  MessageFlags,
  type UsingClient,
  type WebhookMessage
} from 'seyfert'
import { getMemberVoiceState } from '../shared/interactions.ts'
import { authorizeVoiceControl } from '../voice/authorization.ts'
import {
  endedContainer,
  type KaraokeDetails,
  karaokeContainer,
  type LyricLine
} from './karaokeView.ts'
import {
  currentPosition,
  findLyricIndex,
  isPaused,
  lineStart,
  positionSnapshot
} from './timing.ts'

const SESSION_TIMEOUT_MS = 300_000
const SONG_END_BUFFER_MS = 5000
const POSITION_CHECK_MS = 250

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
  timeout: NodeJS.Timeout
  collector: ReturnType<Message['createComponentCollector']>
  trackKey: string
  pendingEdit?: Promise<unknown>
  timing: ReturnType<typeof positionSnapshot>
}

const sessions = new Map<string, KaraokeSession>()

export function autoDelete(message: Pick<Message, 'delete'>) {
  setTimeout(() => message.delete().catch(() => null), 10_000).unref()
}

function trackKey(track: Track | null | undefined) {
  if (!track) {
    return ''
  }

  return [track.uri, track.identifier, track.title, track.author]
    .filter(Boolean)
    .join('|')
}

function readPosition(session: KaraokeSession) {
  const position = currentPosition(session.player, session.timing)
  session.timing = positionSnapshot(session.player, position)

  return position
}

function scheduleRefresh(
  guildId: string,
  session: KaraokeSession,
  endPosition: number
) {
  const next = session.lines[session.lineIndex + 1]
  const nextPosition = next
    ? lineStart(next) - session.editLatencyMs
    : endPosition
  const remaining = nextPosition - readPosition(session)
  const delay = isPaused(session.player)
    ? POSITION_CHECK_MS
    : Math.min(POSITION_CHECK_MS, Math.max(0, remaining))
  session.timer = setTimeout(() => refreshSession(guildId), delay)
  session.timer.unref()
}

async function refreshSession(guildId: string) {
  const session = sessions.get(guildId)

  if (!session || session.pendingEdit) {
    return
  }

  clearTimeout(session.timer)

  if (session.player.destroyed) {
    return cleanupKaraokeSession(guildId)
  }

  if (trackKey(session.player.current) !== session.trackKey) {
    return cleanupKaraokeSession(guildId, 'changed')
  }

  const paused = isPaused(session.player)
  const position = readPosition(session)
  const lastLine = session.lines.at(-1)
  const endPosition = (lastLine ? lineStart(lastLine) : 0) + SONG_END_BUFFER_MS

  if (!paused && position >= endPosition) {
    return cleanupKaraokeSession(guildId, 'finished')
  }

  const displayPosition = position + (paused ? 0 : session.editLatencyMs)
  const index = findLyricIndex(session.lines, displayPosition)

  if (index !== session.lineIndex) {
    const startedAt = Date.now()
    session.lineIndex = index
    session.pendingEdit = session.message.edit({
      components: [karaokeContainer(session.details, session.lines, index)],
      flags: MessageFlags.IsComponentsV2
    })
    try {
      await session.pendingEdit
      session.editLatencyMs = Date.now() - startedAt
    } catch (error) {
      const code = (error as { code?: number }).code

      if (code === 10008 || code === 10065) {
        if (sessions.get(guildId) === session) {
          await cleanupKaraokeSession(guildId)
        }

        return
      }
    } finally {
      session.pendingEdit = undefined
    }
  }

  if (sessions.get(guildId) === session) {
    scheduleRefresh(guildId, session, endPosition)
  }
}

export async function cleanupKaraokeSession(
  guildId: string,
  reason: 'stopped' | 'finished' | 'error' | 'changed' = 'error'
) {
  const session = sessions.get(guildId)

  if (!session) {
    return
  }

  sessions.delete(guildId)
  clearTimeout(session.timer)
  clearTimeout(session.timeout)
  session.collector.stop('cleanup')
  await session.pendingEdit?.catch(() => null)
  await session.message
    .edit({
      components: [endedContainer(reason, session.details.t)],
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
    idle: SESSION_TIMEOUT_MS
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

      await cleanupKaraokeSession(guildId, 'stopped')
      await interaction.write({
        content: `${t.karaoke.sessionEnded} · <@${interaction.user.id}>`,
        flags: 64
      })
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
  const timeout = setTimeout(
    () => cleanupKaraokeSession(guildId, 'finished').catch(() => {}),
    SESSION_TIMEOUT_MS
  )
  timeout.unref()
  sessions.set(guildId, {
    ...start,
    timeout,
    collector,
    trackKey: trackKey(start.player.current),
    timing: positionSnapshot(start.player)
  })
  await Promise.all([eviction, refreshSession(guildId)])
}

export const hasKaraokeSession = (guildId: string) =>
  Boolean(sessions.get(guildId)?.player?.connected)

export function resyncKaraokeSession(guildId: string, position: unknown) {
  const session = sessions.get(guildId)

  if (!session || session.player.destroyed) {
    return
  }

  if (typeof position !== 'number' || !Number.isFinite(position)) {
    return
  }

  session.timing = positionSnapshot(session.player, position)
  void refreshSession(guildId)
}

export async function syncKaraokeSessionTrack(
  guildId: string,
  track: Track | null | undefined
) {
  const session = sessions.get(guildId)

  if (!session) {
    return
  }

  const key = trackKey(track)

  if (!key || key !== session.trackKey) {
    await cleanupKaraokeSession(guildId, 'changed')
  }
}

export async function cleanupAllKaraokeSessions() {
  for (const guildId of [...sessions.keys()]) {
    await cleanupKaraokeSession(guildId)
  }
}
