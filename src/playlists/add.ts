import type { Track as ResolvedTrack } from 'aqualink'
import type { CommandContext } from 'seyfert'
import { LIMITS } from '../shared/constants.ts'
import {
  getDatabase,
  getPlaylistAggregate,
  getPlaylistsCollection,
  getTracksCollection
} from '../storage/db.ts'
import { generateId } from '../storage/simpleDB.ts'
import {
  exceedsPlaylistTrackBudget,
  PLAYLIST_TRACK_MAX_BYTES
} from './mutations.ts'
import { playlistNamesByUser } from './nameCache.ts'
import { determineSource, extractYouTubeId } from './trackSource.ts'
import type { Track } from './types.ts'

const TRACK_SEPARATOR_RE = /[,;\n]+/
const YOUTUBE_PLAYLIST_RE =
  /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/|music\.youtube\.com\/).*?[?&]list=([A-Za-z0-9_-]+)/i
const SPOTIFY_TRACK_RE = /open\.spotify\.com\/track\/([A-Za-z0-9]+)/i
const MAX_CONCURRENT_SEARCHES = 3

function canonicalizeUri(uri: string): string {
  const videoId = extractYouTubeId(uri)

  if (videoId) {
    return `youtube:${videoId}`
  }

  const spotifyTrack = uri.match(SPOTIFY_TRACK_RE)

  if (spotifyTrack) {
    return `spotify:${spotifyTrack[1]}`
  }

  try {
    const url = new URL(uri)
    url.search = ''

    return url.toString()
  } catch {
    return uri
  }
}

function playlistTrack(
  track: ResolvedTrack,
  playlistId: string,
  userId: string,
  addedAt: number
) {
  const { info } = track
  const { uri } = info

  if (!uri) {
    return null
  }

  const newTrack: Track = {
    _id: generateId(),
    playlistId,
    title: info.title || 'Unknown',
    uri,
    author: info.author || 'Unknown',
    duration: info.length || 0,
    addedAt: new Date(addedAt).toISOString(),
    addedBy: userId,
    source: determineSource(uri),
    identifier: info.identifier || uri,
    isStream: info.isStream || false,
    isSeekable: info.isSeekable ?? true,
    position: info.position || 0,
    artworkUrl: info.artworkUrl || null,
    isrc: info.isrc || null
  }

  return newTrack
}

async function resolveQueries(
  tokens: string[],
  resolveOne: (query: string) => Promise<void>,
  atCapacity: () => boolean
) {
  const [first] = tokens

  // A single YouTube playlist must report load errors to the command.
  if (tokens.length === 1 && first && YOUTUBE_PLAYLIST_RE.test(first)) {
    return resolveOne(first)
  }

  const queries = new Set(tokens)
  const remaining = queries.values()
  const workers = Math.min(MAX_CONCURRENT_SEARCHES, LIMITS.MAX_TRACKS, queries.size)

  async function resolveNext() {
    for (const query of remaining) {
      if (atCapacity()) {
        return
      }

      try {
        await resolveOne(query)
      } catch (error) {
        console.error('Playlist track resolution failed:', error)
      }
    }
  }

  await Promise.all(Array.from({ length: workers }, resolveNext))
}

export async function resolvePlaylistTracks(
  ctx: CommandContext,
  playlistId: string,
  rawQuery: string
) {
  const seen = new Set<string>()
  const tokens = rawQuery
    .split(TRACK_SEPARATOR_RE)
    .map((track) => track.trim())
    .filter(Boolean)

  const toAdd: Track[] = []
  let skippedOversizedTrack = false
  const baseTime = Date.now()
  const atCapacity = () => toAdd.length >= LIMITS.MAX_TRACKS

  async function resolveOne(query: string) {
    const response = await ctx.client.aqua.resolve({
      query,
      requester: ctx.author
    })
    const playlist = response.loadType === 'playlist' || response.playlistInfo
    const tracks = playlist ? response.tracks : response.tracks.slice(0, 1)

    for (const track of tracks) {
      if (atCapacity()) {
        break
      }

      if (!track) {
        continue
      }

      const candidate = playlistTrack(
        track,
        playlistId,
        ctx.author.id,
        baseTime + toAdd.length
      )

      if (!candidate) {
        continue
      }

      if (exceedsPlaylistTrackBudget(candidate)) {
        skippedOversizedTrack = true
        continue
      }

      const key = canonicalizeUri(candidate.uri)

      if (!seen.has(key)) {
        seen.add(key)
        toAdd.push(candidate)
      }
    }
  }

  await resolveQueries(tokens, resolveOne, atCapacity)

  if (!toAdd.length && skippedOversizedTrack) {
    throw new Error(`Track metadata exceeds ${PLAYLIST_TRACK_MAX_BYTES} bytes.`)
  }

  return toAdd
}

// Re-read after resolution: the playlist may have changed while the node was busy.
export function appendPlaylistTracks(
  userId: string,
  playlistName: string,
  toAdd: Track[],
  timestamp: string
) {
  const currentPlaylist = getPlaylistsCollection().findOne(
    { userId, name: playlistName },
    { fields: ['_id'] }
  )

  if (!currentPlaylist) {
    return { status: 'not-found' } as const
  }

  const existingRows = getTracksCollection().find(
    { playlistId: currentPlaylist._id },
    { fields: ['uri'] }
  )
  const committedCanonical = new Set(
    existingRows.map((track) => canonicalizeUri(track.uri))
  )
  const slots = Math.max(0, LIMITS.MAX_TRACKS - existingRows.length)
  const committedTracks: Track[] = []

  for (const track of toAdd) {
    if (committedTracks.length >= slots) {
      break
    }

    const key = canonicalizeUri(track.uri)

    if (committedCanonical.has(key)) {
      continue
    }

    committedCanonical.add(key)
    committedTracks.push({ ...track, playlistId: currentPlaylist._id })
  }

  const primary = committedTracks[0]

  if (!primary) {
    return { status: 'nothing-added' } as const
  }

  let aggregate = { trackCount: 0, totalDuration: 0 }
  getDatabase().transaction(() => {
    getTracksCollection().insert(committedTracks)
    aggregate = getPlaylistAggregate(currentPlaylist._id)
    getPlaylistsCollection().update(
      { _id: currentPlaylist._id },
      { lastModified: timestamp, ...aggregate }
    )
  })
  playlistNamesByUser.invalidate(userId)

  return {
    status: 'added',
    primary,
    count: committedTracks.length,
    aggregate
  } as const
}
