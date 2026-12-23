import type { Database as BunDatabase } from 'bun:sqlite'
import { createRequire } from 'node:module'
import type { DatabaseSync, SQLInputValue } from 'node:sqlite'

// Keep a single SQLite driver per runtime, including other connections to the WAL.
const load = createRequire(import.meta.url)
const Driver = process.versions.bun
  ? (load('bun:sqlite') as typeof import('bun:sqlite')).Database
  : (load('node:sqlite') as typeof import('node:sqlite')).DatabaseSync

export interface Statement<T, P extends SQLInputValue[]> {
  all(...params: P): T[]
  get(...params: P): T | undefined
  run(...params: P): { changes: number }
  close?(): void
  finalize?(): void
}

export function closeStatement(
  statement: Pick<Statement<unknown, []>, 'close' | 'finalize'>
) {
  if (statement.finalize) {
    statement.finalize()
  } else {
    statement.close?.()
  }
}

export class Database {
  readonly filename: string
  private readonly connection: DatabaseSync | BunDatabase

  constructor(path: string) {
    this.filename = path
    this.connection = new Driver(path)
  }

  prepare<T = unknown, P extends SQLInputValue[] = SQLInputValue[]>(
    sql: string
  ): Statement<T, P> {
    // SQLite cannot infer row shapes from SQL. Keep the type assertion here.
    return this.connection.prepare(sql) as unknown as Statement<T, P>
  }

  query<T = unknown, P extends SQLInputValue[] = SQLInputValue[]>(
    sql: string
  ): Statement<T, P> {
    // Bun caches recurring queries and releases them when the connection closes.
    if ('query' in this.connection) {
      return this.connection.query(sql) as unknown as Statement<T, P>
    }

    return this.prepare<T, P>(sql)
  }

  exec(sql: string): void {
    this.connection.exec(sql)
  }

  transaction(callback: () => void, immediate = false): void {
    if ('transaction' in this.connection) {
      const transaction = this.connection.transaction(callback)

      if (immediate) {
        transaction.immediate()
      } else {
        transaction()
      }

      return
    }

    // SQLite resolves repeated savepoint names to the innermost match.
    const nested = this.connection.isTransaction
    this.exec(
      nested
        ? 'SAVEPOINT nested_write'
        : immediate
          ? 'BEGIN IMMEDIATE'
          : 'BEGIN'
    )
    try {
      callback()
      this.exec(nested ? 'RELEASE nested_write' : 'COMMIT')
    } catch (error) {
      // SQLite can already have rolled back the whole transaction.
      if (this.connection.isTransaction) {
        this.exec(
          nested ? 'ROLLBACK TO nested_write; RELEASE nested_write' : 'ROLLBACK'
        )
      }

      throw error
    }
  }

  close(): void {
    if ('transaction' in this.connection) {
      this.connection.close(true)
    } else {
      this.connection.close()
    }
  }
}
