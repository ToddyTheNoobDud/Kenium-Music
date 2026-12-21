import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

process.chdir(import.meta.dirname)
const binary = resolve(
  'dist',
  process.platform === 'win32' ? 'kenium.exe' : 'kenium'
)
const stamp = `${binary}.build`

function fingerprint() {
  const hash = new Bun.CryptoHasher('sha256')
  hash.update(
    [Bun.version, Bun.revision, process.platform, process.arch].join(':')
  )
  const inputs = [
    'index.ts',
    'scripts/standalone.ts',
    'assets/kenium.png',
    'seyfert.config.ts',
    'package.json',
    'bun.lock',
    'tsconfig.json',
    ...new Bun.Glob('src/**/*').scanSync({ onlyFiles: true })
  ]
  for (const path of inputs.sort()) {
    const content = readFileSync(path)
    hash.update(`${path.length}:${path}:${content.length}:`)
    hash.update(content)
  }
  return hash.digest('hex')
}

function buildStamp(key: string) {
  const file = statSync(binary, { throwIfNoEntry: false })
  return file?.isFile() ? `${key}:${file.size}:${file.mtimeMs}` : undefined
}

const key = fingerprint()
const current = buildStamp(key)
if (
  !current ||
  (await Bun.file(stamp)
    .text()
    .catch(() => '')) !== current
) {
  console.log('[Kenium] Building standalone executable…')
  rmSync(stamp, { force: true })
  const result = Bun.spawnSync([process.execPath, 'run', 'build:aot'], {
    stdio: ['inherit', 'inherit', 'inherit']
  })
  if (!result.success) {
    console.error('[Kenium] Build failed.')
    process.exit(result.exitCode || 1)
  }
  const built = buildStamp(key)
  if (!built) {
    throw new Error(`Build did not produce ${binary}`)
  }
  writeFileSync(stamp, built)
  console.log(`[Kenium] Built ${binary}`)
} else {
  console.log(`[Kenium] Already up to date: ${binary}`)
}
