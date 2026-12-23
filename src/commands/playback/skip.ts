import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class skipCmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const { client } = ctx
      const t = ctx.t.get(getContextLanguage(ctx))

      const player = client.aqua.players.get(ctx.guildId as string)

      if (!player || player.queue.size === 0) {
        await ctx.editOrReply({
          embeds: [
            new Embed().setDescription(t.player.queueEmpty).setColor(0x100e09)
          ],
          flags: 64
        })

        return
      }

      await player.skip()

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.skipped).setColor(0x100e09)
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
  skipCmds,
  Declare({
    name: 'skip',
    description: English.commands.skip
  }),
  LocalesT(undefined, 'commands.skip'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
