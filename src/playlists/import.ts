import {
  countPlaylists,
  findPlaylist,
  getDatabase,
  insertPlaylist,
  insertTracks,
  refreshPlaylistTotals
} from '../storage/db.ts'
import { generateId } from '../storage/simpleDB.ts'
import { type PlaylistFileTrack, parsePlaylistFile } from './format.ts'
import {
  exceedsPlaylistTrackBudget,
  limitImportedTracks,
  validatePlaylistCreation
} from './mutations.ts'
import { playlistNamesByUser } from './nameCache.ts'
import { determineSource } from './trackSource.ts'
import type { Playlist, Track } from './types.ts'

function importedTrack(
  track: PlaylistFileTrack,
  playlist: Playlist,
  index: number
): Track {
  const query = `${track.title} ${track.author}`

  return {
    id: generateId(),
    playlistId: playlist.id,
    title: track.title,
    uri: track.uri || track.identifier || track.isrc || query,
    author: track.author,
    ...(track.artworkUrl && { artworkUrl: track.artworkUrl }),
    duration: track.duration || 0,
    addedAt: playlist.createdAt + index,
    source: track.source || determineSource(track.uri || ''),
    identifier: track.identifier || (track.isrc ? `isrc:${track.isrc}` : query),
    isrc: track.isrc || null
  }
}

function saveImport(playlist: Playlist, tracks: Track[]) {
  let aggregate = { trackCount: 0, totalDuration: 0 }
  getDatabase().transaction(() => {
    insertPlaylist(playlist)
    insertTracks(tracks)
    aggregate = refreshPlaylistTotals(playlist.id, playlist.modifiedAt)
  })
  playlistNamesByUser.invalidate(playlist.userId)

  return aggregate
}

export function importPlaylist(
  userId: string,
  name: string,
  content: string,
  defaultDescription: string
) {
  const data = parsePlaylistFile(content, name)

  if (!data) {
    return { status: 'invalid' } as const
  }

  const valid = limitImportedTracks(
    data.tracks.filter((track) => track.title.trim() && track.author.trim())
  )

  if (!valid.length) {
    return { status: 'empty' } as const
  }

  if (validatePlaylistCreation(name, 0) === 'name-too-long') {
    return { status: 'name-too-long' } as const
  }

  const timestamp = Date.now()
  const playlist: Playlist = {
    id: generateId(),
    userId,
    name,
    description: data.description || defaultDescription,
    createdAt: timestamp,
    modifiedAt: timestamp,
    playCount: 0,
    totalDuration: 0,
    trackCount: 0
  }
  const tracks = valid.map((track, index) =>
    importedTrack(track, playlist, index)
  )
  const oversized = tracks.findIndex(exceedsPlaylistTrackBudget)

  if (oversized !== -1) {
    return { status: 'oversized', number: oversized + 1 } as const
  }

  if (findPlaylist(userId, name)) {
    return { status: 'exists' } as const
  }

  const error = validatePlaylistCreation(name, countPlaylists(userId))

  if (error) {
    return { status: error } as const
  }

  return {
    status: 'imported',
    playlist: { ...playlist, ...saveImport(playlist, tracks) },
    preview: tracks.slice(0, 3)
  } as const
}
