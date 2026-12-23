import { formatDuration } from '../shared/format.ts'
import type { LyricsLine } from './query.ts'

const MAX_EMBED_LENGTH = 1800
const MAX_SYNC_LINES_PER_PAGE = 18
function formatSyncedLyrics(lines: LyricsLine[]) {
  return lines
    .map((line) => {
      const lyric = String(line.line || '')
        .replace(/\s+/g, ' ')
        .trim()

      if (!lyric) {
        return null
      }

      const stamp = line.range?.start
      const label =
        stamp !== undefined ? formatDuration(stamp).padStart(5, ' ') : '  -- '

      return `\`${label}\`  ${lyric}`
    })
    .filter((line): line is string => Boolean(line))
}

function formatTextLyrics(plainText: string) {
  const cleaned = plainText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  if (!cleaned) {
    return ''
  }

  return cleaned
    .split('\n')
    .map((line) => (line ? `> ${line}` : ''))
    .join('\n')
}

function chunkTextContent(content: string, maxLength = MAX_EMBED_LENGTH) {
  if (!content.trim()) {
    return ['']
  }

  const chunks: string[] = []
  let current = ''

  const pushChunk = (value: string) => {
    const trimmed = value.trim()

    if (trimmed) {
      chunks.push(trimmed)
    }
  }

  for (const line of content.split('\n')) {
    const next = current ? `${current}\n${line}` : line

    if (next.length <= maxLength) {
      current = next
      continue
    }

    if (current) {
      pushChunk(current)
    }

    current = ''

    if (line.length <= maxLength) {
      current = line
      continue
    }

    for (let index = 0; index < line.length; index += maxLength) {
      pushChunk(line.slice(index, index + maxLength))
    }
  }

  if (current) {
    pushChunk(current)
  }

  return chunks.length ? chunks : ['']
}

export function textPages(text: string) {
  return chunkTextContent(formatTextLyrics(text))
}

export function syncedPages(lyrics: LyricsLine[]) {
  const pages: string[] = []
  let page: string[] = []

  for (const line of formatSyncedLyrics(lyrics)) {
    if (
      page.length &&
      (page.length === MAX_SYNC_LINES_PER_PAGE ||
        [...page, line].join('\n').length > MAX_EMBED_LENGTH)
    ) {
      pages.push(page.join('\n'))
      page = []
    }

    page.push(line)
  }
  pages.push(page.join('\n'))

  return pages
}
