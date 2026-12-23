import type { Player } from 'aqualink'
import {
  type AutocompleteInteraction,
  Command,
  type CommandContext,
  createIntegerOption,
  createStringOption,
  Declare,
  LocalesT,
  Middlewares,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  getQueueItems,
  getQueueSize,
  getTrackTitle
} from '../../playback/nowPlaying.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

async function suggestTracks(
  interaction: AutocompleteInteraction,
  byPosition: boolean
) {
  try {
    const player = interaction.client.aqua.players.get(
      interaction.guildId ?? ''
    )
    const query = interaction.getInput?.()?.toLowerCase() ?? ''
    const results = []
    const limit = byPosition ? 94 : 100

    for (const [index, item] of getQueueItems(player).entries()) {
      const title = getTrackTitle(item)

      if (!title) {
        continue
      }

      if (!title.toLowerCase().includes(query)) {
        continue
      }

      const label =
        title.length > limit ? `${title.slice(0, limit - 3)}...` : title
      const position = index + 1
      results.push(
        byPosition
          ? { name: `${position}. ${label}`, value: position }
          : { name: label, value: title }
      )

      if (results.length === 25) {
        break
      }
    }

    return interaction.respond(results)
  } catch {
    return interaction.respond([])
  }
}

const options = {
  name: createStringOption({
    description: English.options.song,
    locales: { description: 'options.song' },
    required: false,
    autocomplete: (interaction) => suggestTracks(interaction, false)
  }),
  position: createIntegerOption({
    description: English.options.number,
    locales: { description: 'options.number' },
    required: false,
    autocomplete: (interaction) => suggestTracks(interaction, true)
  })
}

class JumpCommand extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    const lang = getContextLanguage(ctx)
    const t = ctx.t.get(lang)
    const player = ctx.client.aqua.players.get(ctx.guildId || '') as
      | Player
      | undefined

    if (getQueueSize(player) === 0) {
      await ctx.editOrReply({
        content: t.jump.noSongsInQueue,
        flags: 64
      })

      return
    }

    const { position, name } = ctx.options

    if (!player) {
      return
    }

    if (!(await safeDefer(ctx, true))) {
      return
    }

    try {
      if (position !== undefined) {
        return await this.handlePositionJump(ctx, player, position)
      }

      if (name) {
        return await this.handleNameJump(ctx, player, name)
      }

      await ctx.editOrReply({
        content: t.jump.specifyPositionOrName,
        flags: 64
      })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      console.error('Jump command error:', error)
      await ctx
        .editOrReply({
          content: t.errors.general,
          flags: 64
        })
        .catch(() => {})
    }
  }

  private async handlePositionJump(
    ctx: CommandContext,
    player: Player,
    position: number
  ): Promise<void> {
    const t = ctx.t.get(getContextLanguage(ctx))
    const queueLength = getQueueSize(player)

    if (position < 1 || position > queueLength) {
      const errorMsg = t.player.invalidPosition.replace(
        '{max}',
        String(queueLength)
      )

      await ctx.editOrReply({
        content: errorMsg,
        flags: 64
      })

      return
    }

    if (position === 1) {
      await ctx.editOrReply({
        content: t.player.alreadyAtPosition,
        flags: 64
      })

      return
    }

    const itemsToRemove = position - 1

    for (let i = 0; i < itemsToRemove; i++) {
      player.queue.dequeue()
    }

    await player.stop()
    await player.play()

    const successMsg = t.player.jumpedTo.replace('{position}', String(position))

    await ctx.editOrReply({ content: successMsg, flags: 64 })
  }

  private async handleNameJump(
    ctx: CommandContext,
    player: Player,
    name: string
  ): Promise<void> {
    const t = ctx.t.get(getContextLanguage(ctx))
    const songIndex = getQueueItems(player).findIndex(
      (song) => getTrackTitle(song) === name
    )

    if (songIndex === -1) {
      const errorMsg = t.player.songNotFound.replace('{title}', name)

      await ctx.editOrReply({
        content: errorMsg,
        flags: 64
      })

      return
    }

    if (getTrackTitle(player.current) === name) {
      const alreadyPlayingMsg = t.player.alreadyPlaying.replace('{title}', name)

      await ctx.editOrReply({
        content: alreadyPlayingMsg,
        flags: 64
      })

      return
    }

    for (let i = 0; i < songIndex; i++) {
      player.queue.dequeue?.()
    }

    await player.stop()
    await player.play()

    const successMsg = t.player.jumpedToSong.replace('{title}', name)

    await ctx.editOrReply({ content: successMsg, flags: 64 })
  }
}

export default defineCommand(
  JumpCommand,
  Middlewares(['checkPlayer', 'checkVoice']),
  Options(options),
  Declare({
    name: 'jump',
    description: English.commands.jump
  }),
  LocalesT(undefined, 'commands.jump')
)
