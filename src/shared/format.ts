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
