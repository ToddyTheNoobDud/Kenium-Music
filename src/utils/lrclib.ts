import { APP_VERSION } from '../shared/constants.ts'
import { LyricsCache } from './lyrics/cache.ts'
import {
  durationScore,
  norm,
  normalizeArtist,
  normalizeTitle,
  safeNumber,
  safeText,
  similarity,
  stripCollaboratorSuffix,
  stripFeaturing,
  uniqueBy
} from './lyrics/matching.ts'
import type {
  LyricsFindOptions,
  LyricsResult,
  LyricsSearchHints
} from './lyrics/query.ts'
import { buildSearchTarget, type SearchTarget } from './lyrics/query.ts'
import { parseLrc } from './lyrics/timestamps.ts'

const BASE_URL = 'https://lrclib.net/api'
const USER_AGENT = `Kenium/${APP_VERSION} (Discord music bot)`
const REQUEST_TIMEOUT_MS = 8000
const REQUEST_MIN_INTERVAL_MS = 300
const RETRY_AFTER_MAX_MS = 15_000
const MAX_REQUEST_ATTEMPTS = 3

const MIN_DURATION_SECONDS = 1
const MAX_DURATION_SECONDS = 3600
const MAX_TITLE_VARIANTS = 4
const STRONG_MATCH_SCORE = 78
const MIN_ARTIST_MATCH_SCORE = 52
const MIN_TITLE_ONLY_SCORE = 42

class HttpError extends Error {
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.name = 'HttpError'
  }
}

interface LrclibRecord {
  id?: number
  trackName?: string
  artistName?: string
  duration?: number
  instrumental?: boolean
  plainLyrics?: string | null
  syncedLyrics?: string | null
}

interface ScoredRecord {
  record: LrclibRecord
  score: number
}

const hasText = (value: unknown) =>
  typeof value === 'string' && /\S/.test(value)

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    ;(timer as NodeJS.Timeout).unref?.()
  })

const parseRetryAfter = (value: string | null): number => {
  if (!value) {
    return 0
  }

  const seconds = Number(value.trim())
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0
  }

  return Math.ceil(seconds * 1000)
}

const discardBody = async (response: Response) => {
  try {
    await response.body?.cancel()
  } catch {}
}

const toDurationSeconds = (durationMs: number | undefined) => {
  if (!durationMs || durationMs <= 0) {
    return undefined
  }

  const seconds = Math.round(durationMs / 1000)
  if (seconds < MIN_DURATION_SECONDS || seconds > MAX_DURATION_SECONDS) {
    return undefined
  }

  return seconds
}

// Only a variant: the untouched title is always tried first, so
// music-video timings that only exist under the full title still match.
// cuz lrclib has some nice support for music video synced lyrics.
export const stripPipeSuffix = (value: string) =>
  (value.split('|')[0] ?? value).trim()

const DASH_JUNK_SUFFIX =
  /\s+-\s+(?:ncs\b.*|copyright.*|official(?:\s+music)?\s+video|official\s+audio|lyrics?\s+video|(?:official\s+)?audio|visualizer|\bmvs?\b)$/i

export const stripDashJunkSuffix = (value: string) =>
  value.replace(DASH_JUNK_SUFFIX, '').trim()

export const buildTitleVariants = (title: string): string[] => {
  const direct = norm(title)
  const withoutGuests = norm(stripCollaboratorSuffix(title))
  const cleanedBase = stripDashJunkSuffix(stripPipeSuffix(title))
  const cleaned = norm(cleanedBase)
  const cleanedWithoutGuests = norm(stripCollaboratorSuffix(cleanedBase))

  return uniqueBy(
    [direct, withoutGuests, cleaned, cleanedWithoutGuests].filter(Boolean),
    (value) => normalizeTitle(value)
  )
}

