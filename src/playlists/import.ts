import { playlistNamesByUser } from './nameCache.ts'
import { determineSource } from './trackSource.ts'
import {
  getDatabase,
  getPlaylistAggregate,
  getPlaylistsCollection,
  getTracksCollection
} from '../storage/db.ts'
import { generateId } from '../storage/simpleDB.ts'
import { type PlaylistFileTrack, parsePlaylistFile } from './format.ts'
import {
  exceedsPlaylistTrackBudget,
  limitImportedTracks,
  validatePlaylistCreation
} from './mutations.ts'
import type { Playlist, Track } from './types.ts'

function importedTrack(
  track: PlaylistFileTrack,
  playlist: Playlist,
  index: number
): Track {
  const query = `${track.title} ${track.author}`

  return {
    _id: generateId(),
    playlistId: playlist._id,
    title: track.title,
    uri: track.uri || track.identifier || track.isrc || query,
    author: track.author,
    ...(track.artworkUrl && { artworkUrl: track.artworkUrl }),
    duration: track.duration || 0,
    addedAt: new Date(Date.parse(playlist.createdAt) + index).toISOString(),
    addedBy: playlist.userId,
    source: track.source || determineSource(track.uri || ''),
    identifier: track.identifier || (track.isrc ? `isrc:${track.isrc}` : query),
    isrc: track.isrc || null
  }
}

function saveImport(playlist: Playlist, tracks: Track[]) {
  const playlists = getPlaylistsCollection()
  let aggregate = { trackCount: 0, totalDuration: 0 }
  getDatabase().transaction(() => {
    playlists.insert(playlist)
    getTracksCollection().insert(tracks)
    aggregate = getPlaylistAggregate(playlist._id)
    playlists.update({ _id: playlist._id }, aggregate)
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

  const timestamp = new Date().toISOString()
  const playlist: Playlist = {
    _id: generateId(),
    userId,
    name,
    description: data.description || defaultDescription,
    createdAt: timestamp,
    lastModified: timestamp,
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

  const playlists = getPlaylistsCollection()

  if (playlists.findOne({ userId, name })) {
    return { status: 'exists' } as const
  }

  const error = validatePlaylistCreation(name, playlists.count({ userId }))

  if (error) {
    return { status: error } as const
  }

  return {
    status: 'imported',
    aggregate: saveImport(playlist, tracks)
  } as const
}
