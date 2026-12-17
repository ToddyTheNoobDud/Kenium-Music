import type { LyricsResult } from './query.ts'

const CACHE_TTL_MS = 300_000
const MAX_CACHE_ENTRIES = 100
interface CacheEntry<T> {
  value: T
  expires: number
}

export class LyricsCache {
  private readonly cache = new Map<string, CacheEntry<LyricsResult | null>>()

  private removeExpired(now: number) {
    for (const [cacheKey, entry] of this.cache) {
      if (entry.expires <= now) {
        this.cache.delete(cacheKey)
      }
    }
  }

  get(key: string) {
    const entry = this.cache.get(key)
    if (!entry) {
      return undefined
    }

    if (entry.expires <= Date.now()) {
      this.removeExpired(Date.now())

      return undefined
    }

    // Keep the most recently used results at the end.
    this.cache.delete(key)
    this.cache.set(key, entry)

    return entry.value
  }

  set(key: string, value: LyricsResult | null) {
    const now = Date.now()
    this.removeExpired(now)

    while (this.cache.size >= MAX_CACHE_ENTRIES) {
      const firstKey = this.cache.keys().next().value as string | undefined
      if (!firstKey) {
        break
      }

      this.cache.delete(firstKey)
    }

    this.cache.set(key, { value, expires: now + CACHE_TTL_MS })
  }
}
