import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { type CollectionOptions, SQLiteCollection } from './collection.ts'
import { closeStatement, Database, type Statement } from './sqlite.ts'

export { generateId } from './collection.ts'

export const SCHEMA_VERSION = 7

interface SimpleDBOptions {
  dbPath?: string
}

interface CheckpointResult {
  busy: number
  log: number
  checkpointed: number
}

export class SimpleDB {
  readonly db: Database
  private readonly collections = new Map<
    string,
    SQLiteCollection<Record<string, unknown>>
  >()

  private readonly checkpointStatement: Statement<CheckpointResult, []>

  private readonly checkpointTimer: ReturnType<typeof setInterval>
  private readonly optimizeTimer: ReturnType<typeof setInterval>
  private static readonly CHECKPOINT_INTERVAL_MS = 120000 // 2 minutes
  private static readonly OPTIMIZE_INTERVAL_MS = 24 * 60 * 60 * 1000 // Daily
  private static readonly SLOW_MAINTENANCE_MS = 50

  constructor(options: SimpleDBOptions = {}) {
    const defaultDir = join(process.cwd(), 'db')
    const dbPath = options.dbPath || join(defaultDir, 'sey.sqlite')

    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true })
    }

    this.db = new Database(dbPath)

    // WAL and optimize can change the file even before tables are created.
    try {
      const version = this.userVersion
      const fresh =
        version === 0 &&
        !this.db
          .query(
            "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*' LIMIT 1"
          )
          .get()

      if (version !== SCHEMA_VERSION && !fresh) {
        throw new Error(
          `Unsupported Kenium database schema v${version}; expected v${SCHEMA_VERSION} or an empty database`
        )
      }
    } catch (error) {
      this.db.close()
      throw error
    }

    for (const pragma of [
      'busy_timeout = 1000',
      'auto_vacuum = INCREMENTAL',
      'journal_mode = WAL',
      'synchronous = NORMAL',
      'cache_size = -10000',
      'temp_store = MEMORY',
      'mmap_size = 268435456',
      'foreign_keys = ON',
      'journal_size_limit = 5242880',
      'trusted_schema = OFF'
    ]) {
      this.db.exec(`PRAGMA ${pragma}`)
    }

    try {
      // Recommended for long-lived connections.
      this.db.prepare('PRAGMA optimize = 0x10002').run()
    } catch {}

    this.checkpointStatement = this.db.prepare('PRAGMA wal_checkpoint(PASSIVE)')
    this.checkpointTimer = setInterval(() => {
      this.checkpointPassive()
    }, SimpleDB.CHECKPOINT_INTERVAL_MS).unref()

    this.optimizeTimer = setInterval(() => {
      try {
        const startedAt = performance.now()
        this.db.prepare('PRAGMA optimize').run()
        const durationMs = performance.now() - startedAt

        if (durationMs >= SimpleDB.SLOW_MAINTENANCE_MS) {
          console.warn('[SimpleDB] Slow optimize', { durationMs })
        }
      } catch (error) {
        console.error('[SimpleDB] Optimize failed:', error)
      }
    }, SimpleDB.OPTIMIZE_INTERVAL_MS).unref()
  }

  collection<DocumentType extends Record<string, unknown>>(
    name: string,
    options?: CollectionOptions
  ): SQLiteCollection<DocumentType> {
    const existing = this.collections.get(name)

    if (existing) {
      return existing as SQLiteCollection<DocumentType>
    }

    const collection = new SQLiteCollection<DocumentType>(
      this.db,
      name,
      options
    )
    this.collections.set(name, collection)

    return collection
  }

  get userVersion() {
    return this.db.query<{ user_version: number }>('PRAGMA user_version').get()
      ?.user_version
  }

  transaction(callback: () => void): void {
    this.db.transaction(callback)
  }

  checkpointPassive(): void {
    try {
      const vacuumStartedAt = performance.now()
      this.db.prepare('PRAGMA incremental_vacuum(64)').all()
      const vacuumDurationMs = performance.now() - vacuumStartedAt

      if (vacuumDurationMs >= SimpleDB.SLOW_MAINTENANCE_MS) {
        console.warn('[SimpleDB] Slow incremental vacuum', {
          durationMs: vacuumDurationMs
        })
      }

      const checkpointStartedAt = performance.now()
      const [result] = this.checkpointStatement.all()
      const durationMs = performance.now() - checkpointStartedAt

      if (
        result &&
        (result.busy ||
          result.log > result.checkpointed ||
          durationMs >= SimpleDB.SLOW_MAINTENANCE_MS)
      ) {
        console.warn('[SimpleDB] Slow or incomplete passive checkpoint', {
          ...result,
          durationMs
        })
      }
    } catch (err) {
      console.error('[SimpleDB] Passive checkpoint failed:', err)
    }
  }

  checkpoint(): void {
    try {
      const [result] = this.db
        .query<CheckpointResult, []>('PRAGMA wal_checkpoint(TRUNCATE)')
        .all()

      if (result?.busy) {
        console.warn('[SimpleDB] Incomplete truncate checkpoint', result)
      }
    } catch (err) {
      console.error('[SimpleDB] Checkpoint failed:', err)
    }
  }

  close(): void {
    clearInterval(this.checkpointTimer)
    clearInterval(this.optimizeTimer)

    this.checkpoint()

    this.collections.clear()
    closeStatement(this.checkpointStatement)

    try {
      this.db.close()
    } catch {}
  }
}
