import { isIP } from 'node:net'
import { AttachmentBuilder } from 'seyfert'
import { lru } from 'tiny-lru'
import mascot from '../../assets/kenium.png' with { type: 'file' }
import type { TrackLike } from '../shared/helperTypes.ts'

const CACHE_BYTES = 1024 * 1024
const MAX_DOWNLOAD_BYTES = 2 * 1024 * 1024
const MAX_PIXELS = 4096 * 2160

const cache = new Map<string, { file: AttachmentBuilder; size: number }>()
type BannerJob = {
  promise: Promise<AttachmentBuilder | undefined>
  controller: AbortController
  owners: Set<object | undefined>
}

const pending = new Map<string, BannerJob>()
const failures = lru<'retry' | 'blocked'>(128, 30_000, true)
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

export function artwork(
  track: Pick<TrackLike, 'pluginInfo' | 'info' | 'artworkUrl'>
) {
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
    const host = url.hostname.replace(/\.$/, '')
    if (host.includes('.') && !host.endsWith('.localhost') && !isIP(host)) {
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

async function download(url: string, owner: AbortSignal) {
  const response = await fetch(url, {
    signal: AbortSignal.any([owner, AbortSignal.timeout(5000)]),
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

async function createRenderer() {
  const { createCanvas, loadImage } = await import('@napi-rs/canvas')
  const logo = await loadImage(
    Buffer.from(await Bun.file(mascot).arrayBuffer())
  )
  // withRenderSlot keeps this canvas exclusive until encoding finishes.
  const canvas = createCanvas(480, 210)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'

  return async (bytes: Buffer, signal: AbortSignal) => {
    const { width, height } = await new Bun.Image(bytes).metadata()
    if (signal.aborted || width * height > MAX_PIXELS) return
    const cover = await loadImage(bytes)
    if (signal.aborted) return
    const scale = Math.max(
      canvas.width / cover.width,
      canvas.height / cover.height
    )
    const w = Math.round(cover.width * scale)
    const h = Math.round(cover.height * scale)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(cover, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
    ctx.drawImage(logo, 8, 104)
    return canvas.encode('jpeg', 78)
  }
}

let render: Awaited<ReturnType<typeof createRenderer>> | null | undefined

async function renderBanner(key: string, bytes: Buffer, signal: AbortSignal) {
  if (render === undefined) {
    try {
      render = await createRenderer()
    } catch (error) {
      render = null
      console.warn(
        '[Now Playing] Cannot initialize @napi-rs/canvas. Check the installation and mascot.',
        error
      )
    }
  }
  if (!render || signal.aborted) {
    return
  }
  const image = await render(bytes, signal)
  if (image && !signal.aborted) return store(key, image)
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

export function cancelBanners(owner: object, keep?: TrackLike) {
  if (!pending.size) return
  const keepKey = keep && bannerName(keep)
  for (const [key, job] of pending) {
    if (key === keepKey || !job.owners.delete(owner) || job.owners.size)
      continue
    pending.delete(key)
    job.controller.abort()
  }
}

async function prepareBanner(key: string, url: string, signal: AbortSignal) {
  if (signal.aborted) return
  const bytes = await download(url, signal).catch(() => undefined)
  if (signal.aborted) return
  if (!bytes) {
    failures.set(url, 'blocked')
    return
  }

  return withRenderSlot(async () => {
    if (signal.aborted) return
    try {
      const file = await renderBanner(key, bytes, signal)
      if (file) failures.delete(url)
      return file
    } catch {
      // Allow one immediate retry for a truncated or corrupt image.
      if (!signal.aborted)
        failures.set(url, failures.get(url) ? 'blocked' : 'retry')
    }
  })
}

export function getBanner(track: TrackLike, owner?: object) {
  if (render === null) {
    return
  }
  const url = artwork(track)
  const key = bannerName(track, url)
  const existing = cache.get(key)?.file
  if (existing) {
    return existing
  }
  const active = pending.get(key)
  if (active) {
    active.owners.add(owner)
    return active.promise
  }
  if (!url || failures.get(url) === 'blocked') return

  // An independent request (e.g. /nowplaying) survives player skips.
  const controller = new AbortController()
  const promise = withDownloadSlot(() =>
    prepareBanner(key, url, controller.signal)
  ).finally(() => {
    if (pending.get(key)?.controller === controller) pending.delete(key)
  })
  pending.set(key, { promise, controller, owners: new Set([owner]) })
  return promise
}
