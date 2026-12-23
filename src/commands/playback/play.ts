import {
  Command,
  type CommandContext,
  createStringOption,
  Declare,
  Embed,
  LocalesT,
  Middlewares,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  addRecentTrack,
  handleAutocomplete
} from '../../playback/autocomplete.ts'
import {
  enqueueTrack,
  ensurePlayerForVoice,
  getQueueCapacity,
  getQueueLoadState,
  maybeStartPlayback
} from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { isInteractionExpired, safeDefer } from '../../shared/interactions.ts'
import { truncate } from '../../shared/format.ts'

const EMBED_COLOR = 0x100e09
const MAX_TITLE_LENGTH = 70

const options = {
  query: createStringOption({
    description: English.options.query,
    locales: { description: 'options.query' },
    required: true,
    autocomplete: handleAutocomplete
  })
}

class Play extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    const { query } = ctx.options
    const t = ctx.t.get(getContextLanguage(ctx))

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const player = await ensurePlayerForVoice(ctx, ctx.channelId)

      if (!player) {
        await ctx.editResponse({ content: t.player.noVoiceChannel })

        return
      }

      if (!getQueueCapacity(player)) {
        await ctx.editResponse({ content: t.errors.limit })

        return
      }

      const state = getQueueLoadState(player)
      const result = await ctx.client.aqua.resolve({
        query,
        requester: ctx.interaction.user
      })

      if (state.cancelled || player.destroyed) {
        await ctx.editResponse({ content: t.errors.cancelled })

        return
      }

      const { tracks, playlistInfo } = result
      const first = tracks[0]

      if (!first) {
        await ctx.editResponse({ content: t.player.noTracksFound })

        return
      }

      const loadType = String(result.loadType || '').toLowerCase()
      const embed = new Embed().setColor(EMBED_COLOR).setTimestamp()
      const userId = ctx.interaction.user.id

      if (loadType === 'track' || loadType === 'search') {
        if (!enqueueTrack(player, first, state)) {
          await ctx.editResponse({ content: t.errors.limit })

          return
        }

        addRecentTrack(userId, first)
        const title = truncate(
          String(first.info?.title || t.player.track),
          MAX_TITLE_LENGTH
        )
        embed.setDescription(
          t.player.trackAdded
            .replace('{title}', title)
            .replace('{uri}', first.info?.uri || '#')
        )
      } else if (loadType === 'playlist' && playlistInfo?.name) {
        let added = 0
        for (const track of tracks) {
          if (enqueueTrack(player, track, state)) {
            added++
          }
        }

        if (!added) {
          await ctx.editResponse({ content: t.errors.limit })

          return
        }

        for (const track of tracks.slice(0, 3)) {
          addRecentTrack(userId, track)
        }
        const playlistName = truncate(
          String(playlistInfo.name),
          MAX_TITLE_LENGTH
        )
        embed.setDescription(
          t.player.playlistAdded
            .replace('{name}', playlistName)
            .replace('{count}', String(added))
            .replace('{uri}', first.info?.uri || '#')
        )

        if (playlistInfo.thumbnail) {
          embed.setThumbnail(playlistInfo.thumbnail)
        }
      } else {
        await ctx.editResponse({ content: t.errors.unsupportedContentType })

        return
      }

      await ctx.editResponse({ embeds: [embed] })
      await maybeStartPlayback(player)
    } catch (err: unknown) {
      if (isExpiredInteraction(err)) {
        return
      }

      console.error(err)

      try {
        await ctx.editOrReply({ content: t.errors.general })
      } catch (err) {
        if (!isInteractionExpired(err)) {
          console.error(err)
        }
      }
    }
  }
}

export default defineCommand(
  Play,
  Declare({ name: 'play', description: English.commands.play }),
  LocalesT(undefined, 'commands.play'),
  Options(options),
  Middlewares(['checkVoice'])
)
