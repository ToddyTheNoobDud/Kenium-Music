import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { playPreviousTrack } from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class previoiusCmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    const t = ctx.t.get(getContextLanguage(ctx))

    try {
      const { client } = ctx

      const guildId = ctx.guildId

      if (!guildId) {
        return
      }

      const player = client.aqua.players.get(guildId)

      if (!player) {
        return
      }

      const playedPrevious = await playPreviousTrack(player)

      await ctx.editOrReply({
        embeds: [
          new Embed()
            .setDescription(
              !playedPrevious
                ? `❌ ${t.errors.previous}`
                : player.playing
                  ? t.player.previousPlayed
                  : t.player.previousAdded
            )
            .setColor(0x100e09)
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
  previoiusCmds,
  Declare({
    name: 'previous',
    description: English.commands.previous
  }),
  LocalesT(undefined, 'commands.previous'),
  Middlewares(['checkPlayer', 'checkVoice'])
)
