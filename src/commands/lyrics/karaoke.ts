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
import { findLyricIndex, playbackClock } from '../../lyrics/timing.ts'
import {
  buildLyricsQueryFromHints,
  extractLyricsSearchHints
} from '../../lyrics/trackMatching.ts'
import { resolveBanner } from '../../playback/nowPlaying.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

async function fetchLyrics(track: Track) {
  const hints = extractLyricsSearchHints(track)
  const query = buildLyricsQueryFromHints(hints)

  if (!query) {
    return null
  }

  const result = await findLyrics(query, hints, { requireSynced: true })

  const lines = result?.lines?.filter((line) => cleanLyricText(line.line))

  return lines?.length ? { lines, track: result?.track } : null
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

    const t = getContextTranslations(ctx)
    const sendError = async (text: string) => {
      const message = await ctx.editOrReply(
        {
          components: [errorContainer(text, t)],
          attachments: [],
          flags: MessageFlags.IsComponentsV2
        },
        true
      )
      autoDelete(message)
    }

    const player = ctx.client.aqua.players.get(guildId)

    if (!player?.current || player.destroyed) {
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

    const { url, file } = await resolveBanner(player, track)
    const bannerError = startError()

    if (bannerError) {
      return sendError(bannerError)
    }

    const details = {
      t,
      bannerUrl: url,
      title: result.track?.title || track.title || 'Karaoke',
      artist: result.track?.author || track.author || t.common.unknown,
      artworkUrl:
        result.track?.albumArt ||
        track.info.artworkUrl ||
        track.thumbnail ||
        undefined,
      uri: track.uri || undefined
    }

    const lineIndex = findLyricIndex(
      result.lines,
      playbackClock(player).position
    )
    const sendStartedAt = performance.now()
    const message = await ctx.editOrReply(
      {
        components: [karaokeContainer(details, result.lines, lineIndex)],
        ...(file && { files: [file] }),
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

    if (file) {
      details.bannerUrl =
        message.attachments?.find(
          (item) => item.filename === file.data.filename
        )?.url ?? url
    }

    await startKaraokeSession(ctx.client, guildId, {
      details,
      message,
      lines: result.lines,
      player,
      lineIndex,
      editLatencyMs: performance.now() - sendStartedAt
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
