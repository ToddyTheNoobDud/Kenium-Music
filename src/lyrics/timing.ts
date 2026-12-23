import type { Player } from 'aqualink'
import type { LyricLine } from './karaokeView.ts'

export const lineStart = (line: LyricLine) =>
  line.range?.start ?? line.timestamp ?? 0

export const isPaused = (player: Player) => player.paused || !player.playing

export function estimatedPosition(player: Player) {
  const position = Number.isFinite(player.position) ? player.position : 0

  if (
    isPaused(player) ||
    !Number.isFinite(player.timestamp) ||
    player.timestamp <= 0
  ) {
    return position
  }

  return position + Math.max(0, Date.now() - player.timestamp)
}

export function positionSnapshot(
  player: Player,
  position = estimatedPosition(player)
) {
  return {
    position,
    measuredAt: Date.now(),
    playerPosition: player.position,
    playerTimestamp: player.timestamp
  }
}

export function currentPosition(
  player: Player,
  previous: ReturnType<typeof positionSnapshot>
) {
  if (player.timestamp !== previous.playerTimestamp) {
    return estimatedPosition(player)
  }

  // Local seeks precede the next server timestamp.
  if (player.position !== previous.playerPosition) {
    return player.position
  }

  if (isPaused(player)) {
    return previous.position
  }

  return previous.position + Math.max(0, Date.now() - previous.measuredAt)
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
