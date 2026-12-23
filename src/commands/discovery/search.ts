import type { Track } from 'aqualink'
import {
  type ButtonInteraction,
  Command,
  type CommandContext,
  Container,
  createStringOption,
  Declare,
  LocalesT,
  type Message,
  Middlewares,
  Options,
  type WebhookMessage
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  canUsePlayerControl,
  enqueueTrack,
  ensurePlayerForVoice,
  getQueueCapacity,
  getQueueLoadState,
  maybeStartPlayback
} from '../../playback/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { MUSIC_PLATFORMS } from '../../shared/emojis.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { formatDuration, truncate } from '../../shared/format.ts'
import type { PlayerLike } from '../../shared/helperTypes.ts'
import type { Translations } from '../../shared/i18n.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const CONFIG = Object.freeze({
  INTERACTION_TIMEOUT: 45000,
  MAX_RESULTS: 5,
  BUTTON_STYLE_SELECTION: 2,
  MAX_QUERY_LENGTH: 100,
  MIN_QUERY_LENGTH: 2
})

const REGEX_PATTERNS = Object.freeze({
  CUSTOM_EMOJI: /^<:([a-zA-Z0-9_]+):(\d+)>$/,
  CLEAN_QUERY: /[^\w\s-]/g,
  WHITESPACE: /\s+/g
})

const UI_LIMITS = Object.freeze({
  TITLE: 46,
  AUTHOR: 28
})

const parseEmoji = (emoji: string): { name: string; id?: string } | null => {
  const match = REGEX_PATTERNS.CUSTOM_EMOJI.exec(emoji)

  return match
    ? { name: match[1] as string, id: match[2] as string }
    : { name: emoji }
}

const sanitizeQuery = (query: string): string => {
  return query
    .replace(REGEX_PATTERNS.CLEAN_QUERY, '')
    .replace(REGEX_PATTERNS.WHITESPACE, ' ')
    .trim()
    .slice(0, CONFIG.MAX_QUERY_LENGTH)
}

type MusicPlatform = (typeof MUSIC_PLATFORMS)[keyof typeof MUSIC_PLATFORMS]

type TextDisplayComponent = { type: 10; content: string }
type DividerComponent = { type: 14; divider: true; spacing: 1 | 2 }
type ButtonComponent = {
  type: 2
  custom_id: string
  label: string
  emoji?: { name: string; id?: string }
  style: number
  disabled?: boolean
}
type ActionRowComponent = { type: 1; components: ButtonComponent[] }
type SectionComponent = {
  type: 9
  components: TextDisplayComponent[]
  accessory: ButtonComponent
}

const options = {
  query: createStringOption({
    description: English.options.query,
    locales: { description: 'options.query' },
    required: true
  }),
  platform: createStringOption({
    description: English.options.platform,
    locales: { description: 'options.platform' },
    required: false,
    choices: [
      { name: 'YouTube', value: 'youtube' },
      { name: 'SoundCloud', value: 'soundcloud' },
      { name: 'Spotify', value: 'spotify' },
      { name: 'Deezer', value: 'deezer' }
    ]
  })
}

