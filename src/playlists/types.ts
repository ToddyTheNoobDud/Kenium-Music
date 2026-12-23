export interface Playlist {
  id: string
  userId: string
  name: string
  description?: string | null
  createdAt: number
  modifiedAt: number
  playCount: number
  totalDuration: number
  trackCount: number
}

export interface Track {
  id: string
  playlistId: string
  title: string
  uri: string
  author: string
  duration: number
  addedAt: number
  source: string
  identifier: string
  isStream?: boolean
  artworkUrl?: string | null
  isrc?: string | null
}
