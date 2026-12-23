import type { Image, loadImage, SKRSContext2D } from '@napi-rs/canvas'
import { imageSize } from 'image-size'
import { readAsset } from '../shared/assets.ts'

const BANNER_WIDTH = 480
const BANNER_HEIGHT = 210
const JPEG_QUALITY = 78
const MAX_PIXELS = 4096 * 2160

type Renderer = {
  ctx: SKRSContext2D
  logo: Image
  loadImage: typeof loadImage
}

// Initialize on first use. A failed setup disables further artwork requests.
let renderer: Renderer | 'disabled' | undefined

export function bannersDisabled() {
  return renderer === 'disabled'
}

async function createRenderer(): Promise<Renderer | 'disabled'> {
  try {
    const { createCanvas, loadImage } = await import('@napi-rs/canvas')
    const mascot = await readAsset('kenium')
    const logo = await loadImage(mascot)
    const canvas = createCanvas(BANNER_WIDTH, BANNER_HEIGHT)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'

    return { ctx, logo, loadImage }
  } catch (error) {
    console.warn(
      '[Now Playing] Cannot initialize @napi-rs/canvas. Check the installation and mascot.',
      error
    )

    return 'disabled'
  }
}

function drawCover(ctx: SKRSContext2D, cover: Image) {
  const scale = Math.max(
    BANNER_WIDTH / cover.width,
    BANNER_HEIGHT / cover.height
  )
  const width = Math.round(cover.width * scale)
  const height = Math.round(cover.height * scale)
  const x = (BANNER_WIDTH - width) / 2
  const y = (BANNER_HEIGHT - height) / 2

  ctx.clearRect(0, 0, BANNER_WIDTH, BANNER_HEIGHT)
  ctx.drawImage(cover, x, y, width, height)
}

// The caller holds the render slot until the shared canvas finishes encoding.
export async function renderBanner(bytes: Buffer, signal: AbortSignal) {
  if (signal.aborted) {
    return
  }

  renderer ??= await createRenderer()

  if (renderer === 'disabled' || signal.aborted) {
    return
  }

  const { width, height } = imageSize(bytes)

  if (width * height > MAX_PIXELS) {
    return
  }

  const { ctx, logo, loadImage } = renderer
  const cover = await loadImage(bytes)

  if (signal.aborted) {
    return
  }

  drawCover(ctx, cover)
  ctx.drawImage(logo, 8, 104)

  return ctx.canvas.encode('jpeg', JPEG_QUALITY)
}
