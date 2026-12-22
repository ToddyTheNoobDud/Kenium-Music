import {
  type APIButtonComponentWithCustomId,
  AttachmentBuilder,
  ButtonStyle,
  ComponentType,
  Container,
  MessageFlags,
  type RESTAPIContainerComponents,
  Spacing,
  ThumbnailSize
} from 'seyfert'
import bannerPath from '../../assets/playlist.png' with { type: 'file' }
import { LIMITS } from '../shared/constants.ts'
import type { Translations } from '../shared/i18n.ts'
import { formatDuration } from '../shared/utils.ts'
import { getPlaylistsCollection, getPlaylistTracks } from '../storage/db.ts'
import { playlistCover } from './cover.ts'
import type { Playlist, Track } from './types.ts'

const PAGE_SIZE = 5
const banner = Bun.file(bannerPath)
  .arrayBuffer()
  .then((bytes) =>
    new AttachmentBuilder()
      .setFile('buffer', Buffer.from(bytes))
      .setName('playlist.png')
  )

const text = (content: string) =>
  ({ type: ComponentType.TextDisplay, content }) as const
const divider = {
  type: ComponentType.Separator,
  divider: true,
  spacing: Spacing.Small
} as const

function clean(value: string, max = 60) {
  const line = value.replace(/\s+/g, ' ').trim()
  return (line.length > max ? `${line.slice(0, max - 1)}…` : line).replace(
    /[\\`*_~|[\]<>]/g,
    '\\$&'
  )
}

function section(content: string, url?: string): RESTAPIContainerComponents {
  if (!url) {
    return text(content)
  }
  return {
    type: ComponentType.Section,
    components: [text(content)],
    accessory: {
      type: ComponentType.Thumbnail,
      media: { url },
      size: ThumbnailSize.Medium
    }
  }
}

function button(
  custom_id: string,
  label: string,
  disabled = false,
  style: APIButtonComponentWithCustomId['style'] = ButtonStyle.Secondary
) {
  return {
    type: ComponentType.Button as const,
    custom_id,
    label,
    disabled,
    style
  }
}

function topArtists(tracks: Track[]) {
  const artists = new Map<string, number>()
  for (const track of tracks) {
    if (track.author) {
      artists.set(track.author, (artists.get(track.author) ?? 0) + 1)
    }
  }
  const names = [...artists]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([artist]) => artist)
  return names.length
    ? clean(names.join(', ') + (artists.size > 3 ? '…' : ''), 70)
    : ''
}

function modified(playlist: Playlist, t: Translations) {
  const time = Date.parse(playlist.lastModified || playlist.createdAt)
  return Number.isFinite(time)
    ? `${t.playlist.modified} <t:${Math.floor(time / 1000)}:R>`
    : ''
}

function trackLine(track: Track, index: number) {
  const title = clean(track.title)
  const url = URL.parse(track.uri)
  const href =
    url && ['https:', 'http:'].includes(url.protocol) && url.href.length <= 240
      ? url.href.replaceAll(')', '%29').replaceAll('(', '%28')
      : ''
  const label = href ? `[${title}](${href})` : title
  const heading = `\`${String(index + 1).padStart(2, '0')}\`  **${label}**`
  const duration = track.isStream ? '🔴' : formatDuration(track.duration)
  const author = clean(track.author || '')
  return text(`${heading}\n-# ${author} · ${duration}`)
}

function stats(t: Translations, count: number, duration: number) {
  return `${count} ${t.playlist.tracks} · ${formatDuration(duration)}`
}

function libraryEntry(playlist: Playlist, t: Translations, avatarUrl?: string) {
  const tracks = getPlaylistTracks(playlist._id, {
    fields: ['author', 'uri', 'artworkUrl']
  })

  const details = stats(t, playlist.trackCount, playlist.totalDuration)
  const content = [
    `### ${clean(playlist.name)}`,
    topArtists(tracks),
    `-# ${details} · ${modified(playlist, t)}`
  ]
    .filter(Boolean)
    .join('\n')

  return section(content, playlistCover(tracks) ?? avatarUrl)
}

function library(userId: string, t: Translations, avatarUrl?: string) {
  const playlists = getPlaylistsCollection().find(
    { userId },
    { sort: { lastModified: -1 }, limit: LIMITS.MAX_PLAYLISTS }
  )
  const components: RESTAPIContainerComponents[] = []
  const view = t.playlist.view

  if (!playlists.length) {
    components.push(
      text(
        `## ${view.noPlaylists}\n${view.noPlaylistsDesc}\n-# ${view.gettingStartedDesc}`
      )
    )
    return message(components, [])
  }

  const count = playlists.reduce((sum, p) => sum + p.trackCount, 0)
  const duration = playlists.reduce((sum, p) => sum + p.totalDuration, 0)
  components.push(
    text(
      `## ${view.yourPlaylists} · ${playlists.length}\n-# ${stats(t, count, duration)}`
    )
  )

  for (const playlist of playlists) {
    components.push(divider, libraryEntry(playlist, t, avatarUrl))
  }

  components.push({
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.StringSelect,
        custom_id: `playlist:select:${userId}`,
        placeholder: view.choosePlaylist,
        options: playlists.map((p) => ({
          label: p.name,
          value: p._id,
          description: stats(t, p.trackCount, p.totalDuration)
        }))
      }
    ]
  })
  return message(components, [])
}

