import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  createAttachmentOption,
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
  file: createAttachmentOption({
    description: English.options.file,
    locales: { description: 'options.file' },
    required: true
  })
}

class PlayFile extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    const lang = getContextLanguage(ctx)
    const translations = ctx.t.get(lang)

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const player = await ensurePlayerForVoice(ctx, ctx.channelId)

      if (!player) {
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(translations.player.noVoiceChannel)
              .setColor(0xff5252)
          ],
          flags: 64
        })

        return
      }

      const { file } = ctx.options

      try {
        const { added } = await resolveAndQueue({
          client: ctx.client,
          player,
          query: file.url,
          requester: ctx.interaction.user
        })
        const track = added[0]

        if (!track) {
          await ctx.editOrReply({
            embeds: [
              new Embed()
                .setDescription(translations.player.noTrackFound)
                .setColor(0x100e09)
            ],
            flags: 64
          })

          return
        }

        await maybeStartPlayback(player)
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(translations.player.fileAdded)
              .setColor(0x100e09)
          ],
          flags: 64
        })
      } catch (error) {
        console.error(error)
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(translations.errors.commandError)
              .setColor(0xff5252)
          ],
          flags: 64
        })
      }
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      await ctx.editOrReply({
        embeds: [
          new Embed()
            .setDescription(translations.errors.commandError)
            .setColor(0xff5252)
        ],
        flags: 64
      })
    }
  }
}

export default defineCommand(
  PlayFile,
  Options(options),
  Declare({
    name: 'play-file',
    description: English.commands['play-file']
  }),
  LocalesT(undefined, 'commands.play-file'),
  Cooldown.user(1000 * 60, { uses: 2 }),
  Middlewares(['cooldown', 'checkVoice'])
)
