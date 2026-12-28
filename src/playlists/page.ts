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
import { readAsset } from '../shared/assets.ts'
import { LIMITS } from '../shared/constants.ts'
import {
  cleanMarkdown as clean,
  formatDuration,
  trackLabel
} from '../shared/format.ts'
import type { Translations } from '../shared/i18n.ts'
import {
  findPlaylist,
  findPlaylistById,
  getPlaylistTracks,
  libraryTracks,
  listPlaylists
} from '../storage/db.ts'
import { playlistCover } from './cover.ts'
import type { Playlist, Track } from './types.ts'

const PAGE_SIZE = 5
const reclining = readAsset('playlist-reclining').then((bytes) =>
  new AttachmentBuilder()
    .setFile('buffer', bytes)
    .setName('playlist-reclining.png')
)
const banner = readAsset('playlist').then((bytes) =>
  new AttachmentBuilder().setFile('buffer', bytes).setName('playlist.png')
)

export const text = (content: string) =>
  ({ type: ComponentType.TextDisplay, content }) as const
const divider = {
  type: ComponentType.Separator,
  divider: true,
  spacing: Spacing.Small
} as const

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

export function button(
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

function topArtists(tracks: Pick<Track, 'author'>[]) {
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
  const time = playlist.modifiedAt

  return Number.isFinite(time)
    ? `${t.playlist.modified} <t:${Math.floor(time / 1000)}:R>`
    : ''
}

function trackLine(track: Track, index: number) {
  const label = trackLabel(track.title, track.uri)
  const heading = `\`${String(index + 1).padStart(2, '0')}\`  **${label}**`
  const duration = track.isStream ? '🔴' : formatDuration(track.duration)
  const author = clean(track.author || '')

  return text(`${heading}\n-# ${author} · ${duration}`)
}

export function stats(t: Translations, count: number, duration: number) {
  return `${count} ${t.playlist.tracks} · ${formatDuration(duration)}`
}

export function playlistSummary(
  playlist: Playlist,
  t: Translations,
  heading: string,
  avatarUrl?: string
) {
  const tracks = libraryTracks(playlist.id)

  const details = stats(t, playlist.trackCount, playlist.totalDuration)
  const content = [
    `### ${heading}`,
    topArtists(tracks),
    `-# ${details} · ${modified(playlist, t)}`
  ]
    .filter(Boolean)
    .join('\n')

  return section(content, playlistCover(tracks) ?? avatarUrl)
}

function library(userId: string, t: Translations, avatarUrl?: string) {
  const playlists = listPlaylists(userId, LIMITS.MAX_PLAYLISTS)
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
    components.push(
      divider,
      playlistSummary(playlist, t, clean(playlist.name), avatarUrl)
    )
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
          value: p.id,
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
  const { id, userId } = playlist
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
  id?: string
  avatarUrl?: string | undefined
}

export async function playlistView(
  query: PlaylistQuery,
  t: Translations,
  page = 1,
  bannerUrl?: string
) {
  const { userId, name, id } = query

  if (!id && !name) {
    return library(userId, t, query.avatarUrl)
  }

  const selected = id
    ? findPlaylistById(userId, id)
    : findPlaylist(userId, name ?? '')

  if (!selected) {
    return
  }

  const tracks = getPlaylistTracks(selected.id)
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

export async function playlistCreated(playlist: Playlist, t: Translations) {
  const label = t.playlist.create

  return message(
    [
      {
        type: ComponentType.MediaGallery,
        items: [{ media: { url: 'attachment://playlist.png' } }]
      },
      text(`## ${clean(playlist.name)}\n-# ${label.readyForTracks}`),
      divider,
      text(`${label.addTracks} · \`/playlists add\``),
      {
        type: ComponentType.ActionRow,
        components: [
          button(
            `playlist:view:${playlist.id}:${playlist.userId}`,
            label.viewPlaylist,
            false,
            ButtonStyle.Primary
          )
        ]
      }
    ],
    [await banner]
  )
}

export function playlistImported(
  playlist: Playlist,
  preview: Track[],
  t: Translations
) {
  return message(
    [
      text(
        `## ${clean(playlist.name)}\n-# ${t.playlist.import.imported} · ${stats(t, playlist.trackCount, playlist.totalDuration)}`
      ),
      divider,
      ...preview.map(trackLine)
    ],
    []
  )
}

const addBanner = readAsset('playlist-add').then((bytes) =>
  new AttachmentBuilder().setFile('buffer', bytes).setName('playlist-add.png')
)

export async function playlistAdded(
  playlist: Playlist,
  result: {
    count: number
    primary: Track
    aggregate: Pick<Playlist, 'trackCount' | 'totalDuration'>
  },
  t: Translations
) {
  const { count, primary, aggregate } = result
  const label = t.playlist.add
  const added = count === 1 ? label.trackAdded : label.tracksAdded
  const more = count > 1 ? ` (+${count - 1})` : ''

  return message(
    [
      {
        type: ComponentType.MediaGallery,
        items: [{ media: { url: 'attachment://playlist-add.png' } }]
      },
      text(
        `## ${clean(playlist.name)}\n${count} ${added} · ${label.total}: ${aggregate.trackCount}/${LIMITS.MAX_TRACKS} · ${formatDuration(aggregate.totalDuration)}`
      ),
      divider,
      text(
        `**${trackLabel(primary.title, primary.uri)}**${more}\n-# ${clean(primary.author || t.common.unknown)} · ${clean(primary.source)}`
      ),
      {
        type: ComponentType.ActionRow,
        components: [
          button(
            `play_playlist_${playlist.name}_${playlist.userId}`,
            label.playNow,
            false,
            ButtonStyle.Success
          )
        ]
      }
    ],
    [await addBanner]
  )
}

export async function playlistPlaybackPage(
  playlist: Playlist,
  t: Translations,
  options: {
    channelId: string
    shuffle: boolean
    accepted: number
    total: number
    queueSize: number
    notes: string[]
  }
) {
  const { channelId, shuffle, accepted, total, queueSize, notes } = options
  const { play } = t.playlist
  const mode = shuffle ? play.shuffled : play.sequential
  const url = 'attachment://playlist-reclining.png'
  const components: RESTAPIContainerComponents[] = [
    { type: ComponentType.MediaGallery, items: [{ media: { url } }] },
    text(
      `## ${clean(playlist.name)}\n-# ${stats(t, total, playlist.totalDuration)} · ${mode}`
    ),
    divider,
    text(
      `${play.playingIn.replace('{channel}', `<#${channelId}>`)}\n-# ${t.playlist.add.added}: ${accepted}/${total} · ${t.player.queueSize}: ${queueSize}`
    )
  ]

  if (notes.length) {
    components.push(text(notes.join('\n')))
  }

  components.push({
    type: ComponentType.ActionRow,
    components: [
      button(
        `playlist:queue:${playlist.userId}`,
        play.viewQueue,
        false,
        ButtonStyle.Primary
      ),
      button(
        `playlist:view:${playlist.id}:${playlist.userId}`,
        t.playlist.create.viewPlaylist
      )
    ]
  })

  return message(components, [await reclining])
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
