import type { Track } from 'aqualink'
import type { AutocompleteInteraction } from 'seyfert'
import { type LRU, lru } from 'tiny-lru'
import { isInteractionExpired } from '../shared/interactions.ts'
import { truncate } from '../shared/format.ts'

const MAX_RESULTS = 4
const DEBOUNCE_MS = 200
const MAX_PENDING = 500

type Choice = { name: string; value: string }
const searches = lru<Choice[]>(96, 25_000)
const recent = lru<LRU<Choice>>(150)
const pending = new Map<string, () => void>()

export function addRecentTrack(userId: string, track: Track) {
  if (!track.uri || !track.title) {
    return
  }

  let tracks = recent.get(userId)

  if (!tracks) {
    tracks = lru<Choice>(8)
    recent.set(userId, tracks)
  }

  tracks.set(track.uri, {
    name: truncate(track.title, 70),
    value: track.uri.slice(0, 98)
  })
}

function recentChoices(userId: string) {
  const tracks = recent.get(userId)?.values() ?? []

  return tracks
    .filter((track) => track !== undefined)
    .slice(-MAX_RESULTS)
    .reverse()
    .map(({ name, value }, index) => ({
      name: `🕘 Recent ${index + 1}: ${name}`,
      value
    }))
}

async function suggestions(interaction: AutocompleteInteraction) {
  const query = String(interaction.getInput() ?? '').trim()

  if (query.length < 2) {
    return recentChoices(interaction.user.id)
  }

  if (/^https?:\/\//i.test(query)) {
    return []
  }

  const key = query.toLowerCase()
  const cached = searches.get(key)

  if (cached) {
    return cached
  }

  const { tracks } = await interaction.client.aqua.resolve({
    query,
    requester: interaction.user
  })
  const choices: Choice[] = []
  for (const track of tracks) {
    if (!track.uri) {
      continue
    }

    const title = truncate(track.title || 'Unknown', 70)
    const author = track.author ? ` - ${truncate(track.author, 18)}` : ''
    choices.push({
      name: truncate(title + author, 98),
      value: track.uri.slice(0, 98)
    })

    if (choices.length === MAX_RESULTS) {
      break
    }
  }

  if (choices.length) {
    searches.set(key, choices)
  }

  return choices
}

// Superseded requests still need an empty Discord response.
function waitForInput(userId: string) {
  pending.get(userId)?.()

  if (pending.size >= MAX_PENDING) {
    const oldest = pending.values().next().value
    oldest?.()
  }

  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(userId)
      resolve(true)
    }, DEBOUNCE_MS)
    timer.unref()
    pending.set(userId, () => {
      clearTimeout(timer)
      pending.delete(userId)
      resolve(false)
    })
  })
}

export function cancelAutocomplete() {
  for (const cancel of pending.values()) {
    cancel()
  }
}

export async function handleAutocomplete(interaction: AutocompleteInteraction) {
  const latest = await waitForInput(interaction.user.id)
  const choices = latest ? await suggestions(interaction).catch(() => []) : []
  try {
    await interaction.respond(choices)
  } catch (error) {
    if (!isInteractionExpired(error)) {
      throw error
    }
  }
}
