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

class restartStuff extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const t = ctx.t.get(getContextLanguage(ctx))
      const { client } = ctx

      const player = client.aqua.players.get(String(ctx.guildId))

      if (!player) {
        return
      }

      player.replay()

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.restarted).setColor(0x100e09)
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
  restartStuff,
  Declare({
    name: 'restart',
    description: English.commands.restart
  }),
  LocalesT(undefined, 'commands.restart'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
