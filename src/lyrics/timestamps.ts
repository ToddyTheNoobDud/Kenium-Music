import { safeText } from './matching.ts'
import type { LyricsLine } from './query.ts'

const LRC_LINE_TIMESTAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
const LRC_WORD_TIMESTAMP = /<\d{1,3}:\d{1,2}(?:\.\d{1,3})?>/g

function sortedLines(lines: LyricsLine[]) {
  if (!lines.length) {
    return null
  }

  lines.sort((a, b) => a.range.start - b.range.start)

  return lines.filter((line, index) => {
    const previous = lines[index - 1]

    return (
      previous?.line !== line.line || previous.range.start !== line.range.start
    )
  })
}

export function parseLrc(content: string) {
  const lines: LyricsLine[] = []

  for (const row of content.split(/\r?\n/)) {
    const stamps = [...row.matchAll(LRC_LINE_TIMESTAMP)]

    if (!stamps.length) {
      continue
    }

    const line = safeText(
      row.replace(LRC_LINE_TIMESTAMP, ' ').replace(LRC_WORD_TIMESTAMP, ' ')
    )

    if (!line) {
      continue
    }

    for (const [, minutes, seconds, fraction = ''] of stamps) {
      const start =
        Number(minutes) * 60_000 +
        Number(seconds) * 1000 +
        Number(fraction.padEnd(3, '0'))
      lines.push({ line, range: { start } })
    }
  }

  return sortedLines(lines)
}
