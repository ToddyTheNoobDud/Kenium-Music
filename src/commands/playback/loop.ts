import type { Player } from 'aqualink'
import {
  Command,
  type CommandContext,
  createStringOption,
  Declare,
  Embed,
  LocalesT,
  Middlewares,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { getErrorCode } from '../../shared/interactions.ts'

const options = {
  loop: createStringOption({
    description: English.player.loop,
    locales: { description: 'player.loop' },
    required: true,
    choices: [
      { name: 'none', value: 'none', locales: 'player.none' },
      { name: 'song', value: 'track', locales: 'player.track' },
      { name: 'queue', value: 'queue', locales: 'queue.title' }
    ]
  })
}

class LoopCommand extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    try {
      const { client } = ctx
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)
      const { loop } = ctx.options

      const player = client.aqua.players.get(ctx.guildId || '') as
        | (Player & {
            setLoop(v: number): void
          })
        | undefined

      if (!player) {
        return
      }

      const loopMap: Record<string, number> = { none: 0, track: 1, queue: 2 }
      const loopValue = loopMap[loop] ?? 0
      player.setLoop(loopValue)

      const description =
        loopValue === 0 ? t.player.loopDisabled : t.player.loopEnabled

      await ctx.editOrReply({
        embeds: [new Embed().setColor(0x100e09).setDescription(description)],
        flags: 64
      })
    } catch (error: unknown) {
      if (getErrorCode(error) === 10065) {
        return
      }
    }
  }
}

export default defineCommand(
  LoopCommand,
  Options(options),
  Middlewares(['checkVoice', 'checkPlayer']),
  Declare({
    name: 'loop',
    description: English.commands.loop
  }),
  LocalesT(undefined, 'commands.loop')
)
