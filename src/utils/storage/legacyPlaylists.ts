import type { Playlist, Track } from '../../shared/types.ts'
import {
  getDatabase,
  getPlaylistsCollection,
  getTracksCollection
} from '../collections.ts'
import { calculatePlaylistAggregate } from '../playlistMutations.ts'
import type { Database } from '../sqlite.ts'
import { generateId } from './collection.ts'

type LegacyPlaylistRow = {
  _id: string
  doc: string
  createdAt: string
  updatedAt: string
}

function readPlaylist(row: LegacyPlaylistRow) {
  const legacy = JSON.parse(row.doc) as Playlist & { tracks?: Track[] }
  if (legacy.tracks !== undefined && !Array.isArray(legacy.tracks)) {
    throw new Error(`Invalid tracks for legacy playlist ${row._id}`)
  }

  return legacy
}

function matchesTrack(
  track: Track,
  legacyTrack: Track,
  row: LegacyPlaylistRow
) {
  return (
    track.title === legacyTrack.title &&
    track.uri === legacyTrack.uri &&
    track.author === legacyTrack.author &&
    track.duration === (legacyTrack.duration || 0) &&
    track.source === (legacyTrack.source || 'Unknown') &&
    track.identifier === (legacyTrack.identifier || legacyTrack.uri) &&
    (track.artworkUrl ?? null) === (legacyTrack.artworkUrl || null) &&
    (!legacyTrack.isrc || track.isrc === legacyTrack.isrc) &&
    (!legacyTrack.addedBy || track.addedBy === legacyTrack.addedBy) &&
    track.addedAt === (legacyTrack.addedAt || row.createdAt)
  )
}

function missingLegacyTracks(
  row: LegacyPlaylistRow,
  legacyTracks: Track[],
  existingTracks: Track[]
): Track[] {
  // Consume one stored track per match so repeated songs keep their count.
  const unmatched = existingTracks.slice()

  return legacyTracks.filter((legacyTrack) => {
    if (
      typeof legacyTrack.title !== 'string' ||
      typeof legacyTrack.uri !== 'string' ||
      typeof legacyTrack.author !== 'string'
    ) {
      throw new Error(`Invalid track for legacy playlist ${row._id}`)
    }

    const matchIndex = unmatched.findIndex((track) =>
      matchesTrack(track, legacyTrack, row)
    )
    if (matchIndex === -1) {
      return true
    }
    unmatched.splice(matchIndex, 1)

    return false
  })
}

export function migrateLegacyPlaylistTable(
  rawDb: Database,
  sourceTable: string
): void {
  const playlists = getPlaylistsCollection()
  const tracks = getTracksCollection()
  const rows = rawDb
    .prepare(`SELECT _id, doc, createdAt, updatedAt FROM "${sourceTable}"`)
    .all() as LegacyPlaylistRow[]
  getDatabase().transaction(() => {
    for (const row of rows) {
      const legacy = readPlaylist(row)
      if (
        typeof legacy.userId !== 'string' ||
        !legacy.userId ||
        typeof legacy.name !== 'string' ||
        !legacy.name
      ) {
        throw new Error(`Invalid legacy playlist ${row._id}`)
      }

      const existing = playlists.findById(row._id)
      if (
        existing &&
        (existing.userId !== legacy.userId || existing.name !== legacy.name)
      ) {
        throw new Error(`Conflicting legacy playlist ${row._id}`)
      }

      const missing = missingLegacyTracks(
        row,
        legacy.tracks ?? [],
        tracks.find({ playlistId: row._id })
      )
      if (!existing) {
        playlists.insert({
          _id: row._id,
          userId: legacy.userId,
          name: legacy.name,
          description: legacy.description || '',
          playCount: legacy.playCount || 0,
          lastPlayedAt: legacy.lastPlayedAt || null,
          totalDuration: 0,
          trackCount: 0,
          lastModified: legacy.lastModified || row.updatedAt || row.createdAt,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt
        })
      }

      if (missing.length) {
        tracks.insert(
          missing.map((track) => ({
            _id: generateId(),
            playlistId: row._id,
            title: track.title,
            uri: track.uri,
            author: track.author,
            duration: track.duration || 0,
            source: track.source || 'Unknown',
            identifier: track.identifier || track.uri,
            artworkUrl: track.artworkUrl || null,
            isrc: track.isrc || null,
            addedBy: track.addedBy || legacy.userId,
            addedAt: track.addedAt || row.createdAt
          }))
        )
      }

      const migratedTracks = tracks.find(
        { playlistId: row._id },
        { fields: ['duration'] }
      )
      playlists.update(
        { _id: row._id },
        calculatePlaylistAggregate(migratedTracks)
      )
    }

    if (sourceTable === 'col_playlists') {
      rawDb
        .prepare('ALTER TABLE col_playlists RENAME TO col_playlists_old')
        .run()
    }
  })
}

export function verifyLegacyPlaylists(rawDb: Database) {
  const rows = rawDb
    .prepare('SELECT _id, doc, createdAt, updatedAt FROM "col_playlists_old"')
    .all() as LegacyPlaylistRow[]
  const playlists = getPlaylistsCollection()
  const tracks = getTracksCollection()

  for (const row of rows) {
    const legacy = readPlaylist(row)
    const migrated = playlists.findById(row._id)
    if (
      !migrated ||
      migrated.userId !== legacy.userId ||
      migrated.name !== legacy.name ||
      migrated.description !== (legacy.description || '')
    ) {
      throw new Error(`Legacy playlist ${row._id} is not fully migrated`)
    }

    if (
      missingLegacyTracks(
        row,
        legacy.tracks ?? [],
        tracks.find({ playlistId: row._id })
      ).length
    ) {
      throw new Error(`Legacy playlist ${row._id} has unmigrated tracks`)
    }
  }
}
