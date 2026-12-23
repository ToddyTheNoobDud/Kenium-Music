import { ICONS } from '../shared/constants.ts'

const YOUTUBE_ID =
  /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/

export function extractYouTubeId(url: string | undefined) {
  return url ? (YOUTUBE_ID.exec(url)?.[1] ?? null) : null
}

export function determineSource(uri: string | undefined) {
  if (!uri) {
    return '\u2753 Unknown'
  }

  const source = uri.toLowerCase()

  if (source.includes('youtu')) {
    return `${ICONS.youtube} YouTube`
  }

  if (source.includes('spotify')) {
    return `${ICONS.spotify} Spotify`
  }

  if (source.includes('soundcloud')) {
    return `${ICONS.soundcloud} SoundCloud`
  }

  return `${ICONS.music} Music`
}
