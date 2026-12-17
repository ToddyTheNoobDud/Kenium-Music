import { safeNumber, safeText } from './matching.ts'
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

type Subtitle = {
  time?: { total?: unknown; start?: unknown }
  total?: unknown
  start?: unknown
  milliseconds?: unknown
  text?: unknown
  text_display?: unknown
  text_highlighted?: unknown
  lyrics?: unknown
  line?: unknown
}

function subtitleStart(entry: Subtitle) {
  const time =
    safeNumber(entry.time?.total) ??
    safeNumber(entry.time?.start) ??
    safeNumber(entry.total) ??
    safeNumber(entry.start) ??
    safeNumber(entry.milliseconds) ??
    0

  return Math.round(time > 1000 ? time : time * 1000)
}

export function parseSubtitles(body: string) {
  try {
    const data = JSON.parse(body)
    const entries = Array.isArray(data) ? data : data?.subtitle
    if (!Array.isArray(entries)) {
      return null
    }

    const lines: LyricsLine[] = []

    for (const entry of entries as Subtitle[]) {
      const line =
        safeText(entry.text) ||
        safeText(entry.text_display) ||
        safeText(entry.text_highlighted) ||
        safeText(entry.lyrics) ||
        safeText(entry.line)
      if (line) {
        lines.push({ line, range: { start: subtitleStart(entry) } })
      }
    }

    return sortedLines(lines)
  } catch {
    return null
  }
}
