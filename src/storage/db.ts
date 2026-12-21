import type { PlaylistAggregate } from '../playlists/mutations.ts'
import { getDatabase, getTracksCollection } from './collections.ts'

export {
  getDatabase,
  getPlaylistsCollection,
  getTracksCollection
} from './collections.ts'

export function getPlaylistTracks(
  playlistId: string,
  options: { limit?: number; skip?: number; fields?: string[] } = {}
) {
  // Deterministic ordering:
  return getTracksCollection().find(
    { playlistId },
    { ...options, sort: { addedAt: 1, _id: 1 } }
  )
}

export function getPlaylistAggregate(playlistId: string): PlaylistAggregate {
  return getDatabase()
    .db.query<PlaylistAggregate, [string]>(
      `SELECT COUNT(*) AS trackCount, TOTAL(duration) AS totalDuration
       FROM col_tracks_v2 WHERE playlistId = ?`
    )
    .get(playlistId) as PlaylistAggregate
}
