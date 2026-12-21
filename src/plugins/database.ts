import { createPlugin } from 'seyfert'
import {
  closeDatabase,
  getDatabase,
  initializeDatabase
} from '../storage/collections.ts'

export const databasePlugin = (dbPath?: string) =>
  createPlugin({
    name: 'database',
    client: { db: () => getDatabase },
    setup() {
      initializeDatabase(dbPath)
    },
    teardown() {
      closeDatabase()
    }
  })
