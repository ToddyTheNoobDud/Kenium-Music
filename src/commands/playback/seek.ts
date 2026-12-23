import {
  Command,
  type CommandContext,
  createIntegerOption,
  Declare,
  Embed,
  LocalesT,
  Middlewares,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

const options = {
  time: createIntegerOption({
    description: English.options.seconds,
    locales: { description: 'options.seconds' },
    required: true
  })
}

class Seek extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    try {
      const t = ctx.t.get(getContextLanguage(ctx))
      const { client } = ctx

      const guildId = ctx.guildId

      if (!guildId) {
        return
      }

      const player = client.aqua.players.get(guildId)

      if (!player) {
        return
      }

      const { time } = ctx.options

      player.seek(time * 1000)

      await ctx.editOrReply({
        embeds: [
          new Embed().setDescription(t.player.seeked).setColor(0x100e09)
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
  Seek,
  Options(options),
  Declare({
    name: 'seek',
    description: English.commands.seek
  }),
  LocalesT(undefined, 'commands.seek'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
