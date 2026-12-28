import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { resyncKaraokeSession } from '../../lyrics/karaokeSession.ts'
import { deferPlayerControl } from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class pauseCmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      if (player.paused) {
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(t.player.alreadyPaused)
              .setColor(0x100e09)
          ],
          flags: 64
        })

        return
      }

      await player.pause(true)
      resyncKaraokeSession(player, 'state')

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.paused).setColor(0x100e09)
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
  pauseCmds,
  Declare({
    name: 'pause',
    description: English.commands.pause
  }),
  LocalesT(undefined, 'commands.pause'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
