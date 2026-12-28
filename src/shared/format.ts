export function cleanMarkdown(value: string, max = 60) {
  const line = value.replace(/\s+/g, ' ').trim()

  return (line.length > max ? `${line.slice(0, max - 1)}…` : line).replace(
    /[\\`*_~|[\]<>]/g,
    '\\$&'
  )
}

export function trackLabel(value: string, uri?: string | null) {
  const title = cleanMarkdown(value)
  const url = uri && URL.parse(uri)

  if (
    !url ||
    !['https:', 'http:'].includes(url.protocol) ||
    url.href.length > 240
  ) {
    return title
  }

  const href = url.href.replaceAll(')', '%29').replaceAll('(', '%28')

  return `[${title}](${href})`
}

export function formatDuration(ms: number | undefined) {
  if (!ms) {
    return '00:00'
  }

  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}

export function truncate(text: string | undefined, max: number): string {
  if (!text) {
    return ''
  }

  if (text.length <= max) {
    return text
  }

  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}\u2026`
}
