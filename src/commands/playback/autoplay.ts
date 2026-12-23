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

class autoPlaycmd extends Command {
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

      const newState = !player.isAutoplayEnabled
      player.setAutoplay(newState)

      const statusText = newState
        ? t.player.autoplayEnabled
        : t.player.autoplayDisabled

      const embed = new Embed()
        .setColor(newState ? 0x100e09 : 0x100e09)
        .setTitle(t.player.autoplay)
        .setDescription(statusText)
        .setFooter({
          text: t.player.autoplay,
          iconUrl: client.me.avatarURL()
        })
        .setTimestamp()

      await ctx.editOrReply({ embeds: [embed], flags: 64 })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      throw error
    }
  }
}

export default defineCommand(
  autoPlaycmd,
  Declare({
    name: 'autoplay',
    description: English.commands.autoplay
  }),
  LocalesT(undefined, 'commands.autoplay'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
