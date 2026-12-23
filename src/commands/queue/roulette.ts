import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { deferPlayerControl, moveToFront } from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

class roulettecmds extends Command {
  public override async run(ctx: CommandContext) {
    try {
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      const queue = player.queue

      if (queue.size === 0) {
        return ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(`❌ ${t.player.queueEmpty}`)
              .setColor(0xff0000)
          ],
          flags: 64
        })
      }

      const randomIndex = Math.floor(Math.random() * queue.size)
      const randomTrack = queue.at(randomIndex)

      if (!randomTrack) {
        return
      }

      moveToFront(queue, randomIndex)

      await player.stop()
      await player.play()

      const trackTitle = randomTrack.info?.title || 'Unknown Track'
      const trackAuthor = randomTrack.info?.author || 'Unknown Artist'

      return ctx.editOrReply({
        embeds: [
          new Embed()
            .setDescription(
              t.roulette.playingRandom
                .replace('{title}', trackTitle)
                .replace('{author}', trackAuthor)
            )
            .setColor(0x00ff00)
            .setFooter({
              text: `Position: ${randomIndex + 1}/${queue.size + 1}`
            })
        ],
        flags: 64
      })
    } catch (error: unknown) {
      console.error('Roulette command error:', error)
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      return ctx.editOrReply({
        embeds: [
          new Embed()
            .setDescription(`❌ ${t.roulette.error}`)
            .setColor(0xff0000)
        ],
        flags: 64
      })
    }
  }
}

export default defineCommand(
  roulettecmds,
  Declare({
    name: 'roulette',
    description: English.commands.roulette
  }),
  LocalesT(undefined, 'commands.roulette'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
