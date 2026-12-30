type SeekSuggestion = {
  value: string
  label: 'forward' | 'back' | 'absolute' | 'percent'
  target: number
}

function durationMs(time: string, length: number): number | null {
  const percent = /^(\d+)%$/.exec(time)

  if (percent) {
    return Math.floor((length * Number(percent[1])) / 100)
  }

  const seconds = /^(\d+)(?:\.(\d{1,3}))?$/.exec(time)

  if (seconds) {
    return Number(seconds[1]) * 1000 + Number(seconds[2]?.padEnd(3, '0') ?? 0)
  }

  if (/^\d+:(?:[0-5]\d:)?[0-5]\d$/.test(time)) {
    return (
      time.split(':').reduce((total, part) => total * 60 + Number(part), 0) *
      1000
    )
  }

  const units =
    /^(?:(\d+)\s*h\s*)?(?:(\d+)\s*m(?:in)?\s*)?(?:(\d+)\s*s)?$/i.exec(time)

  if (!units || !time) {
    return null
  }

  const [, hours = '0', minutes = '0', secs = '0'] = units

  return (Number(hours) * 3600 + Number(minutes) * 60 + Number(secs)) * 1000
}

export function parseSeekTime(
  input: string,
  position: number,
  length: number
): number | null {
  if (!Number.isFinite(length) || length <= 0) {
    return null
  }

  const value = input.trim()
  const sign = value[0]
  const relative = sign === '+' || sign === '-'
  const duration = durationMs(relative ? value.slice(1).trim() : value, length)

  if (duration === null) {
    return null
  }

  const target = relative
    ? position + (sign === '-' ? -duration : duration)
    : duration

  return target >= 0 && target < length ? target : null
}

export function seekSuggestions(
  input: string,
  position: number,
  length: number
): SeekSuggestion[] {
  const suggestions: SeekSuggestion[] = []
  const value = input.trim()

  function add(value: string, label: SeekSuggestion['label']) {
    const target = parseSeekTime(value, position, length)

    if (target === null || suggestions.some((item) => item.target === target)) {
      return
    }

    suggestions.push({ value, label, target })
  }

  if (!value) {
    return []
  }

  if (value === '+' || value === '-') {
    for (const seconds of [5, 10, 15, 30, 60]) {
      add(value + seconds, value === '+' ? 'forward' : 'back')
    }
  } else if (/^\d+:(?:[0-5]\d:)?[0-5]?$/.test(value)) {
    const suffixes = value.endsWith(':')
      ? ['00', '10', '20', '30', '40', '50']
      : '0123456789'

    for (const suffix of suffixes) {
      add(value + suffix, 'absolute')
    }
  } else if (/^\d+$/.test(value)) {
    add(`${value}s`, 'absolute')
    add(`${value}m`, 'absolute')
    add(`+${value}s`, 'forward')
    add(`+${value}m`, 'forward')
    add(`${value}%`, 'percent')
  } else if (value.startsWith('+') || value.startsWith('-')) {
    const label = value.startsWith('+') ? 'forward' : 'back'
    add(value, label)

    if (/^[+-]\d+$/.test(value)) {
      add(`${value}m`, label)
    }
  } else {
    add(value, value.endsWith('%') ? 'percent' : 'absolute')
  }

  return suggestions
}
