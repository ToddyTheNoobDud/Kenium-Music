import {
  type APIContainerComponent,
  type APITextDisplayComponent,
  Container
} from 'seyfert'
import { truncateText } from '../playback/nowPlaying.ts'
import { ICONS, LIMITS } from '../shared/constants.ts'
import type { Translations } from '../shared/i18n.ts'
import {
  createButtons,
  extractYouTubeId,
  formatDuration
} from '../shared/utils.ts'
import { getPlaylistTracks } from '../storage/db.ts'
import type { Playlist } from './types.ts'

const PAGE_SIZE = LIMITS.PAGE_SIZE
type PlaylistSummary = Pick<
  Playlist,
  '_id' | 'name' | 'description' | 'totalDuration' | 'playCount' | 'trackCount'
>

const getSourceIcon = (uri: string | undefined) => {
  const source = uri?.toLowerCase() ?? ''
  if (source.includes('youtu')) {
    return ICONS.youtube
  }

  if (source.includes('spotify')) {
    return ICONS.spotify
  }

  if (source.includes('soundcloud')) {
    return ICONS.soundcloud
  }

  return ICONS.music
}

function playlistControls(
  playlistName: string,
  userId: string,
  currentPage: number,
  totalPages: number,
  t: Translations
) {
  const playback = [
    {
      id: `play_playlist_${playlistName}_${userId}`,
      label: t.playlist.view.play,
      emoji: ICONS.play,
      style: 3
    },
    {
      id: `shuffle_playlist_${playlistName}_${userId}`,
      label: t.playlist.view.shuffle,
      emoji: ICONS.shuffle,
      style: 1
    }
  ]
  if (totalPages === 1) {
    return createButtons(playback).toJSON()
  }

  return createButtons([
    ...playback,
    {
      id: `playlist_prev_${currentPage}_${playlistName}_${userId}`,
      label: t.common.previous,
      emoji: '◀️',
      disabled: currentPage === 1
    },
    {
      id: `playlist_next_${currentPage}_${playlistName}_${userId}`,
      label: t.common.next,
      emoji: '▶️',
      disabled: currentPage === totalPages
    }
  ]).toJSON()
}

function trackList(
  tracks: ReturnType<typeof getPlaylistTracks>,
  startIdx: number,
  t: Translations
) {
  return tracks
    .map((track, index) => {
      const position = String(startIdx + index + 1).padStart(2, '0')
      const title = truncateText(track.title, 60)
      const heading = track.uri
        ? `**${position}.** [\`${title}\`](${track.uri})`
        : `**${position}.** \`${title}\``

      return `${heading}\n-# ${ICONS.artist} ${track.author || t.common.unknown} • ${ICONS.duration} ${formatDuration(track.duration || 0)} ${getSourceIcon(track.uri)}`
    })
    .join('\n\n')
}

export const buildPlaylistPage = (
  playlist: PlaylistSummary,
  playlistName: string,
  userId: string,
  page: number | undefined,
  t: Translations
) => {
  const total = playlist.trackCount
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(Math.max(1, page || 1), totalPages)
  const startIdx = (currentPage - 1) * PAGE_SIZE

  const tracks = getPlaylistTracks(playlist._id, {
    limit: PAGE_SIZE,
    skip: startIdx,
    fields: ['title', 'author', 'duration', 'uri']
  })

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
    const firstVideoId = extractYouTubeId(tracks[0]?.uri)
    content.push(
      firstVideoId
        ? {
            type: 9,
            components: [titleBlock],
            accessory: {
              type: 11,
              media: {
                url: `https://img.youtube.com/vi/${firstVideoId}/maxresdefault.jpg`
              }
            }
          }
        : titleBlock,
      {
        type: 10,
        content: trackList(tracks, startIdx, t)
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
    playlistControls(playlistName, userId, currentPage, totalPages, t)
  )

  return new Container({ components: content })
}
