import { Cooldown } from '@slipher/cooldown'
import {
  ActionRow,
  Button,
  ButtonStyle,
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
import { syncedPages, textPages } from '../../lyrics/pages.ts'
import type { LyricsLine } from '../../lyrics/query.ts'
import { findLyrics } from '../../lyrics/service.ts'
import {
  buildLyricsQueryFromHints,
  extractLyricsSearchHints,
  normalizeLyricsText,
  pickLyricsArtwork
} from '../../lyrics/trackMatching.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import type { Translations } from '../../shared/i18n.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const EMBED_COLOR = 0x100e09
const COLLECTOR_TIMEOUT = 300_000

type LyricsTrackLike = {
  title?: string
  author?: string
  albumArt?: string
}

function createErrorEmbed(message: string, translations: Translations) {
  return new Embed()
    .setColor(0xe74c3c)
    .setTitle(translations.lyrics.error)
    .setDescription(message)
}

function createNavigationRow(
  currentPage: number,
  totalPages: number,
  translations: Translations
) {
  const row = new ActionRow().addComponents(
    new Button()
      .setCustomId('ignore_lyrics_close')
      .setStyle(ButtonStyle.Danger)
      .setLabel(translations.common.close)
  )

  if (totalPages > 1) {
    row.components.unshift(
      new Button()
        .setCustomId('ignore_lyrics_prev')
        .setStyle(ButtonStyle.Primary)
        .setLabel(translations.common.previous)
        .setDisabled(currentPage === 0),
      new Button()
        .setCustomId('ignore_lyrics_page')
        .setLabel(`${currentPage + 1}/${totalPages}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
      new Button()
        .setCustomId('ignore_lyrics_next')
        .setStyle(ButtonStyle.Primary)
        .setLabel(translations.common.next)
        .setDisabled(currentPage === totalPages - 1)
    )
  }

  return row
}

async function displayLyricsUI(
  ctx: CommandContext,
  data: {
    lines: LyricsLine[] | null
    lyrics: string
    title?: string
    artist?: string
    albumArt?: string
    source?: string
  },
  translations: Translations
) {
  const chunks = data.lines ? syncedPages(data.lines) : textPages(data.lyrics)
  const totalPages = chunks.length
  let currentPage = 0

  const createEmbed = () => {
    const header = [data.artist, data.source].filter(Boolean).join(' • ')
    const embed = new Embed()
      .setColor(EMBED_COLOR)
      .setTitle(data.title || translations.lyrics.title)
      .setDescription(
        [
          header ? `*${header}*` : null,
          chunks[currentPage] || translations.lyrics.noLyricsFound
        ]
          .filter(Boolean)
          .join('\n\n')
      )
      .setFooter({
        text: [
          data.lines
            ? translations.lyrics.syncedLyrics
            : translations.lyrics.textLyrics,
          `${translations.common.page} ${currentPage + 1}/${totalPages}`
        ].join(' | ')
      })

    if (data.albumArt) {
      embed.setThumbnail(data.albumArt)
    }

    return embed
  }

  const response = await ctx.editOrReply(
    {
      embeds: [createEmbed()],
      components: [createNavigationRow(currentPage, totalPages, translations)]
    },
    true
  )

  if (!response) {
    return
  }

  const collector = response.createComponentCollector({
    filter: (interaction) =>
      interaction.user.id === ctx.interaction.user.id && interaction.isButton(),
    idle: COLLECTOR_TIMEOUT,
    onStop: async () => {
      await response.edit({ components: [] }).catch(() => null)
    }
  })

  collector.run('ignore_lyrics_prev', async (interaction) => {
    if (currentPage <= 0) {
      return
    }

    currentPage--
    await interaction.update({
      embeds: [createEmbed()],
      components: [createNavigationRow(currentPage, totalPages, translations)]
    })
  })

  collector.run('ignore_lyrics_next', async (interaction) => {
    if (currentPage >= totalPages - 1) {
      return
    }

    currentPage++
    await interaction.update({
      embeds: [createEmbed()],
      components: [createNavigationRow(currentPage, totalPages, translations)]
    })
  })

  collector.run('ignore_lyrics_close', async () => {
    collector.stop()
    await response.delete().catch(() => null)
  })
}

async function fetchLyrics(query: string | undefined, currentTrack: unknown) {
  const hints = extractLyricsSearchHints(currentTrack as LyricsTrackLike)
  const searchQuery = query?.trim() || buildLyricsQueryFromHints(hints)

  if (!searchQuery) {
    return null
  }

  try {
    const result = await findLyrics(searchQuery, hints)

    if (!result?.text && !result?.lines) {
      return null
    }

    return {
      ...result,
      provider: result.source,
      hints,
      searchQuery
    }
  } catch (error) {
    console.error('Lyrics provider error:', error)

    return null
  }
}

function shouldPreferMatchedTrackTitle(
  search: string | undefined,
  matchedTitle: string
) {
  return Boolean(search?.trim()) || normalizeLyricsText(matchedTitle).length > 0
}

const options = {
  search: createStringOption({
    description: English.options.song,
    locales: { description: 'options.song' },
    required: false
  })
}

class LyricsCommand extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    const lang = getContextLanguage(ctx)
    const translations = ctx.t.get(lang)

    if (!(await safeDefer(ctx))) {
      return
    }

    const search = (ctx.options.search || '').trim()
    const player = ctx.guildId ? ctx.client.aqua.players.get(ctx.guildId) : null
    const currentTrack = (player?.current || null) as LyricsTrackLike | null

    if (!search && !currentTrack) {
      await ctx.editOrReply({
        embeds: [
          createErrorEmbed(translations.lyrics.noActivePlayer, translations)
        ]
      })

      return
    }

    try {
      const lyricsResult = await fetchLyrics(search, currentTrack)

      if (!lyricsResult) {
        await ctx.editOrReply({
          embeds: [
            createErrorEmbed(translations.lyrics.noLyricsFound, translations)
          ]
        })

        return
      }

      const displayTitle = shouldPreferMatchedTrackTitle(
        search,
        lyricsResult.track.title
      )
        ? lyricsResult.track.title ||
          currentTrack?.title ||
          translations.lyrics.title
        : currentTrack?.title ||
          lyricsResult.track.title ||
          translations.lyrics.title

      const albumArt =
        pickLyricsArtwork(search, lyricsResult.hints, {
          title: lyricsResult.track.title,
          author: lyricsResult.track.author,
          albumArt: lyricsResult.track.albumArt
        }) || ctx.client.me.avatarURL()

      await displayLyricsUI(
        ctx,
        {
          lyrics: lyricsResult.text || '',
          lines:
            Array.isArray(lyricsResult.lines) && lyricsResult.lines.length > 0
              ? lyricsResult.lines
              : null,
          title: displayTitle,
          artist:
            lyricsResult.track.author ||
            lyricsResult.hints?.artist ||
            translations.common.unknown,
          source: lyricsResult.provider || translations.common.unknown,
          albumArt
        },
        translations
      )
    } catch (error) {
      console.error('Lyrics command error:', error)
      await ctx.editOrReply({
        embeds: [
          createErrorEmbed(translations.lyrics.serviceUnavailable, translations)
        ]
      })
    }
  }
}

export default defineCommand(
  LyricsCommand,
  Cooldown.user(60_000, { uses: 2 }),
  Options(options),
  Declare({
    name: 'lyrics',
    description: English.commands.lyrics
  }),
  LocalesT(undefined, 'commands.lyrics'),
  Middlewares(['cooldown'])
)
