import { lru } from 'tiny-lru'
import { playlistNamesByUser } from '../playlists/nameCache.ts'
import type { Playlist, Track } from '../playlists/types.ts'
import type { GuildSettings } from './guildSettings.ts'
import { SCHEMA_VERSION, SimpleDB } from './simpleDB.ts'

export interface GuildSettingsRow extends Record<string, unknown> {
  _id?: string
  guildId?: string | null
  twentyFourSevenEnabled?: boolean | number | string | null
  voiceChannelId?: string | null
  textChannelId?: string | null
  lang?: string | null
  last247DisableReason?: string | null
  createdAt?: string
  updatedAt?: string
}

const PLAYLIST_COLUMNS = {
  userId: 'TEXT',
  name: 'TEXT',
  description: 'TEXT',
  lastModified: 'TEXT',
  playCount: 'INTEGER',
  totalDuration: 'INTEGER',
  trackCount: 'INTEGER',
  lastPlayedAt: 'TEXT'
} as const

const TRACK_COLUMNS = {
  playlistId: 'TEXT',
  title: 'TEXT',
  uri: 'TEXT',
  author: 'TEXT',
  duration: 'INTEGER',
  addedAt: 'TEXT',
  addedBy: 'TEXT',
  source: 'TEXT',
  identifier: 'TEXT'
} as const

const SETTINGS_COLUMNS = {
  twentyFourSevenEnabled: 'INTEGER',
  voiceChannelId: 'TEXT',
  textChannelId: 'TEXT',
  lang: 'TEXT',
  last247DisableReason: 'TEXT'
} as const

let dbInstance: SimpleDB | null = null
export const settingsCache = lru<GuildSettings>(5000, 600_000, true)

export function getDatabase(): SimpleDB {
  if (!dbInstance) {
    throw new Error('Database is not initialized')
  }

  return dbInstance
}

export function closeDatabase(): void {
  const db = dbInstance
  dbInstance = null
  settingsCache.clear()
  playlistNamesByUser.clear()
  db?.close()
}

export function initializeDatabase(dbPath?: string): void {
  dbInstance ??= new SimpleDB({ dbPath })
  const db = dbInstance
  try {
    db.transaction(() => {
      getPlaylistsCollection()
      getTracksCollection()
      getSettingsCollection()
      db.db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_playlists_user_name
          ON col_playlists_v2(userId, name);
        CREATE INDEX IF NOT EXISTS idx_playlists_user_last_modified
          ON col_playlists_v2(userId, lastModified DESC);
        CREATE INDEX IF NOT EXISTS idx_tracks_playlist_order
          ON col_tracks_v2(playlistId, addedAt, _id);
        CREATE INDEX IF NOT EXISTS idx_settings_247_enabled
          ON col_guildSettings(voiceChannelId, textChannelId)
          WHERE twentyFourSevenEnabled = 1 AND voiceChannelId IS NOT NULL;
      `)

      if (db.userVersion === 0) {
        db.db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`)
      }
    })
  } catch (error) {
    closeDatabase()
    throw error
  }
}

export function getPlaylistsCollection() {
  return getDatabase().collection<Playlist>('playlists_v2', {
    columns: PLAYLIST_COLUMNS
  })
}

export function getTracksCollection() {
  return getDatabase().collection<Track>('tracks_v2', {
    columns: TRACK_COLUMNS
  })
}

export function getSettingsCollection() {
  return getDatabase().collection<GuildSettingsRow>('guildSettings', {
    columns: SETTINGS_COLUMNS
  })
}
