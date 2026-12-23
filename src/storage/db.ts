import type { PlaylistAggregate } from '../playlists/mutations.ts'
import type { Playlist, Track } from '../playlists/types.ts'
import { getDatabase } from './collections.ts'

export { getDatabase }

export function findPlaylist(userId: string, name: string) {
  return getDatabase()
    .db.query<Playlist>('SELECT * FROM playlists WHERE userId = ? AND name = ?')
    .get(userId, name)
}

export function findPlaylistById(userId: string, id: string) {
  return getDatabase()
    .db.query<Playlist>('SELECT * FROM playlists WHERE userId = ? AND id = ?')
    .get(userId, id)
}

export function listPlaylists(userId: string, limit: number) {
  return getDatabase()
    .db.query<Playlist>(
      'SELECT * FROM playlists WHERE userId = ? ORDER BY modifiedAt DESC LIMIT ?'
    )
    .all(userId, limit)
}

export function countPlaylists(userId: string) {
  return (
    getDatabase()
      .db.query<{ count: number }>(
        'SELECT COUNT(*) AS count FROM playlists WHERE userId = ?'
      )
      .get(userId)?.count ?? 0
  )
}

export function insertPlaylist(p: Playlist) {
  getDatabase()
    .db.query(`
    INSERT INTO playlists
      (id, userId, name, description, createdAt, modifiedAt, playCount, trackCount, totalDuration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
    .run(
      p.id,
      p.userId,
      p.name,
      p.description ?? null,
      p.createdAt,
      p.modifiedAt,
      p.playCount,
      p.trackCount,
      p.totalDuration
    )
}

export function deletePlaylist(userId: string, id: string) {
  // Tracks are deleted by the playlist foreign key.
  getDatabase()
    .db.query('DELETE FROM playlists WHERE userId = ? AND id = ?')
    .run(userId, id)
}

export function recordPlaylistPlay(id: string) {
  getDatabase()
    .db.query('UPDATE playlists SET playCount = playCount + 1 WHERE id = ?')
    .run(id)
}

export function playlistUris(playlistId: string) {
  return getDatabase()
    .db.query<Pick<Track, 'uri'>>(
      'SELECT uri FROM tracks WHERE playlistId = ? ORDER BY addedAt, id'
    )
    .all(playlistId)
}

export function libraryTracks(playlistId: string) {
  return getDatabase()
    .db.query<Pick<Track, 'author' | 'uri' | 'artworkUrl'>>(
      'SELECT author, uri, artworkUrl FROM tracks WHERE playlistId = ? ORDER BY addedAt, id'
    )
    .all(playlistId)
}

export function trackTitles(playlistId: string, limit: number) {
  return getDatabase()
    .db.query<Pick<Track, 'title'>>(
      'SELECT title FROM tracks WHERE playlistId = ? ORDER BY addedAt, id LIMIT ?'
    )
    .all(playlistId, limit)
}

export function getPlaylistTracks(
  playlistId: string,
  limit = -1,
  offset = 0
): Track[] {
  const rows = getDatabase()
    .db.query<Omit<Track, 'isStream'> & { isStream: number }>(`
    SELECT id, playlistId, title, author, uri, duration, source, addedAt,
           COALESCE(identifier, uri) AS identifier, artworkUrl, isrc, isStream
    FROM tracks WHERE playlistId = ? ORDER BY addedAt, id LIMIT ? OFFSET ?
  `)
    .all(playlistId, limit, offset)

  return rows.map((row) => ({ ...row, isStream: Boolean(row.isStream) }))
}

export function insertTracks(tracks: Track[]) {
  const insert = getDatabase().db.query(`
    INSERT INTO tracks
      (id, playlistId, title, author, uri, duration, source, identifier, artworkUrl,
       isrc, isStream, addedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  for (const track of tracks) {
    insert.run(
      track.id,
      track.playlistId,
      track.title,
      track.author,
      track.uri,
      track.duration,
      track.source,
      track.identifier === track.uri ? null : track.identifier,
      track.artworkUrl ?? null,
      track.isrc ?? null,
      Number(track.isStream ?? false),
      track.addedAt
    )
  }
}

export function deleteTrack(playlistId: string, id: string) {
  return getDatabase()
    .db.query('DELETE FROM tracks WHERE playlistId = ? AND id = ?')
    .run(playlistId, id).changes
}

export function setTrackArtwork(
  playlistId: string,
  id: string,
  url: string | null
) {
  getDatabase()
    .db.query(
      'UPDATE tracks SET artworkUrl = ? WHERE playlistId = ? AND id = ?'
    )
    .run(url, playlistId, id)
}

export function getPlaylistAggregate(playlistId: string): PlaylistAggregate {
  return getDatabase()
    .db.query<PlaylistAggregate>(`
    SELECT COUNT(*) AS trackCount, COALESCE(SUM(duration), 0) AS totalDuration
    FROM tracks WHERE playlistId = ?
  `)
    .get(playlistId) as PlaylistAggregate
}

export function refreshPlaylistTotals(playlistId: string, modifiedAt: number) {
  const totals = getPlaylistAggregate(playlistId)
  const result = getDatabase()
    .db.query(`
    UPDATE playlists SET trackCount = ?, totalDuration = ?, modifiedAt = ? WHERE id = ?
  `)
    .run(totals.trackCount, totals.totalDuration, modifiedAt, playlistId)

  if (result.changes !== 1) {
    throw new Error('Playlist metadata was not updated')
  }

  return totals
}
