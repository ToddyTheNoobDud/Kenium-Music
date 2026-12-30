import type { Player, Track } from 'aqualink'
import {
  type AutocompleteInteraction,
  Command,
  type CommandContext,
  Container,
  createStringOption,
  Declare,
  LocalesT,
  MessageFlags,
  Middlewares,
  Options,
  TextDisplay
} from 'seyfert'
import English from '../../languages/en.ts'
import { resyncKaraokeSession } from '../../lyrics/karaokeSession.ts'
import { playbackClock } from '../../lyrics/timing.ts'
import { playbackProgress } from '../../playback/nowPlaying.ts'
import { deferPlayerControl } from '../../playback/playback.ts'
import { parseSeekTime, seekSuggestions } from '../../playback/seekTime.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { formatDuration } from '../../shared/format.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

function jumpDuration(distance: number, language: string) {
  const unit = (value: number, unit: string) =>
    value.toLocaleString(language === 'br' ? 'pt-BR' : language, {
      style: 'unit',
      unit,
      unitDisplay: distance < 60_000 ? 'long' : 'narrow'
    })

  if (distance < 60_000) {
    return unit(distance / 1000, 'second')
  }

  const seconds = Math.floor(distance / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60

  return [
    hours && unit(hours, 'hour'),
    minutes && unit(minutes, 'minute'),
    seconds % 60 && unit(seconds % 60, 'second')
  ]
    .filter(Boolean)
    .join(' ')
}

function canSeek(track: Track) {
  return (
    !track.isStream &&
    track.isSeekable &&
    Number.isFinite(track.length) &&
    track.length > 0
  )
}

// Aqualink updates position on seek but keeps the last node sample's timestamp.
const lastSeek = new WeakMap<Player, { track: Track; at: number }>()

function positionOf(player: Player) {
  const seek = lastSeek.get(player)
  const clock = playbackClock(player)

  if (seek && seek.track === player.current && seek.at > player.timestamp) {
    return Math.floor(player.position + (Date.now() - seek.at) * clock.speed)
  }

  return Math.floor(clock.position)
}

async function suggestPositions(i: AutocompleteInteraction) {
  const player = i.guildId ? i.client.aqua.players.get(i.guildId) : undefined

  if (!player?.current || !canSeek(player.current)) {
    return i.respond([])
  }

  const t = i.client.t(getContextLanguage(i)).get().seek
  const position = positionOf(player)
  const choices = seekSuggestions(
    i.getInput() ?? '',
    position,
    player.current.length
  )

  return i.respond(
    choices.map(({ value, label, target }) => {
      const detail =
        label === 'absolute' || label === 'percent'
          ? value
          : t[label].replace(
              '{time}',
              formatDuration(Math.abs(target - position))
            )

      return { name: `${formatDuration(target)} · ${detail}`, value }
    })
  )
}

const options = {
  time: createStringOption({
    description: English.seek.time,
    locales: { description: 'seek.time' },
    required: true,
    autocomplete: suggestPositions
  })
}

class Seek extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    try {
      const guildId = ctx.guildId!
      const players = ctx.client.aqua.players
      const track = players.get(guildId)?.current
      const language = getContextLanguage(ctx)
      const t = ctx.t.get(language)
      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      if (!track || player.current !== track) {
        return ctx.editOrReply({ content: t.seek.changed })
      }

      if (!canSeek(track)) {
        return ctx.editOrReply({ content: t.seek.unavailable })
      }

      const before = positionOf(player)
      const target = parseSeekTime(ctx.options.time, before, track.length)

      if (target === null) {
        return ctx.editOrReply({
          content: t.seek.invalid.replace('{end}', formatDuration(track.length))
        })
      }

      const at = Date.now()

      try {
        await player.seek(target)
      } catch {
        return ctx.editOrReply({ content: t.seek.failed })
      }

      if (
        players.get(guildId) !== player ||
        player.destroyed ||
        player.current !== track
      ) {
        return ctx.editOrReply({ content: t.seek.changed })
      }

      lastSeek.set(player, { track, at })
      resyncKaraokeSession(player, 'seek')

      const delta = target - before
      const heading = delta > 0 ? `↗ ${t.seek.skipped}` : `↙ ${t.seek.rewound}`
      const note = delta
        ? heading.replace('{time}', jumpDuration(Math.abs(delta), language))
        : ''
      const progress = playbackProgress({
        position: target,
        length: track.length
      })
      const card = new Container().addComponents(
        new TextDisplay().setContent(
          note ? `**${note}**\n${progress}` : progress
        )
      )

      await ctx.editOrReply({
        flags: MessageFlags.IsComponentsV2,
        components: [card.toJSON()],
        allowed_mentions: { parse: [] }
      })
    } catch (error: unknown) {
      if (!isExpiredInteraction(error)) {
        throw error
      }
    }
  }
}

export default defineCommand(
  Seek,
  Options(options),
  Declare({ name: 'seek', description: English.commands.seek }),
  LocalesT(undefined, 'commands.seek'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