class SearchCommand extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    const lang = getContextLanguage(ctx)
    const translations = ctx.t.get(lang)
    const { query, platform = 'youtube' } = ctx.options

    // Validate and sanitize query
    const cleanQuery = sanitizeQuery(query)

    if (cleanQuery.length < CONFIG.MIN_QUERY_LENGTH) {
      await ctx.editOrReply({
        content: translations.search.invalidQuery,
        flags: 64
      })

      return
    }

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const player = await this.getOrCreatePlayer(ctx, translations)

      if (!player) {
        return
      }

      // Get the selected platform or default to YouTube
      const platformKey = platform as keyof typeof MUSIC_PLATFORMS
      const selectedPlatform =
        MUSIC_PLATFORMS[platformKey] || MUSIC_PLATFORMS.youtube

      const tracks = await this.searchTracks(
        ctx,
        cleanQuery,
        selectedPlatform.source
      )

      if (!tracks.length) {
        await ctx.editOrReply({
          content: translations.search.noResults,
          flags: 64
        })

        return
      }

      const searchContainer = this.createSearchContainer(
        cleanQuery,
        tracks,
        selectedPlatform,
        translations
      )
      const message = await ctx.editResponse({
        components: [searchContainer],
        flags: 32768 | 64
      })

      this.setupInteractionHandler(
        message,
        ctx,
        cleanQuery,
        tracks,
        translations
      )
    } catch (error: unknown) {
      console.error('Search command error:', error)

      if (isExpiredInteraction(error)) {
        return
      }

      await ctx.editOrReply({
        content: translations.search.genericError,
        flags: 64
      })
    }
  }

  private async getOrCreatePlayer(
    ctx: CommandContext,
    translations: Translations
  ): Promise<PlayerLike | null> {
    try {
      const player = await ensurePlayerForVoice(ctx, ctx.channelId)

      if (!player) {
        await ctx.editOrReply({
          content: translations.search.noVoiceChannel,
          flags: 64
        })

        return null
      }

      return player
    } catch (error) {
      console.error('Failed to create player:', error)
      await ctx.editOrReply({
        content: translations.search.failedToJoinVoice,
        flags: 64
      })

      return null
    }
  }

  private async searchTracks(
    ctx: CommandContext,
    query: string,
    source: string
  ): Promise<Track[]> {
    try {
      const result = await ctx.client.aqua.resolve({
        query,
        source,
        requester: ctx.interaction.user
      })

      return result.tracks.slice(0, CONFIG.MAX_RESULTS)
    } catch (error: unknown) {
      console.error(`Search tracks error for ${source}:`, error)

      return []
    }
  }

  private createTrackLine(
    track: Track,
    index: number,
    platform: MusicPlatform,
    translations: Translations
  ): string {
    const emoji = platform.emoji
    const titleValue = track.title || translations.common.unknown
    const title = truncate(titleValue, UI_LIMITS.TITLE)
    const author = truncate(
      String(track.info?.author || track.author || translations.common.unknown),
      UI_LIMITS.AUTHOR
    )
    const uri = track.uri || '#'
    const length = track.length || 0
    const authorLabel = String(translations.player.author)

    return [
      `**${index + 1}** ${emoji} [\`${title}\`](${uri})`,
      `-# ${formatDuration(length)} | ${authorLabel}: ${author}`
    ].join('\n')
  }

  private createTrackSection(
    track: Track,
    index: number,
    platform: MusicPlatform,
    translations: Translations
  ): SectionComponent {
    return {
      type: 9,
      components: [
        {
          type: 10,
          content: this.createTrackLine(track, index, platform, translations)
        }
      ],
      accessory: {
        type: 2,
        custom_id: `ignore_select_${index}`,
        label: translations.playlist.view.play,
        style: index === 0 ? 1 : CONFIG.BUTTON_STYLE_SELECTION
      }
    }
  }

  private createSearchContainer(
    query: string,
    tracks: Track[],
    platform: MusicPlatform,
    translations: Translations
  ): Container {
    const components: Array<
      | TextDisplayComponent
      | DividerComponent
      | ActionRowComponent
      | SectionComponent
    > = [
      {
        type: 10,
        content: `-# ${translations.options.query} | \`${query}\``
      },
      { type: 1, components: this.createPlatformButtons(platform) },
      { type: 14, divider: true, spacing: 2 },
      ...tracks.flatMap((track, index) => {
        const rows: Array<SectionComponent | DividerComponent> = [
          this.createTrackSection(track, index, platform, translations)
        ]

        if (index < tracks.length - 1) {
          rows.push({ type: 14, divider: true, spacing: 1 })
        }

        return rows
      })
    ]

    return new Container({
      components,
      accent_color: platform.color
    })
  }

  private createPlatformButtons(
    currentPlatform: MusicPlatform
  ): ButtonComponent[] {
    return Object.entries(MUSIC_PLATFORMS).map(([key, platform]) => {
      const emoji = parseEmoji(platform.emoji) || parseEmoji(platform.icon)
      const isActive = platform.name === currentPlatform.name

      return {
        type: 2,
        custom_id: `ignore_platform_${key.toLowerCase()}`,
        label: platform.name,
        ...(emoji && { emoji }),
        style: isActive ? 4 : platform.style,
        disabled: isActive
      }
    })
  }

  private setupInteractionHandler(
    message: Message | WebhookMessage,
    ctx: CommandContext,
    query: string,
    tracks: Track[],
    translations: Translations
  ): void {
    const collector = message.createComponentCollector({
      filter: (i) => i.user.id === ctx.interaction.user.id,
      idle: CONFIG.INTERACTION_TIMEOUT,
      onStop: () => {
        message.delete().catch(() => {
          message.edit({ components: [] }).catch(() => {})
        })
      }
    })
    const register = (
      id: string,
      label: string,
      handle: (button: ButtonInteraction) => Promise<void>
    ) => {
      collector.run(id, async (button: ButtonInteraction) => {
        try {
          await button.deferUpdate()
          await handle(button)
        } catch (error) {
          console.error(`${label} error:`, error)
        }
      })
    }

    for (
      let index = 0;
      index < Math.min(tracks.length, CONFIG.MAX_RESULTS);
      index++
    ) {
      register(`ignore_select_${index}`, 'Track selection', (button) =>
        this.handleTrackSelection(button, ctx, tracks, translations)
      )
    }

    for (const key of Object.keys(MUSIC_PLATFORMS)) {
      register(
        `ignore_platform_${key.toLowerCase()}`,
        'Platform switch',
        (button) =>
          this.handlePlatformSwitch(button, ctx, query, tracks, translations)
      )
    }
  }

  private async handleTrackSelection(
    i: ButtonInteraction,
    ctx: CommandContext,
    tracks: Track[],
    translations: Translations
  ): Promise<void> {
    const guildId = i.guildId ?? ctx.guildId
    const player = guildId ? ctx.client.aqua.players.get(guildId) : undefined

    if (!(await canUsePlayerControl(i, guildId, player)) || !player) {
      return
    }

    const trackIndex = parseInt(i.customId.split('_')[2] || '-1', 10)
    const track = tracks[trackIndex]

    if (!track) {
      return
    }

    if (!getQueueCapacity(player)) {
      await i.followup({
        content: translations.errors.limit,
        flags: 64
      })

      return
    }

    const state = getQueueLoadState(player)
    const result = await ctx.client.aqua.resolve({
      query: track.uri || '',
      requester: i.user
    })
    const freshTrack = result.tracks?.[0]

    if (!freshTrack || !enqueueTrack(player, freshTrack, state)) {
      await i.followup({
        content: state.cancelled
          ? translations.errors.cancelled
          : translations.errors.limit,
        flags: 64
      })

      return
    }

    const titleValue = track.title || translations.common.unknown
    await i.followup({
      content: `${translations.search.trackAdded}: **${titleValue.slice(0, 30)}${titleValue.length > 30 ? '...' : ''}**`,
      flags: 64
    })

    await maybeStartPlayback(player)
  }

  private async handlePlatformSwitch(
    i: ButtonInteraction,
    ctx: CommandContext,
    query: string,
    tracks: Track[],
    translations: Translations
  ): Promise<void> {
    const platformKey = i.customId.split('_')[2] as keyof typeof MUSIC_PLATFORMS
    const newPlatform = MUSIC_PLATFORMS[platformKey]

    if (!newPlatform) {
      return
    }

    try {
      const newTracks = await this.searchTracks(
        ctx,
        query,
        String(newPlatform.source || '')
      )

      if (newTracks.length) {
        tracks.length = 0
        tracks.push(...newTracks)

        const searchContainer = this.createSearchContainer(
          query,
          newTracks,
          newPlatform,
          translations
        )
        await i.editOrReply({ components: [searchContainer], flags: 32768 })
      } else {
        await i.followup({ content: translations.search.noResults, flags: 64 })
      }
    } catch (error) {
      console.error(`Platform switch error:`, error)
      await i.followup({ content: translations.search.searchError, flags: 64 })
    }
  }
}

export default defineCommand(
  SearchCommand,
  Options(options),
  Middlewares(['checkVoice']),
  Declare({
    name: 'search',
    description: English.commands.search
  }),
  LocalesT(undefined, 'commands.search')
)
