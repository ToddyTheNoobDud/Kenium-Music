import { AttachmentBuilder, ComponentType, MessageFlags } from 'seyfert'
import { cleanMarkdown } from '../shared/format.ts'
import type { Translations } from '../shared/i18n.ts'
import { getPlaylistTracks } from '../storage/db.ts'
import { playlistTracksToKeniumText } from './format.ts'
import { stats, text } from './page.ts'
import type { Playlist } from './types.ts'

export const privateFlags = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral

export function missingPlaylist(t: Translations, name: string) {
  return {
    flags: privateFlags,
    components: [
      text(t.playlist.notFoundDesc.replace('{name}', cleanMarkdown(name)))
    ]
  }
}

export function playlistExport(t: Translations, playlist: Playlist) {
  const tracks = getPlaylistTracks(playlist.id)
  const randomId = Math.random().toString(36).substring(2, 10).toUpperCase()
  const content = playlistTracksToKeniumText(playlist.name, tracks, randomId)
  const filename = `${playlist.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}.txt`
  const file = new AttachmentBuilder()
    .setFile('buffer', Buffer.from(content))
    .setName(filename)

  return {
    flags: privateFlags,
    files: [file],
    components: [
      {
        type: ComponentType.File as const,
        file: { url: `attachment://${filename}` }
      },
      text(
        `-# ${cleanMarkdown(playlist.name)} · ${stats(t, tracks.length, playlist.totalDuration)}`
      )
    ]
  }
}
