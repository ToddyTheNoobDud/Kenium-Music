import { AttachmentBuilder } from 'seyfert'
import mascot from '../../assets/kenium.png' with { type: 'file' }
import type { TrackLike } from '../shared/helperTypes.ts'

const CACHE_BYTES = 1024 * 1024
const MAX_DOWNLOAD_BYTES = 2 * 1024 * 1024
const MAX_PIXELS = 4096 * 2160

const artworkHosts = [
  'ytimg.com',
  'ggpht.com',
  'googleusercontent.com',
  'scdn.co',
  'spotifycdn.com',
  'sndcdn.com',
  'dzcdn.net',
  'mzstatic.com',
  'i.imgur.com',
  'cdn.discordapp.com',
  'media.discordapp.net'
]

const cache = new Map<string, { file: AttachmentBuilder; size: number }>()
const pending = new Map<string, Promise<AttachmentBuilder | undefined>>()
let cachedBytes = 0

// Hold up to three covers in memory, with only one decoded at a time.
const withDownloadSlot = limit(3)
const withRenderSlot = limit(1)

function limit(slots: number) {
  const waiting: Array<() => void> = []
  return async (run: () => Promise<AttachmentBuilder | undefined>) => {
    if (slots) {
      slots--
    } else {
      await new Promise<void>((resolve) => waiting.push(resolve))
    }
    try {
      return await run()
    } finally {
      const next = waiting.shift()
      if (next) {
        next()
      } else {
        slots++
      }
    }
  }
}

function artwork(track: TrackLike) {
  const info = track.pluginInfo
  for (const value of [
    // YouTube's high thumbnail is already 480 px wide.
    info?.thumbnailHigh,
    track.artworkUrl,
    track.info?.artworkUrl,
    info?.thumbnailMedium,
    info?.thumbnailDefault
  ]) {
    const url = typeof value === 'string' ? URL.parse(value) : null
    if (
      url?.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password
    ) {
      continue
    }
    if (
      artworkHosts.some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`)
      )
    ) {
      return url.href
    }
  }
}

export function bannerName(track: TrackLike, url?: string) {
  const id = track.identifier
  if (
    id &&
    /^[\w-]{11}$/.test(id) &&
    track.sourceName?.toLowerCase() === 'youtube'
  ) {
    return `kenium-yt-${id}`
  }
  return `kenium-${Bun.hash(url ?? artwork(track) ?? '').toString(36)}`
}

async function download(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(3000),
    redirect: 'error'
  })
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get('content-length')) > MAX_DOWNLOAD_BYTES ||
    !response.headers.get('content-type')?.startsWith('image/')
  ) {
    await response.body?.cancel()
    return
  }

  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.byteLength
    if (size > MAX_DOWNLOAD_BYTES) {
      return
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size)
}

let sharp: typeof import('sharp').default | null | undefined
const logo = Bun.file(mascot).arrayBuffer().then(Buffer.from)

async function renderBanner(key: string, bytes: Buffer) {
  if (sharp === undefined) {
    try {
      sharp = (await import('sharp')).default
      sharp.cache(false)
      sharp.concurrency(1)
    } catch (error) {
      sharp = null
      console.warn(
        '[Now Playing] Cannot load sharp. Run bun install on this host.',
        error
      )
    }
  }
  if (!sharp) {
    return
  }
  const image = await sharp(bytes, { limitInputPixels: MAX_PIXELS })
    .resize(480, 210, { fit: 'cover' })
    .composite([{ input: await logo, left: 8, top: 104 }])
    .jpeg({ quality: 82 })
    .toBuffer()
  return store(key, image)
}

function store(key: string, bytes: Buffer) {
  const file = new AttachmentBuilder()
    .setFile('buffer', bytes)
    .setName(`${key}.jpg`)
  if (bytes.length > CACHE_BYTES) {
    return file
  }
  for (const [name, old] of cache) {
    if (cachedBytes + bytes.length <= CACHE_BYTES) {
      break
    }
    cache.delete(name)
    cachedBytes -= old.size
  }
  cache.set(key, { file, size: bytes.length })
  cachedBytes += bytes.length
  return file
}

export function getBanner(track: TrackLike) {
  if (sharp === null) {
    return
  }
  const url = artwork(track)
  const key = bannerName(track, url)
  const existing = cache.get(key)?.file ?? pending.get(key)
  if (existing || !url) {
    return existing
  }
  const job = withDownloadSlot(async () => {
    const bytes = await download(url)
    return bytes && withRenderSlot(() => renderBanner(key, bytes))
  })
    .catch(() => undefined)
    .finally(() => pending.delete(key))
  pending.set(key, job)
  return job
}
