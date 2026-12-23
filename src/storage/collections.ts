import { lru } from 'tiny-lru'
import { playlistNamesByUser } from '../playlists/nameCache.ts'
import type { GuildSettings } from './guildSettings.ts'
import { SimpleDB } from './simpleDB.ts'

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
}
