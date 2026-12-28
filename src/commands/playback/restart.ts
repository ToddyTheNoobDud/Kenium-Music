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

class restartStuff extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const t = ctx.t.get(getContextLanguage(ctx))
      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      await player.replay()
      resyncKaraokeSession(player, 'seek')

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
