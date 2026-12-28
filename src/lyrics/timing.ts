import type { Player } from 'aqualink'
import type { LyricLine } from './karaokeView.ts'

export const lineStart = (line: LyricLine) =>
  line.range?.start ?? line.timestamp ?? 0

export function playbackClock(player: Player, position?: number) {
  const scale = player.filters?.filters.timescale
  const speed =
    player.paused || !player.playing
      ? 0
      : (scale?.speed ?? 1) * (scale?.rate ?? 1)

  // Only the node's sample uses wall time. Local controls supply a position now.
  if (position === undefined) {
    const age =
      player.timestamp > 0 ? Math.max(0, Date.now() - player.timestamp) : 0
    position = (player.position || 0) + age * speed
  }

  return { position, speed, at: performance.now() }
}

export function currentPosition(clock: ReturnType<typeof playbackClock>) {
  return clock.position + (performance.now() - clock.at) * clock.speed
}

// Find the last line that has started, or -1 before the first lyric.
export function findLyricIndex(lines: LyricLine[], positionMs: number) {
  let low = 0
  let high = lines.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    const line = lines[middle]

    if (line && lineStart(line) <= positionMs) {
      low = middle + 1
    } else {
      high = middle
    }
  }

  return low - 1
}
