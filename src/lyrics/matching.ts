export const BRACKET_JUNK =
  /\s*\[([^\]]*(?:official|lyrics?|video|audio|mv|visualizer|color\s*coded|hd|4k|karaoke)[^\]]*)\]/gi

export const norm = (value: string) => value.replace(/\s+/g, ' ').trim()

const stripDiacritics = (value: string) =>
  value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')

export const safeText = (value: unknown) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''

export const safeNumber = (value: unknown) => {
  const number =
    typeof value === 'string' && value.trim() ? Number(value) : value

  return typeof number === 'number' && Number.isFinite(number)
    ? number
    : undefined
}

export const uniqueBy = <T>(items: T[], mapper: (item: T) => string) => {
  const seen = new Set<string>()
  const output: T[] = []

  for (const item of items) {
    const key = mapper(item)

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    output.push(item)
  }

  return output
}

export const normalizeComparable = (value: string) =>
  stripDiacritics(value.replace(/\s+/g, ' ').trim())
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[\u2018\u2019']/g, '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\b(?:feat|ft|featuring)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const tokensOf = (normalized: string) =>
  normalized.split(' ').filter((token) => token.length > 1)

export const tokenOverlap = (
  leftTokens: Set<string>,
  rightTokens: Set<string>
) => {
  if (!leftTokens.size || !rightTokens.size) {
    return 0
  }

  let common = 0

  for (const token of leftTokens) {
    if (rightTokens.has(token)) {
      common++
    }
  }

  return (2 * common) / (leftTokens.size + rightTokens.size)
}

const bigramDice = (a: string, b: string) => {
  if (a.length < 2 || b.length < 2) {
    return 0
  }

  // Encode each bigram as one integer key instead of allocating a sliced
  // string per position. charCodeAt uses the same UTF-16 code units as slice,
  // so the multiset of bigrams (and the result) is unchanged.
  const counts = new Map<number, number>()

  let previous = a.charCodeAt(0)
  for (let index = 1; index < a.length; index++) {
    const code = a.charCodeAt(index)
    const gram = previous * 65536 + code
    previous = code
    const count = counts.get(gram)
    counts.set(gram, count === undefined ? 1 : count + 1)
  }

  let intersection = 0

  previous = b.charCodeAt(0)
  for (let index = 1; index < b.length; index++) {
    const code = b.charCodeAt(index)
    const gram = previous * 65536 + code
    previous = code
    const count = counts.get(gram)

    if (count) {
      intersection++
      counts.set(gram, count - 1)
    }
  }

  return (2 * intersection) / (a.length + b.length - 2)
}

export const similarity = (left: string, right: string) => {
  const a = normalizeComparable(left)
  const b = normalizeComparable(right)

  if (!a || !b) {
    return 0
  }

  if (a === b) {
    return 1
  }

  if (a.includes(b) || b.includes(a)) {
    return 0.92
  }

  const leftTokens = tokensOf(a)
  const rightTokens = tokensOf(b)

  return Math.max(
    tokenOverlap(new Set(leftTokens), new Set(rightTokens)),
    bigramDice(a, b)
  )
}

export const durationScore = (
  targetDurationMs: number | undefined,
  candidateDurationMs: number | undefined
) => {
  if (!targetDurationMs || !candidateDurationMs) {
    return 0
  }

  const diff = Math.abs(targetDurationMs - candidateDurationMs)

  if (diff <= 1500) {
    return 1
  }

  if (diff <= 5000) {
    return 0.8
  }

  if (diff <= 12_000) {
    return 0.45
  }

  if (diff <= 25_000) {
    return 0.2
  }

  return 0
}

export const stripFeaturing = (value: string) => {
  const index = value.search(/ (?:feat\.|ft\.|featuring |feat |ft )/i)

  return (index < 0 ? value : value.slice(0, index)).trim()
}

export const stripArtistJunk = (value: string) =>
  value.replace(/\s*-\s*(?:topic|vevo)$/i, '').trim()

export const stripTrailingParensJunk = (value: string): string => {
  let output = value

  while (output.endsWith(')')) {
    const openIndex = output.lastIndexOf('(')

    if (openIndex === -1) {
      break
    }

    const inside = output.slice(openIndex + 1, -1).toLowerCase()

    if (
      !/(official|lyrics?|video|audio|mv|visualizer|karaoke|hd|4k)/.test(inside)
    ) {
      break
    }

    output = output.slice(0, openIndex).trim()
  }

  return output
}

export const stripCollaboratorSuffix = (value: string) =>
  value
    .replace(/\s+(?:feat\.?|ft\.?|featuring|part\.?|pt\.?|com)\s+.+$/iu, '')
    .trim()

function withoutGuests(value: string) {
  const title = norm(value.replace(BRACKET_JUNK, ' '))

  return stripFeaturing(stripTrailingParensJunk(title))
}

export const normalizeTitle = (value: string) =>
  normalizeComparable(withoutGuests(value))
export const normalizeArtist = (value: string) =>
  normalizeComparable(stripArtistJunk(withoutGuests(value)))
