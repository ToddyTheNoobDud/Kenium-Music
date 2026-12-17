import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  Middlewares
} from 'seyfert'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class shuffleCmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const t = ctx.t.get(getContextLanguage(ctx))
      const { client } = ctx

      const player = client.aqua.players.get(ctx.guildId as string)
      if (!player) {
        return
      }

      player.shuffle()

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.shuffled).setColor(0x100e09)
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
  shuffleCmds,
  Declare({
    name: 'shuffle',
    description: 'shuffle your queue'
  }),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
