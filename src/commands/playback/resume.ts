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

class resumecmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const t = ctx.t.get(getContextLanguage(ctx))
      const { client } = ctx

      const player = client.aqua.players.get(String(ctx.guildId))

      if (!player) {
        return
      }

      if (!player.paused) {
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(t.player.alreadyResumed)
              .setColor(0x100e09)
          ],
          flags: 64
        })

        return
      }

      player.pause(false)

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.resumed).setColor(0x100e09)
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
  resumecmds,
  Declare({
    name: 'resume',
    description: English.commands.resume
  }),
  LocalesT(undefined, 'commands.resume'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
