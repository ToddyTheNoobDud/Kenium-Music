import { AttachmentBuilder } from 'seyfert'
import mascot from '../../assets/kenium.png' with { type: 'file' }
import type { TrackLike } from '../shared/helperTypes.ts'

const CACHE_BYTES = 1024 * 1024
const MAX_DOWNLOAD_BYTES = 2 * 1024 * 1024
const MAX_PIXELS = 4096 * 2160
const DOWNLOAD_TIMEOUT_MS = 3000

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

let freeSlots = 3
const waiting: Array<() => void> = []
let rendering: Promise<Buffer | undefined> = Promise.resolve(undefined)

let renderer: typeof import('sharp').default | null | undefined
const logo = Bun.file(mascot)
  .bytes()
  .then((bytes) => Buffer.from(bytes))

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
    if (typeof value !== 'string') {
      continue
    }
    const url = URL.parse(value)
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
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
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

async function jpeg(bytes: Buffer) {
  if (renderer === undefined) {
    try {
      const { default: sharp } = await import('sharp')
      sharp.cache(false)
      sharp.concurrency(1)
      renderer = sharp
    } catch (error) {
      renderer = null
      console.warn(
        '[Now Playing] Cannot load sharp. Run bun install on this host.',
        error
      )
    }
  }
  if (!renderer) {
    return
  }
  return renderer(bytes, { limitInputPixels: MAX_PIXELS })
    .resize(480, 210, { fit: 'cover' })
    .composite([{ input: await logo, left: 8, top: 104 }])
    .jpeg({ quality: 82 })
    .toBuffer()
}

async function prepare(key: string, url: string) {
  // Bound the number of downloaded covers waiting for the decoder.
  if (freeSlots) {
    freeSlots--
  } else {
    await new Promise<void>((resolve) => waiting.push(resolve))
  }

  try {
    const bytes = await download(url)
    if (!bytes) {
      return
    }

    // A corrupt cover must not block later renders.
    rendering = rendering.then(() => jpeg(bytes)).catch(() => undefined)
    const image = await rendering
    return image && store(key, image)
  } finally {
    pending.delete(key)
    const next = waiting.shift()
    if (next) {
      next()
    } else {
      freeSlots++
    }
  }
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
  if (renderer === null) {
    return
  }
  const url = artwork(track)
  const key = bannerName(track, url)
  const existing = cache.get(key)?.file ?? pending.get(key)
  if (existing || !url) {
    return existing
  }
  const job = prepare(key, url).catch(() => undefined)
  pending.set(key, job)
  return job
}
