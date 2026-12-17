import {
  BRACKET_JUNK,
  norm,
  normalizeArtist,
  normalizeComparable,
  normalizeTitle,
  similarity,
  stripArtistJunk,
  stripFeaturing,
  stripTrailingParensJunk
} from './matching.ts'

export interface LyricsSearchHints {
  title?: string | undefined
  artist?: string | undefined
  albumArt?: string | undefined
  durationMs?: number | undefined
  isrc?: string | undefined
  uri?: string | undefined
}

export interface LyricsFindOptions {
  requireSynced?: boolean | undefined
}

export interface LyricsLine {
  range: { start: number }
  line: string
}

export interface LyricsTrack {
  id?: number | undefined
  title: string
  author: string
  albumArt?: string | undefined
  durationMs?: number | undefined
  isrc?: string | undefined
}

export interface LyricsResult {
  text: string | null
  lines: LyricsLine[] | null
  track: LyricsTrack
  source: string
}

export interface SearchTarget {
  rawQuery: string
  title: string
  artist?: string | undefined
  albumArt?: string | undefined
  durationMs?: number | undefined
  isrc?: string | undefined
  normalizedTitle: string
  normalizedArtist?: string | undefined
}

const isGenericUploader = (value: string) => {
  const normalized = normalizeComparable(value)

  return (
    normalized === 'nocopyrightsounds' ||
    normalized === 'ncs' ||
    normalized === 'nocopyrightsounds ncs'
  )
}

export const parseQuery = (
  query: string
): { title: string; artist?: string } => {
  let cleaned = stripTrailingParensJunk(norm(query.replace(BRACKET_JUNK, ' ')))

  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim()
  }

  const splitBy = (separator: string) => {
    const index = cleaned.indexOf(separator)
    if (index <= 0 || index >= cleaned.length - separator.length) {
      return null
    }

    const artist = cleaned.slice(0, index).trim()
    const title = cleaned.slice(index + separator.length).trim()

    return artist && title ? { artist, title } : null
  }

  let parts = splitBy(' - ') || splitBy(' ~ ') || splitBy(' by ')

  if (!parts) {
    const lower = cleaned.toLowerCase()
    const byIndex = lower.lastIndexOf(' by ')
    if (byIndex > 0 && byIndex < cleaned.length - 4) {
      parts = {
        title: cleaned.slice(0, byIndex).trim(),
        artist: cleaned.slice(byIndex + 4).trim()
      }
    }
  }

  const artist = parts?.artist
    ? stripArtistJunk(stripFeaturing(norm(parts.artist)))
    : undefined
  const title = stripFeaturing(norm(parts?.title ?? cleaned))

  return artist ? { artist, title } : { title }
}

const shouldUseHints = (query: string, hints?: LyricsSearchHints) => {
  if (!hints?.title) {
    return false
  }

  if (!query) {
    return true
  }

  const hintedTitle = normalizeTitle(hints.title)
  const hintedArtist = hints.artist ? normalizeArtist(hints.artist) : ''
  const hintSignature = [hintedArtist, hintedTitle].filter(Boolean).join(' ')
  const queryValue = normalizeComparable(query)

  return (
    similarity(queryValue, hintSignature) >= 0.72 ||
    similarity(queryValue, hintedTitle) >= 0.88
  )
}

export const buildSearchTarget = (
  query: string,
  hints?: LyricsSearchHints,
  provider: 'lrclib' | 'musixmatch' = 'lrclib'
): SearchTarget | null => {
  const cleanedQuery = norm(query)
  const trustedHints = shouldUseHints(cleanedQuery, hints)
  const hintTitle = hints?.title ? norm(hints.title) : ''
  const hintArtist = hints?.artist ? norm(hints.artist) : ''
  let parsed = cleanedQuery ? parseQuery(cleanedQuery) : { title: hintTitle }

  if (hintTitle && hintArtist && parsed.artist) {
    const reversedTitleScore = similarity(parsed.artist, hintTitle)
    const reversedArtistScore = similarity(parsed.title, hintArtist)
    if (reversedTitleScore >= 0.86 && reversedArtistScore >= 0.72) {
      parsed = { title: parsed.artist, artist: parsed.title }
    }
  }

  const title = parsed.title || hintTitle
  if (!title) {
    return null
  }

  let artist = parsed.artist
  if (
    !artist &&
    hintArtist &&
    (provider === 'musixmatch' || !isGenericUploader(hintArtist)) &&
    (!cleanedQuery || trustedHints || similarity(title, hintTitle) >= 0.86)
  ) {
    artist = hintArtist
  }

  return {
    rawQuery: cleanedQuery || [hintArtist, hintTitle].filter(Boolean).join(' '),
    title,
    artist,
    albumArt: trustedHints || !cleanedQuery ? hints?.albumArt : undefined,
    isrc: trustedHints || !cleanedQuery ? hints?.isrc : undefined,
    durationMs: trustedHints || !cleanedQuery ? hints?.durationMs : undefined,
    normalizedTitle: normalizeTitle(title),
    normalizedArtist: artist ? normalizeArtist(artist) : undefined
  }
}
