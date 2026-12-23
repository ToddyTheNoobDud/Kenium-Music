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
  volume: createIntegerOption({
    description: English.options.volume,
    locales: { description: 'options.volume' },
    max_value: 200,
    min_value: 0,
    required: true
  })
}

class Volume extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    try {
      const { options } = ctx
      const { volume } = options as { volume: number }
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      const player = ctx.client.aqua.players.get(ctx.guildId as string)

      if (!player) {
        return
      }

      if (volume < 0 || volume > 200) {
        return ctx.write({
          embeds: [
            new Embed().setColor(0x100e09).setDescription(t.volume.rangeError)
          ]
        })
      }

      player.setVolume(volume)

      await ctx.editOrReply({
        embeds: [
          new Embed()
            .setDescription(
              t.player.volumeSet.replace('{volume}', volume.toString())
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
  Volume,
  Options(options),
  Declare({
    name: 'volume',
    description: English.commands.volume
  }),
  LocalesT(undefined, 'commands.volume'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
