import {
  ActionRow,
  ButtonStyle,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  StringSelectMenu,
  StringSelectOption,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { ICONS, LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  createButtons,
  createEmbed,
  extractYouTubeId,
  formatDuration,
  handlePlaylistAutocomplete
} from '../../shared/utils.ts'
import {
  getPlaylistsCollection,
  getPlaylistTracks,
  getTracksCollection
} from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: false,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  })
}

function createSelectMenu(
  customId: string,
  placeholder: string,
  opts: Array<{
    label: string
    value: string
    description?: string
    emoji?: string
  }>
) {
  const menu = new StringSelectMenu()
    .setCustomId(customId)
    .setPlaceholder(placeholder)

  for (const opt of opts) {
    const option = new StringSelectOption()
      .setLabel(opt.label)
      .setValue(opt.value)
    if (opt.description) {
      option.setDescription(opt.description)
    }

    if (opt.emoji) {
      option.setEmoji(opt.emoji)
    }
    menu.addOption(option)
  }

  return new ActionRow().addComponents(menu)
}

function getSourceIcon(uri: string): string {
  if (!uri) {
    return ICONS.music
  }

  if (uri.includes('youtube.com') || uri.includes('youtu.be')) {
    return ICONS.youtube
  }

  if (uri.includes('spotify.com')) {
    return ICONS.spotify
  }

  if (uri.includes('soundcloud.com')) {
    return ICONS.soundcloud
  }

  return ICONS.music
}

class ViewCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName } = ctx.options
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.view
    const userId = ctx.author.id

    if (!playlistName) {
      const page = 1
      const pageSize = 25
      const playlists = getPlaylistsCollection().find(
        { userId },
        {
          sort: { lastModified: -1 },
          limit: pageSize,
          skip: (page - 1) * pageSize,
          fields: [
            '_id',
            'name',
            'totalDuration',
            'lastModified',
            'createdAt',
            'playCount',
            'trackCount'
          ]
        }
      )
      if (!playlists.length) {
        const embed = createEmbed(
          'info',
          t.noPlaylists,
          t.noPlaylistsDesc,
          [
            {
              name: `${ICONS.info} ${t.gettingStarted}`,
              value: t.gettingStartedDesc
            }
          ],
          ctx.client.me?.avatarURL()
        )

        return ctx.write({ embeds: [embed], flags: 64 })
      }

      const embed = createEmbed(
        'primary',
        t.yourPlaylists,
        `**${playlists.length}**`,
        [],
        ctx.client.me?.avatarURL()
      )
      playlists.slice(0, 10).forEach((playlist) => {
        const duration = formatDuration(playlist.totalDuration || 0)
        const lastMod = new Date(
          playlist.lastModified || playlist.createdAt
        ).toLocaleDateString()
        const trackCount = playlist.trackCount || 0
        embed.addFields({
          name: `${ICONS.playlist} ${playlist.name}`,
          value: `${ICONS.tracks} ${trackCount} ${lang.playlist.tracks} - ${ICONS.duration} ${duration}\n${ICONS.info} ${lang.playlist.modified}: ${lastMod}`,
          inline: true
        })
      })

      const selectOptions = playlists.slice(0, 25).map((playlist) => ({
        label: playlist.name,
        value: playlist._id,
        description: `${playlist.trackCount || 0} ${lang.playlist.tracks} - ${formatDuration(playlist.totalDuration || 0)}`,
        emoji: ICONS.playlist
      }))
      const components =
        selectOptions.length > 0
          ? [
              createSelectMenu(
                `playlist:select:${userId}`,
                t.choosePlaylist,
                selectOptions
              )
            ]
          : []

      return ctx.write({ embeds: [embed], components, flags: 64 })
    }

    const playlist = getPlaylistsCollection().findOne(
      {
        userId,
        name: playlistName
      },
      {
        fields: [
          '_id',
          'description',
          'trackCount',
          'totalDuration',
          'playCount'
        ]
      }
    )
    if (!playlist) {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            lang.playlist.notFound,
            lang.playlist.notFoundDesc.replace('{name}', playlistName),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    const totalTracks =
      playlist.trackCount ??
      getTracksCollection().count({ playlistId: playlist._id })

    if (totalTracks === 0) {
      const embed = createEmbed(
        'info',
        t.playlistTitle.replace('{name}', playlistName),
        t.empty,
        [
          {
            name: `${ICONS.info} ${t.description}`,
            value: playlist.description || t.noDescription
          }
        ],
        ctx.client.me?.avatarURL()
      )

      return ctx.write({ embeds: [embed], flags: 64 })
    }

    const page = 1
    const pageSize = LIMITS.PAGE_SIZE || 10
    const totalPages = Math.max(1, Math.ceil(totalTracks / pageSize))
    const startIdx = (page - 1) * pageSize

    const tracks = getPlaylistTracks(playlist._id, {
      limit: pageSize,
      skip: startIdx,
      fields: ['title', 'author', 'duration', 'uri']
    })

    const embed = createEmbed(
      'primary',
      `${ICONS.playlist} ${playlistName}`,
      null,
      [
        {
          name: `${ICONS.info} ${t.info}`,
          value: playlist.description || t.noDescription,
          inline: false
        },
        {
          name: `${ICONS.tracks} ${lang.playlist.tracks}`,
          value: String(totalTracks),
          inline: true
        },
        {
          name: `${ICONS.duration} ${lang.player.duration}`,
          value: formatDuration(playlist.totalDuration || 0),
          inline: true
        },
        {
          name: `${ICONS.info} ${t.plays}`,
          value: String(playlist.playCount || 0),
          inline: true
        }
      ],
      ctx.client.me?.avatarURL()
    )

    const trackList = tracks
      .map((track, index) => {
        const pos = String(startIdx + index + 1).padStart(2, '0')
        const duration = formatDuration(track.duration || 0)
        const source = getSourceIcon(track.uri)

        return `\`${pos}.\` **${track.title}**\n     ${ICONS.artist} ${track.author || lang.common.unknown} - ${ICONS.duration} ${duration} ${source}`
      })
      .join('\n\n')

    if (trackList) {
      embed.addFields({
        name: `${ICONS.music} ${t.tracksPage.replace('{current}', String(page)).replace('{total}', String(totalPages))}`,
        value: trackList,
        inline: false
      })
    }

    const firstVideoId = extractYouTubeId(tracks[0]?.uri || '')
    if (firstVideoId) {
      embed.setThumbnail(
        `https://img.youtube.com/vi/${firstVideoId}/maxresdefault.jpg`
      )
    }

    const actions = createButtons([
      {
        id: `play_playlist_${playlistName}_${userId}`,
        label: t.play,
        emoji: ICONS.play,
        style: ButtonStyle.Success
      },
      {
        id: `shuffle_playlist_${playlistName}_${userId}`,
        label: t.shuffle,
        emoji: ICONS.shuffle,
        style: ButtonStyle.Primary
      }
    ])

    const components = [actions]
    if (totalPages > 1) {
      components.push(
        createButtons([
          {
            id: `playlist_prev_${page}_${playlistName}_${userId}`,
            label: lang.common.previous,
            disabled: page === 1
          },
          {
            id: `playlist_next_${page}_${playlistName}_${userId}`,
            label: lang.common.next,
            disabled: page === totalPages
          }
        ])
      )
    }

    return ctx.write({ embeds: [embed], components, flags: 64 })
  }
}

export const ViewCommand = defineCommand(
  ViewCommandBase,
  Declare({
    name: 'view',
    description: English.playlistCommands.view
  }),
  LocalesT(undefined, 'playlistCommands.view'),
  Options(options)
)
