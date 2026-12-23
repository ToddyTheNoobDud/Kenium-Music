import { artwork } from '../playback/preview.ts'
import { extractYouTubeId } from './trackSource.ts'
import type { Track } from './types.ts'

export function playlistCover(tracks: Pick<Track, 'uri' | 'artworkUrl'>[]) {
  for (const track of tracks) {
    const url = artwork(track)

    if (url) {
      return url
    }

    const video = extractYouTubeId(track.uri)

    if (video) {
      return `https://i.ytimg.com/vi/${video}/hqdefault.jpg`
    }
  }
}
