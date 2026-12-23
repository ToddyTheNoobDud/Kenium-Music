import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { dropPendingPlaylistLoads } from '../../playlists/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class clearcmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const { client } = ctx
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      const guildId = ctx.guildId

      if (!guildId) {
        return
      }

      const player = client.aqua.players.get(guildId)

      if (!player) {
        return
      }

      dropPendingPlaylistLoads(player)

      if (!player.hasQueue || player.queue.size === 0) {
        await ctx.editOrReply({
          embeds: [
            new Embed().setDescription(t.player.queueEmpty).setColor(0x100e09)
          ],
          flags: 64
        })

        return
      }

      player.queue.clear()

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.queueCleared).setColor(0x100e09)
        ],
        flags: 64
      })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      throw error
    }
  }
}

export default defineCommand(
  clearcmds,
  Declare({
    name: 'clear',
    description: English.commands.clear
  }),
  LocalesT(undefined, 'commands.clear'),
  Middlewares(['checkPlayer', 'checkVoice'])
)
