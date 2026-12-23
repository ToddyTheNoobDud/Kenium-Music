import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { PLAYLIST_TRACK_MAX_BYTES } from '../playlists/mutations.ts'
import { Database } from './sqlite.ts'

const SCHEMA_VERSION = 8

const tables = `
  CREATE TABLE guild_settings (
    guildId TEXT PRIMARY KEY NOT NULL,
    enabled247 INTEGER NOT NULL DEFAULT 0 CHECK (enabled247 IN (0, 1)),
    voiceChannelId TEXT,
    textChannelId TEXT,
    language TEXT,
    disableReason TEXT
  );
  CREATE TABLE playlists (
    id TEXT PRIMARY KEY NOT NULL,
    userId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    createdAt INTEGER NOT NULL,
    modifiedAt INTEGER NOT NULL,
    playCount INTEGER NOT NULL DEFAULT 0,
    trackCount INTEGER NOT NULL DEFAULT 0,
    totalDuration INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE tracks (
    id TEXT PRIMARY KEY NOT NULL,
    playlistId TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    uri TEXT NOT NULL,
    duration INTEGER NOT NULL,
    source TEXT NOT NULL,
    identifier TEXT,
    artworkUrl TEXT,
    isrc TEXT,
    isStream INTEGER NOT NULL DEFAULT 0 CHECK (isStream IN (0, 1)),
    addedAt INTEGER NOT NULL
  );
  CREATE TABLE quarantined_tracks (
    id TEXT PRIMARY KEY NOT NULL,
    playlistId TEXT NOT NULL,
    reason TEXT NOT NULL,
    original TEXT NOT NULL
  );
`

const indexes = `
  CREATE UNIQUE INDEX idx_playlists_user_name ON playlists(userId, name);
  CREATE INDEX idx_playlists_user_last_modified ON playlists(userId, modifiedAt DESC);
  CREATE INDEX idx_tracks_playlist_order ON tracks(playlistId, addedAt, id);
  CREATE INDEX idx_settings_247_enabled ON guild_settings(voiceChannelId, textChannelId)
    WHERE enabled247 = 1 AND voiceChannelId IS NOT NULL;
`

function checkIntegrity(db: Database) {
  const result = db
    .prepare<{ integrity_check: string }>('PRAGMA integrity_check')
    .get()

  if (
    result?.integrity_check !== 'ok' ||
    db.prepare('PRAGMA foreign_key_check').get()
  ) {
    throw new Error('Kenium database integrity check failed')
  }
}

function backupV7(db: Database) {
  const directory = mkdtempSync(`${db.filename}.v7-`)
  const path = join(directory, 'backup.sqlite')
  // The caller holds the writer lock. VACUUM INTO needs its own connection
  // outside that transaction and includes committed WAL frames.
  const reader = new Database(db.filename)

  try {
    reader.prepare('VACUUM INTO ?').run(path)
  } finally {
    reader.close()
  }

  const backup = new Database(path)

  try {
    checkIntegrity(backup)
    const version = backup
      .prepare<{ user_version: number }>('PRAGMA user_version')
      .get()

    if (version?.user_version !== 7) {
      throw new Error('Invalid Kenium v7 backup')
    }
  } finally {
    backup.close()
  }

  console.info(`[Database] Verified v7 backup: ${path}`)
}

