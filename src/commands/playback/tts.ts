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
import {
  ensurePlayerForVoice,
  maybeStartPlayback,
  resolveAndQueue
} from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const options = {
  tts: createStringOption({
    description: English.options.text,
    locales: { description: 'options.text' },
    required: true,
    max_length: 500,
    min_length: 1
  })
}

class TTSCommand extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    const t = ctx.t.get(getContextLanguage(ctx))
    try {
      const { tts } = ctx.options

      if (!(await safeDefer(ctx, true))) {
        return
      }

      const player = await ensurePlayerForVoice(ctx, ctx.channelId)

      if (!player) {
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(t.player.noVoiceChannel)
              .setColor(0xff5252)
          ],
          flags: 64
        })

        return
      }

      const { added } = await resolveAndQueue({
        client: ctx.client,
        player,
        query: tts,
        source: 'speak',
        requester: ctx.interaction.user
      })

      if (!added.length) {
        await ctx.editOrReply({
          content: t.player.noTrackFound,
          flags: 64
        })

        return
      }

      await maybeStartPlayback(player)
      await ctx.editOrReply({
        content: t.tts.generated,
        flags: 64
      })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      console.error(error)

      try {
        await ctx.editOrReply({ content: t.errors.general })
      } catch (innerErr) {
        if (isExpiredInteraction(innerErr)) {
          return
        }
      }
    }
  }
}

export default defineCommand(
  TTSCommand,
  Options(options),
  Middlewares(['checkVoice']),
  Declare({
    name: 'tts',
    description: English.commands.tts
  }),
  LocalesT(undefined, 'commands.tts')
)