function playlistHeader(playlist: Playlist, tracks: Track[], t: Translations) {
  const lines = [`## ${clean(playlist.name)}`]
  if (playlist.description) {
    lines.push(clean(playlist.description, 140))
  }

  const artists = topArtists(tracks)
  if (artists) {
    lines.push(`-# ${artists}`)
  }

  const details = stats(t, tracks.length, playlist.totalDuration)
  lines.push(
    `-# ${details} · ${t.playlist.view.plays}: ${playlist.playCount || 0}`
  )
  return text(lines.join('\n'))
}

function playbackControls({ name, userId }: Playlist, t: Translations) {
  const view = t.playlist.view
  return {
    type: ComponentType.ActionRow as const,
    components: [
      button(
        `play_playlist_${name}_${userId}`,
        `▶ ${view.play}`,
        false,
        ButtonStyle.Success
      ),
      button(
        `shuffle_playlist_${name}_${userId}`,
        `🔀 ${view.shuffle}`,
        false,
        ButtonStyle.Primary
      )
    ]
  }
}

function navigation(
  playlist: Playlist,
  current: number,
  pages: number,
  t: Translations
) {
  const { _id: id, userId } = playlist
  const browse = (id: string, target: number) =>
    `playlist:browse:${userId}:${id}:${target}`
  const nav = []
  if (pages > 1) {
    nav.push(
      button(browse(id, current - 1), '‹', current === 1),
      button('ignore_page', `${current} / ${pages}`, true),
      button(browse(id, current + 1), '›', current === pages)
    )
  }
  nav.push(button(browse('', 1), t.playlist.view.yourPlaylists))
  return { type: ComponentType.ActionRow as const, components: nav }
}

export type PlaylistQuery = {
  userId: string
  name?: string | undefined
  _id?: string
  avatarUrl?: string | undefined
}

export async function playlistView(
  query: PlaylistQuery,
  t: Translations,
  page = 1,
  bannerUrl?: string
) {
  const { userId, name, _id } = query
  if (!_id && !name) {
    return library(userId, t, query.avatarUrl)
  }

  const selected = getPlaylistsCollection().findOne(
    _id ? { userId, _id } : { userId, name }
  )
  if (!selected) {
    return
  }

  const tracks = getPlaylistTracks(selected._id, {
    fields: ['title', 'author', 'uri', 'duration', 'isStream']
  })
  const pages = Math.max(1, Math.ceil(tracks.length / PAGE_SIZE))
  const current = Math.max(1, Math.min(page, pages))
  const start = (current - 1) * PAGE_SIZE
  const visible = tracks.slice(start, start + PAGE_SIZE)

  const url = bannerUrl ?? 'attachment://playlist.png'
  const components: RESTAPIContainerComponents[] = [
    { type: ComponentType.MediaGallery, items: [{ media: { url } }] },
    playlistHeader(selected, tracks, t)
  ]

  if (tracks.length) {
    const range = `${start + 1}–${start + visible.length} ${t.common.of} ${tracks.length}`
    components.push(
      playbackControls(selected, t),
      divider,
      text(`### ${t.playlist.tracks} · ${range}`),
      ...visible.map((track, i) => trackLine(track, start + i))
    )
  } else {
    components.push(divider, text(t.playlist.view.empty))
  }

  components.push(
    divider,
    text(`-# ${modified(selected, t)}`),
    navigation(selected, current, pages, t)
  )
  return message(components, bannerUrl ? [] : [await banner])
}

function message(
  components: RESTAPIContainerComponents[],
  files: AttachmentBuilder[]
) {
  return {
    components: [new Container({ components })],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    allowed_mentions: { parse: [] },
    files
  }
}
