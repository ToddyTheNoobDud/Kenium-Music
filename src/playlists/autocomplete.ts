import type { AutocompleteInteraction } from 'seyfert'
import { getContextLanguage } from '../shared/i18n.ts'
import { getPlaylistsCollection, getPlaylistTracks } from '../storage/db.ts'
import { playlistNamesByUser } from './nameCache.ts'

const MAX_CHOICES = 25

function playlistNames(userId: string) {
  const cached = playlistNamesByUser.get(userId)

  if (cached) {
    return cached
  }

  const names = getPlaylistsCollection()
    .find(
      { userId },
      { sort: { lastModified: -1 }, limit: MAX_CHOICES, fields: ['name'] }
    )
    .map((playlist) => playlist.name)
  playlistNamesByUser.set(userId, names)

  return names
}

export async function suggestPlaylists(interaction: AutocompleteInteraction) {
  const names = playlistNames(interaction.user.id)

  if (!names.length) {
    const t = interaction.client.t(getContextLanguage(interaction)).get()

    return interaction.respond([
      { name: t.playlist.view.noPlaylists, value: 'No Playlists' }
    ])
  }

  return interaction.respond(
    names.map((name) => ({ name: name.slice(0, 100), value: name }))
  )
}

export async function suggestTracks(interaction: AutocompleteInteraction) {
  const t = interaction.client.t(getContextLanguage(interaction)).get()

  try {
    const query = String(interaction.getInput() ?? '').trim()

    if (!query) {
      return interaction.respond([{ name: t.options.query, value: 'empty' }])
    }

    const { tracks } = await interaction.client.aqua.resolve({
      query,
      requester: interaction.user
    })

    if (!tracks.length) {
      return interaction.respond([
        { name: t.player.noTrackFound, value: 'no_tracks' }
      ])
    }

    const choices = tracks.slice(0, MAX_CHOICES).map((track) => ({
      name: String(track.title || track.uri || t.common.unknown).slice(0, 100),
      value: String(track.uri || '')
    }))

    return interaction.respond(choices)
  } catch {
    return interaction.respond([
      { name: t.search.searchError, value: 'search_error' }
    ])
  }
}

export async function suggestTrackPositions(interaction: AutocompleteInteraction) {
  const t = interaction.client.t(getContextLanguage(interaction)).get()
  const name = interaction.options.getString('playlist')

  if (!name) {
    return interaction.respond([{ name: t.options.playlist, value: 0 }])
  }

  const playlist = getPlaylistsCollection().findOne({
    userId: interaction.user.id,
    name
  })

  if (!playlist) {
    return interaction.respond([{ name: t.playlist.notFound, value: 0 }])
  }

  const tracks = getPlaylistTracks(playlist._id, {
    limit: MAX_CHOICES,
    fields: ['title']
  })

  if (!tracks.length) {
    return interaction.respond([{ name: t.playlist.view.empty, value: 0 }])
  }

  const choices = tracks.map((track, index) => ({
    name: `${index + 1}. ${String(track.title || t.common.unknown).slice(0, 80)}`,
    value: index + 1
  }))

  return interaction.respond(choices)
}
