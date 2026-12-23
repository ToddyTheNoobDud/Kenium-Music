import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { deferPlayerControl } from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class destroycmd extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const { client } = ctx
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      try {
        await player.destroy()
      } catch (error) {
        client.logger.warn(`Failed to destroy player in ${ctx.guildId}`, error)
        await ctx.editOrReply({
          content: player.destroyed ? t.player.cleanupFailed : t.errors.general,
          flags: 64
        })

        return
      }

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.destroyed).setColor(0x100e09)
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
  destroycmd,
  Declare({
    name: 'destroy',
    description: English.commands.destroy
  }),
  LocalesT(undefined, 'commands.destroy'),
  Middlewares(['checkPlayer', 'checkVoice'])
)
