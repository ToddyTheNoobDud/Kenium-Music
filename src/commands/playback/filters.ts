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
import { resyncKaraokeSession } from '../../lyrics/karaokeSession.ts'
import { deferPlayerControl } from '../../playback/playback.ts'
import { EMBED_COLOR } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'

const options = {
  filters: createStringOption({
    description: English.options.filter,
    locales: { description: 'options.filter' },
    required: true,
    choices: [
      { name: '8D', value: '8d', locales: 'filters.8d' },
      { name: 'Equalizer', value: 'equalizer', locales: 'filters.equalizer' },
      { name: 'Karaoke', value: 'karaoke', locales: 'filters.karaoke' },
      { name: 'Timescale', value: 'timescale', locales: 'filters.timescale' },
      { name: 'Tremolo', value: 'tremolo', locales: 'filters.tremolo' },
      { name: 'Vibrato', value: 'vibrato', locales: 'filters.vibrato' },
      { name: 'Rotation', value: 'rotation', locales: 'filters.rotation' },
      {
        name: 'Distortion',
        value: 'distortion',
        locales: 'filters.distortion'
      },
      {
        name: 'Channel Mix',
        value: 'channelMix',
        locales: 'filters.channelMix'
      },
      { name: 'Low Pass', value: 'lowPass', locales: 'filters.lowPass' },
      { name: 'Bassboost', value: 'bassboost', locales: 'filters.bassboost' },
      { name: 'Slowmode', value: 'slowmode', locales: 'filters.slowmode' },
      { name: 'Nightcore', value: 'nightcore', locales: 'filters.nightcore' },
      { name: 'Vaporwave', value: 'vaporwave', locales: 'filters.vaporwave' },
      { name: 'Clear', value: 'clear', locales: 'filters.clear' }
    ] as const
  })
}

class FiltersCommand extends Command {
  public override async run(ctx: CommandContext<typeof options>) {
    try {
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)
      const player = await deferPlayerControl(ctx, t)

      if (!player) {
        return
      }

      const { filters } = ctx.options

      await player.filters.clearFilters()

      switch (filters) {
        case '8d':
          await player.filters.set8D(true)
          break
        case 'equalizer':
          await player.filters.setEqualizer([{ band: 0, gain: 0.5 }])
          break
        case 'karaoke':
          await player.filters.setKaraoke(true)
          break
        case 'timescale':
          await player.filters.setTimescale(true, {
            speed: 1.2,
            pitch: 1.2,
            rate: 1.0
          })
          break
        case 'tremolo':
          await player.filters.setTremolo(true, { depth: 0.5, frequency: 4 })
          break
        case 'vibrato':
          await player.filters.setVibrato(true, { depth: 0.5, frequency: 4 })
          break
        case 'rotation':
          await player.filters.setRotation(true, { rotationHz: 0.2 })
          break
        case 'distortion':
          await player.filters.setDistortion(true, { sinScale: 0.5 })
          break
        case 'channelMix':
          await player.filters.setChannelMix(true, {
            leftToLeft: 0.5,
            leftToRight: 0.5,
            rightToLeft: 0.5,
            rightToRight: 0.5
          })
          break
        case 'lowPass':
          await player.filters.setLowPass(true, { smoothing: 20 })
          break
        case 'bassboost':
          await player.filters.setBassboost(true)
          break
        case 'slowmode':
          await player.filters.setSlowmode(true)
          break
        case 'nightcore':
          await player.filters.setNightcore(true)
          break
        case 'vaporwave':
          await player.filters.setVaporwave(true)
          break
        case 'clear':
          break
        default:
          await ctx.editOrReply({
            content: t.player.filterInvalid,
            flags: 64
          })

          return
      }

      resyncKaraokeSession(player, 'state')
      const filterName = t.filters[filters]
      const appliedText =
        filters === 'clear'
          ? t.player.filtersCleared
          : t.player.filterApplied.replace('{filter}', filterName)

      await ctx.editOrReply({
        embeds: [new Embed().setDescription(appliedText).setColor(EMBED_COLOR)],
        flags: 64
      })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      console.error('filters command error:', error)
    }
  }
}

export default defineCommand(
  FiltersCommand,
  Options(options),
  Declare({
    name: 'filters',
    description: English.commands.filters
  }),
  LocalesT(undefined, 'commands.filters'),
  Middlewares(['checkPlayer', 'checkVoice', 'checkTrack'])
)
