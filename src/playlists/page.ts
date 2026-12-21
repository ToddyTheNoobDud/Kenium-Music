import {
  type APIContainerComponent,
  type APITextDisplayComponent,
  ButtonStyle,
  Container
} from 'seyfert'
import { truncateText } from '../playback/nowPlaying.ts'
import { ICONS, LIMITS } from '../shared/constants.ts'
import type { Translations } from '../shared/i18n.ts'
import {
  createButtons,
  createEmbed,
  extractYouTubeId,
  formatDuration
} from '../shared/utils.ts'
import {
  getPlaylistsCollection,
  getPlaylistTracks,
  getTracksCollection
} from '../storage/db.ts'

const PAGE_SIZE = LIMITS.PAGE_SIZE

export function loadPlaylistPage(
  query: { userId: string; _id?: string; name?: string },
  page: number,
  t: Translations
) {
  const playlist = getPlaylistsCollection().findOne(query, {
    fields: [
      '_id',
      'name',
      'description',
      'totalDuration',
      'playCount',
      'trackCount'
    ]
  })

  if (!playlist) {
    return
  }
  const { userId } = query
  const playlistName =
    query.name ?? String(playlist.name || t.playlist.play.playlist)
  const total =
    playlist.trackCount ??
    getTracksCollection().count({ playlistId: playlist._id })
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(Math.max(1, page || 1), totalPages)
  const startIdx = (currentPage - 1) * PAGE_SIZE

  const tracks =
    total === 0
      ? []
      : getPlaylistTracks(playlist._id, {
          limit: PAGE_SIZE,
          skip: startIdx,
          fields: ['title', 'author', 'duration', 'uri']
        })

  const videoId = extractYouTubeId(tracks[0]?.uri)
  const thumbnail = videoId
    ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    : undefined
  const playback = [
    {
      id: `play_playlist_${playlistName}_${userId}`,
      label: t.playlist.view.play,
      emoji: ICONS.play,
      style: ButtonStyle.Success
    },
    {
      id: `shuffle_playlist_${playlistName}_${userId}`,
      label: t.playlist.view.shuffle,
      emoji: ICONS.shuffle,
      style: ButtonStyle.Primary
    }
  ]

  const navigation =
    totalPages === 1
      ? []
      : [
          {
            id: `playlist_prev_${currentPage}_${playlistName}_${userId}`,
            label: t.common.previous,
            disabled: currentPage === 1
          },
          {
            id: `playlist_next_${currentPage}_${playlistName}_${userId}`,
            label: t.common.next,
            disabled: currentPage === totalPages
          }
        ]
  return {
    playlist,
    playlistName,
    total,
    totalPages,
    currentPage,
    startIdx,
    tracks,
    thumbnail,
    playback,
    navigation
  }
}
type PlaylistPage = NonNullable<ReturnType<typeof loadPlaylistPage>>

function sourceIcon(uri: string, layout: 'embed' | 'v2') {
  if (!uri) {
    return ICONS.music
  }
  // Embeds match domains; V2 also recognizes provider names in other links.
  if (layout === 'embed') {
    if (uri.includes('youtube.com') || uri.includes('youtu.be')) {
      return ICONS.youtube
    }
    if (uri.includes('spotify.com')) {
      return ICONS.spotify
    }
    if (uri.includes('soundcloud.com')) {
      return ICONS.soundcloud
    }
  } else {
    const source = uri.toLowerCase()
    if (source.includes('youtu')) {
      return ICONS.youtube
    }
    if (source.includes('spotify')) {
      return ICONS.spotify
    }
    if (source.includes('soundcloud')) {
      return ICONS.soundcloud
    }
  }
  return ICONS.music
}

export function buildPlaylistEmbed(
  data: PlaylistPage,
  lang: Translations,
  avatar?: string
) {
  const {
    playlist,
    playlistName,
    total: totalTracks,
    totalPages,
    currentPage: page,
    tracks,
    thumbnail,
    playback,
    navigation
  } = data
  const t = lang.playlist.view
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
      avatar
    )

    return { embeds: [embed], flags: 64 }
  }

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
    avatar
  )

  if (tracks.length) {
    embed.addFields({
      name: `${ICONS.music} ${t.tracksPage.replace('{current}', String(page)).replace('{total}', String(totalPages))}`,
      value: trackList(data, lang, 'embed'),
      inline: false
    })
  }

  if (thumbnail) {
    embed.setThumbnail(thumbnail)
  }

  const components = [createButtons(playback)]
  if (navigation.length) {
    components.push(createButtons(navigation))
  }
  return { embeds: [embed], components, flags: 64 }
}

function trackList(
  { tracks, startIdx }: PlaylistPage,
  t: Translations,
  layout: 'embed' | 'v2'
) {
  return tracks
    .map((track, index) => {
      const position = String(startIdx + index + 1).padStart(2, '0')
      const artist = `${ICONS.artist} ${track.author || t.common.unknown}`
      const duration = `${ICONS.duration} ${formatDuration(track.duration || 0)} ${sourceIcon(track.uri, layout)}`
      if (layout === 'embed') {
        return `\`${position}.\` **${track.title}**\n     ${artist} - ${duration}`
      }
      const title = truncateText(track.title, 60)
      const heading = track.uri
        ? `**${position}.** [\`${title}\`](${track.uri})`
        : `**${position}.** \`${title}\``

      return `${heading}\n-# ${artist} • ${duration}`
    })
    .join('\n\n')
}

export function buildPlaylistPage(data: PlaylistPage, t: Translations) {
  const {
    playlist,
    playlistName,
    total,
    startIdx,
    tracks,
    thumbnail,
    playback,
    navigation
  } = data
  const header = [
    `## ${ICONS.playlist} ${playlistName}`,
    `-# ${t.playlist.tracks}: ${total} • ${formatDuration(playlist.totalDuration || 0)} • ${t.playlist.view.plays}: ${playlist.playCount || 0}`
  ]
  if (playlist.description) {
    header.push(`-# ${playlist.description}`)
  }

  const content: APIContainerComponent['components'] = [
    { type: 10, content: header.join('\n') },
    { type: 14, divider: true, spacing: 1 }
  ]

  if (tracks.length) {
    const range = `### ${t.playlist.tracks} (${startIdx + 1}-${startIdx + tracks.length} ${t.common.of} ${total})`
    const titleBlock: APITextDisplayComponent = { type: 10, content: range }
    content.push(
      thumbnail
        ? {
            type: 9,
            components: [titleBlock],
            accessory: {
              type: 11,
              media: {
                url: thumbnail
              }
            }
          }
        : titleBlock,
      {
        type: 10,
        content: trackList(data, t, 'v2')
      }
    )
  } else {
    content.push({
      type: 10,
      content: `-# ${t.playlist.view.empty}`
    })
  }

  content.push(
    { type: 14, divider: true, spacing: 2 },
    createButtons([
      ...playback,
      ...navigation.map((button, index) => ({
        ...button,
        emoji: index === 0 ? '◀️' : '▶️'
      }))
    ]).toJSON()
  )

  return new Container({ components: content })
}