export const buildArtistVariants = (artist: string): string[] => {
  const direct = norm(artist)
  const head = stripFeaturing(artist)
    .split(/\s*(?:&|,|\+|×)\s*|\s+x\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)[0]

  return uniqueBy([direct, norm(head ?? '')].filter(Boolean), (value) =>
    normalizeArtist(value)
  )
}

export class Lrclib {
  private queue: Promise<unknown> = Promise.resolve()
  private lastRequestAt = 0
  private readonly cache = new LyricsCache()

  async findLyrics(
    query: string,
    hints?: LyricsSearchHints,
    opts: LyricsFindOptions = {}
  ): Promise<LyricsResult | null> {
    const target = buildSearchTarget(query, hints)
    if (!target) {
      return null
    }

    const cacheKey = `${target.normalizedArtist ?? ''}|${target.normalizedTitle}`
    const cached = this.getCached(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    // Independent attempts: an exact hit survives a search outage and
    // vice versa.
    const exactBest = await this.tryExactGet(target, opts).catch(() => null)
    const searchBest = await this.searchBestMatch(target, opts).catch(
      () => null
    )

    let best: ScoredRecord | null = null
    if (exactBest) {
      best = exactBest
    }

    if (searchBest && (!best || searchBest.score > best.score)) {
      best = searchBest
    }

    const result = best ? this.formatRecord(best.record) : null
    this.setCached(cacheKey, result)

    return result
  }

  getCached(key: string) {
    return this.cache.get(key)
  }

  setCached(key: string, value: LyricsResult | null) {
    this.cache.set(key, value)
  }

  async request<T>(
    endpointPath: string,
    params: Record<string, string | number | undefined>
  ): Promise<T | null> {
    const url = new URL(`${BASE_URL}${endpointPath}`)

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value))
      }
    }

    const task = this.queue.then(() => this.performRequest<T>(url.toString()))
    this.queue = task.then(
      () => undefined,
      () => undefined
    )

    return task
  }

  private async performRequest<T>(url: string): Promise<T | null> {
    for (let attempt = 1; attempt <= MAX_REQUEST_ATTEMPTS; attempt++) {
      await this.waitForSlot()

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      ;(timeoutId as NodeJS.Timeout).unref?.()

      try {
        const response = await fetch(url, {
          headers: {
            accept: 'application/json',
            'user-agent': USER_AGENT
          },
          signal: controller.signal
        })

        if (response.status === 404) {
          await discardBody(response)

          return null
        }

        if (response.status === 429 && attempt < MAX_REQUEST_ATTEMPTS) {
          const retryAfterMs = parseRetryAfter(
            response.headers.get('retry-after')
          )

          if (retryAfterMs > 0 && retryAfterMs <= RETRY_AFTER_MAX_MS) {
            await discardBody(response)
            await sleep(retryAfterMs)
            continue
          }
        }

        if (!response.ok) {
          await discardBody(response)
          throw new HttpError(response.status)
        }

        return (await response.json()) as T
      } finally {
        clearTimeout(timeoutId)
      }
    }

    throw new HttpError(429)
  }

  private async waitForSlot(): Promise<void> {
    const elapsed = Date.now() - this.lastRequestAt
    const remaining = REQUEST_MIN_INTERVAL_MS - elapsed
    if (remaining > 0) {
      await sleep(remaining)
    }

    this.lastRequestAt = Date.now()
  }

  private minimumScore(target: SearchTarget) {
    return target.artist ? MIN_ARTIST_MATCH_SCORE : MIN_TITLE_ONLY_SCORE
  }

  private hasContent(record: LrclibRecord, requireSynced = false) {
    if (record.instrumental) {
      return false
    }

    if (requireSynced) {
      return hasText(record.syncedLyrics)
    }

    return hasText(record.syncedLyrics) || hasText(record.plainLyrics)
  }

  private scoreRecord(record: LrclibRecord, target: SearchTarget) {
    const title = safeText(record.trackName)
    const artist = safeText(record.artistName)
    const titleScore = similarity(title, target.title)
    const artistScore = target.artist ? similarity(artist, target.artist) : 0

    let score = titleScore * 60

    if (target.artist) {
      score += artistScore * 28
      if (artistScore < 0.25) {
        score -= 12
      }
    }

    if (titleScore < 0.35) {
      score -= 18
    }

    if (titleScore === 1) {
      score += 12
    }

    if (target.artist && artistScore === 1) {
      score += 6
    }

    const seconds = safeNumber(record.duration)
    score +=
      durationScore(
        target.durationMs,
        seconds !== undefined ? Math.round(seconds * 1000) : undefined
      ) * 10
    if (hasText(record.syncedLyrics)) {
      score += 8
    }

    if (hasText(record.plainLyrics)) {
      score += 4
    }

    return score
  }

  private formatRecord(record: LrclibRecord): LyricsResult {
    const lines = record.syncedLyrics ? parseLrc(record.syncedLyrics) : null
    const plain =
      typeof record.plainLyrics === 'string' ? record.plainLyrics.trim() : ''
    const derived = lines?.map((line) => line.line).join('\n') ?? ''
    const seconds = safeNumber(record.duration)

    return {
      text: plain || derived || null,
      lines,
      track: {
        id: typeof record.id === 'number' ? record.id : undefined,
        title: safeText(record.trackName),
        author: safeText(record.artistName),
        durationMs:
          seconds !== undefined ? Math.round(seconds * 1000) : undefined
      },
      source: 'LRCLIB'
    }
  }

  private async tryExactGet(
    target: SearchTarget,
    opts: LyricsFindOptions = {}
  ): Promise<ScoredRecord | null> {
    if (!target.artist) {
      return null
    }

    const seconds = toDurationSeconds(target.durationMs)
    const minimum = this.minimumScore(target)
    const requireSynced = opts.requireSynced ?? false
    let best: ScoredRecord | null = null

    for (const title of buildTitleVariants(target.title).slice(
      0,
      MAX_TITLE_VARIANTS
    )) {
      for (const artist of buildArtistVariants(target.artist)) {
        const record = await this.request<LrclibRecord>('/get', {
          track_name: title,
          artist_name: artist,
          ...(seconds !== undefined ? { duration: seconds } : {})
        })

        if (!record || !this.hasContent(record, requireSynced)) {
          continue
        }

        const score = this.scoreRecord(record, target)
        if (score < minimum) {
          continue
        }

        if (!best || score > best.score) {
          best = { record, score }
        }
      }
    }

    return best
  }

  private buildSearchParams(
    target: SearchTarget
  ): Array<Record<string, string>> {
    const attempts: Array<Record<string, string>> = []

    for (const title of buildTitleVariants(target.title).slice(
      0,
      MAX_TITLE_VARIANTS
    )) {
      if (target.artist) {
        attempts.push({ track_name: title, artist_name: target.artist })
      }
    }

    if (target.artist) {
      attempts.push({ q: `${target.artist} ${target.title}` })
    }

    attempts.push({ q: target.rawQuery || target.title })
    attempts.push({ q: target.title })

    return uniqueBy(attempts, (params) => JSON.stringify(params))
  }

  private async searchBestMatch(
    target: SearchTarget,
    opts: LyricsFindOptions = {}
  ): Promise<ScoredRecord | null> {
    let best: ScoredRecord | null = null
    const requireSynced = opts.requireSynced ?? false

    for (const params of this.buildSearchParams(target)) {
      const records = await this.request<LrclibRecord[]>('/search', params)
      if (!Array.isArray(records)) {
        continue
      }

      for (const record of records) {
        if (!record || !this.hasContent(record, requireSynced)) {
          continue
        }

        const score = this.scoreRecord(record, target)
        if (!best || score > best.score) {
          best = { record, score }
        }
      }

      if (best && best.score >= STRONG_MATCH_SCORE) {
        break
      }
    }

    if (!best || best.score < this.minimumScore(target)) {
      return null
    }

    return best
  }
}
