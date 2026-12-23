import { Cooldown } from '@slipher/cooldown'
import type { Track } from 'aqualink'
import {
  Command,
  type CommandContext,
  Declare,
  LocalesT,
  MessageFlags,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  autoDelete,
  cleanupKaraokeSession,
  hasKaraokeSession,
  startKaraokeSession
} from '../../lyrics/karaokeSession.ts'
import {
  cleanLyricText,
  errorContainer,
  karaokeContainer
} from '../../lyrics/karaokeView.ts'
import { findLyrics } from '../../lyrics/service.ts'
import {
  estimatedPosition,
  findLyricIndex,
  lineStart
} from '../../lyrics/timing.ts'
import {
  buildLyricsQueryFromHints,
  extractLyricsSearchHints
} from '../../lyrics/trackMatching.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

async function fetchLyrics(track: Track | null) {
  const hints = extractLyricsSearchHints(track)
  const query = buildLyricsQueryFromHints(hints)

  if (!query) {
    return null
  }

  const result = await findLyrics(query, hints, { requireSynced: true })

  if (!result?.lines) {
    return null
  }

  const lines = result.lines
    .filter((line) => cleanLyricText(line.line))
    .sort((a, b) => lineStart(a) - lineStart(b))

  if (!lines.length) {
    return null
  }

  return { lines, track: result.track }
}

class KaraokeCommand extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    if (!(await safeDefer(ctx))) {
      return
    }

    const guildId = ctx.guildId

    if (!guildId) {
      return
    }

    const lang = getContextLanguage(ctx)
    const t = ctx.t.get(lang)
    const sendError = async (text: string) => {
      const message = await ctx.editOrReply(
        {
          components: [errorContainer(text, lang, ctx)],
          flags: MessageFlags.IsComponentsV2
        },
        true
      )
      autoDelete(message)
    }

    const player = ctx.client.aqua.players.get(guildId)

    if (!player) {
      return sendError(t.karaoke.noActivePlayer)
    }

    if (hasKaraokeSession(guildId)) {
      return sendError(t.karaoke.sessionAlreadyActive)
    }

    const track = player.current
    const startError = () => {
      if (player.destroyed || ctx.client.aqua.players.get(guildId) !== player) {
        return t.karaoke.noActivePlayer
      }

      if (player.current !== track) {
        return t.karaoke.changed
      }

      if (hasKaraokeSession(guildId)) {
        return t.karaoke.sessionAlreadyActive
      }
    }

    await cleanupKaraokeSession(guildId)

    const result = await fetchLyrics(track)
    const lookupError = startError()

    if (lookupError) {
      return sendError(lookupError)
    }

    if (!result) {
      return sendError(t.karaoke.noLyricsAvailable)
    }

    const details = {
      t,
      title: result.track?.title || track?.title || 'Karaoke',
      artist: result.track?.author || track?.author || t.common.unknown,
      artworkUrl:
        result.track?.albumArt ||
        track?.info?.artworkUrl ||
        track?.thumbnail ||
        undefined,
      uri: track?.info?.uri || track?.uri || undefined
    }

    const lineIndex = findLyricIndex(result.lines, estimatedPosition(player))
    const sendStartedAt = Date.now()
    const message = await ctx.editOrReply(
      {
        components: [karaokeContainer(details, result.lines, lineIndex)],
        flags: MessageFlags.IsComponentsV2
      },
      true
    )

    if (!message) {
      return
    }

    const replyError = startError()

    if (replyError) {
      return sendError(replyError)
    }

    await startKaraokeSession(ctx.client, guildId, {
      details,
      message,
      lines: result.lines,
      player,
      lineIndex,
      editLatencyMs: Date.now() - sendStartedAt
    })
  }
}

export default defineCommand(
  KaraokeCommand,
  Cooldown.user(60000, { uses: 2 }),
  Declare({ name: 'karaoke', description: English.commands.karaoke }),
  LocalesT(undefined, 'commands.karaoke'),
  Middlewares(['cooldown', 'checkPlayer', 'checkVoice', 'checkTrack'])
)