function migrateV7(db: Database) {
  backupV7(db)
  db.exec(tables)
  db.exec(`
    INSERT INTO guild_settings
      (guildId, enabled247, voiceChannelId, textChannelId, language, disableReason)
    SELECT _id, COALESCE(twentyFourSevenEnabled, 0), voiceChannelId, textChannelId,
           lang, last247DisableReason
    FROM col_guildSettings;

    INSERT INTO playlists (id, userId, name, description, createdAt, modifiedAt, playCount)
    SELECT _id, userId, name, description,
           ROUND(unixepoch(createdAt, 'subsec') * 1000),
           ROUND(unixepoch(COALESCE(lastModified, createdAt), 'subsec') * 1000),
           COALESCE(playCount, 0)
    FROM col_playlists_v2;
  `)
  // v7 added these two timestamps after the command checked the metadata budget.
  const quarantined = db
    .prepare(`
    INSERT INTO quarantined_tracks (id, playlistId, reason, original)
    SELECT _id, playlistId, 'oversized_metadata', doc FROM col_tracks_v2
    WHERE length(CAST(json_remove(doc, '$.createdAt', '$.updatedAt') AS BLOB)) > ?
  `)
    .run(PLAYLIST_TRACK_MAX_BYTES).changes

  db.exec(`
    INSERT INTO tracks
      (id, playlistId, title, author, uri, duration, source, identifier, artworkUrl,
       isrc, isStream, addedAt)
    SELECT _id, playlistId, title, author, uri, duration, source, NULLIF(identifier, uri),
           json_extract(doc, '$.artworkUrl'), json_extract(doc, '$.isrc'),
           COALESCE(json_extract(doc, '$.isStream'), 0),
           ROUND(unixepoch(addedAt, 'subsec') * 1000)
    FROM col_tracks_v2 WHERE _id NOT IN (SELECT id FROM quarantined_tracks);
  `)

  const verified = db
    .prepare<{ complete: number }>(`
    SELECT
      (SELECT COUNT(*) FROM guild_settings) = (SELECT COUNT(*) FROM col_guildSettings)
      AND (SELECT COUNT(*) FROM playlists) = (SELECT COUNT(*) FROM col_playlists_v2)
      AND (SELECT COUNT(*) FROM tracks) + (SELECT COUNT(*) FROM quarantined_tracks)
        = (SELECT COUNT(*) FROM col_tracks_v2)
      AS complete
  `)
    .get()

  if (!verified?.complete) {
    throw new Error('Kenium v7 migration row counts did not match')
  }

  db.exec(`
    DROP TABLE col_tracks_v2;
    DROP TABLE col_playlists_v2;
    DROP TABLE col_guildSettings;
  `)
  db.exec(indexes)
  db.exec(`
    UPDATE playlists SET (trackCount, totalDuration) = (
      SELECT COUNT(*), COALESCE(SUM(duration), 0) FROM tracks WHERE playlistId = playlists.id
    );
  `)
  checkIntegrity(db)

  return quarantined
}

export function initializeSchema(db: Database) {
  const version = db
    .prepare<{ user_version: number }>('PRAGMA user_version')
    .get()?.user_version

  if (version === SCHEMA_VERSION) {
    const schema = db
      .prepare<{ count: number }>(`
      SELECT COUNT(*) AS count FROM sqlite_schema
      WHERE type = 'table' AND name IN ('guild_settings', 'playlists', 'tracks', 'quarantined_tracks')
    `)
      .get()

    if (schema?.count !== 4) {
      throw new Error('Incomplete Kenium database schema v8')
    }

    return
  }

  const fresh =
    version === 0 &&
    !db
      .prepare(
        "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*' LIMIT 1"
      )
      .get()

  if (!fresh && version !== 7) {
    throw new Error(
      `Unsupported Kenium database schema v${version}; expected v7, v8 or an empty database`
    )
  }

  if (fresh) {
    db.exec('PRAGMA auto_vacuum = INCREMENTAL')
  }

  let quarantined = 0
  db.transaction(() => {
    if (fresh) {
      db.exec(tables)
      db.exec(indexes)
    } else {
      quarantined = migrateV7(db)
    }

    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`)
  }, true)

  if (version === 7) {
    console.info(
      `[Database] Migrated v7 to v8. Quarantined tracks: ${quarantined}.`
    )

    try {
      db.exec('VACUUM')
    } catch (error) {
      console.warn(
        '[Database] v8 committed; optional compaction failed:',
        error
      )
    }
  }
}
