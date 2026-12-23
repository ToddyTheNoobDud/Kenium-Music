export const REJOIN_DELAY = 5000
export const MAX_REJOIN_FAILURES = 5
const BACKOFF_BASE_DELAY = 30000

export class RejoinBackoff {
  failures = new Map<string, { count: number; lastAttempt: number }>()

  count(guildId: string) {
    return this.failures.get(guildId)?.count ?? 0
  }

  getDelay(guildId: string): number {
    const entry = this.failures.get(guildId)

    if (!entry) {
      return REJOIN_DELAY
    }

    const resetTime = BACKOFF_BASE_DELAY * 2 ** (entry.count - 1)
    const elapsed = Date.now() - entry.lastAttempt
    const remaining = resetTime - elapsed

    return Math.max(REJOIN_DELAY, remaining)
  }

  recordFailure(guildId: string) {
    const entry = this.failures.get(guildId)
    this.failures.set(guildId, {
      count: (entry?.count ?? 0) + 1,
      lastAttempt: Date.now()
    })
  }

  reset(guildId: string) {
    this.failures.delete(guildId)
  }

  cleanup() {
    const now = Date.now()
    const expireTime = 600000

    for (const [guildId, entry] of this.failures) {
      // Exhausted retries remain stopped until recovery succeeds or 24/7 is reset.
      if (entry.count >= MAX_REJOIN_FAILURES) {
        continue
      }

      if (now - entry.lastAttempt > expireTime) {
        this.failures.delete(guildId)
      }
    }
  }
}
