import { existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

// Resolve the project directory before loading .env and opening storage.
const cwd = process.cwd()
const root = dirname(cwd)
if (
  basename(cwd).toLowerCase() === 'dist' &&
  dirname(process.execPath) === cwd &&
  existsSync(join(root, 'seyfert.config.ts')) &&
  existsSync(join(root, 'package.json'))
) {
  process.chdir(root)
}

await import('../index.ts')
