import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  Declare,
  MessageFlags,
  Middlewares
} from 'seyfert'
import { startCard } from '../../playback/nowPlaying.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

class NowPlaying extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const { client, guildId } = ctx
      if (!guildId) {
        return
      }

      const player = client.aqua.players.get(guildId)
      if (!player) {
        return
      }

      const track = player.current
      if (!track) {
        await ctx.editOrReply({
          content: ctx.t.get(getContextLanguage(ctx)).player.noTrack,
          flags: MessageFlags.Ephemeral
        })

        return
      }

      if (!(await safeDefer(ctx, true))) {
        return
      }
      await ctx.editOrReply(await startCard(player, track, client, false))
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      throw error
    }
  }
}

export default defineCommand(
  NowPlaying,
  Cooldown.user(1000 * 60, { uses: 2 }),
  Declare({
    name: 'nowplaying',
    description: 'Displays the currently playing song.'
  }),
  Middlewares(['cooldown', 'checkPlayer'])
)
