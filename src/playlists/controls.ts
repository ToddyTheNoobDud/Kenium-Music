import { ComponentType, type UsingClient } from 'seyfert'
import { showQueue } from '../commands/queue/queue.ts'
import type { Translations } from '../shared/i18n.ts'
import {
  type ControlInteraction,
  getMemberVoiceState,
  isInteractionExpired,
  replyToControl,
  safeDefer
} from '../shared/interactions.ts'
import { findPlaylist } from '../storage/db.ts'
import type {
  PlaylistControl,
  PlaylistPlaybackControl
} from './interactions.ts'
import { type PlaylistQuery, playlistView } from './page.ts'
import { startPlaylistPlayback } from './playback.ts'

function existingBanner(interaction: ControlInteraction) {
  const container = interaction.message?.components?.[0]?.toJSON()

  if (container?.type !== ComponentType.Container) {
    return
  }

  const gallery = container.components[0]

  if (gallery?.type !== ComponentType.MediaGallery) {
    return
  }

  const url = gallery.items[0]?.media.url

  return url && URL.parse(url)?.pathname.endsWith('/playlist.png')
    ? url
    : undefined
}

async function displayPage(
  interaction: ControlInteraction,
  t: Translations,
  query: PlaylistQuery,
  page = 1
) {
  const banner = query.id ? existingBanner(interaction) : undefined
  const body = await playlistView(query, t, page, banner)

  if (!body) {
    return `❌ ${t.playlist.notFound}`
  }

  await interaction.editOrReply({
    content: null,
    embeds: [],
    ...(body.files.length || banner ? {} : { attachments: [] }),
    ...body
  })
}

async function playPlaylist(
  interaction: ControlInteraction,
  client: UsingClient,
  t: Translations,
  control: PlaylistPlaybackControl
) {
  const { userId, playlistName } = control
  const playlist = findPlaylist(userId, playlistName)

  if (!playlist) {
    return `❌ ${t.playlist.notFound}`
  }

  if (!playlist.trackCount) {
    return `❌ ${t.playlist.view.empty}`
  }

  const voice = await getMemberVoiceState(interaction)

  if (!voice?.channelId) {
    return `❌ ${t.playlist.play.noVoiceChannelDesc}`
  }

  if (!interaction.guildId) {
    return `❌ ${t.errors.serverOnly}`
  }

  const shuffle = control.action === 'shuffle'
  const result = await startPlaylistPlayback(client, {
    guildId: interaction.guildId,
    voiceChannel: voice.channelId,
    textChannel: interaction.channel.id,
    playlistId: playlist.id,
    requester: interaction.user,
    shuffle
  })

  switch (result.status) {
    case 'wrong-channel':
      return `❌ ${t.errors.sameVoice}`
    case 'join-failed':
      return `❌ ${t.search.failedToJoinVoice}`
    case 'full':
      return t.errors.limit
    case 'cancelled':
      return t.errors.cancelled
    case 'failed':
      return t.playlist.play.loadFailedDesc
  }

  const icon = shuffle ? '🔀' : '▶️'
  const more = result.pending > 0 ? ` ${t.playlist.more}` : ''

  return `${icon} ${t.playlist.play.playlist}: "${playlistName}" (${t.playlist.add.added}: ${result.accepted}).${more}`
}

async function runPlaylistControl(
  interaction: ControlInteraction,
  client: UsingClient,
  control: PlaylistControl,
  t: Translations
) {
  const { userId } = control

  if (control.kind === 'playlist-select') {
    const id = interaction.isStringSelectMenu()
      ? interaction.values[0]
      : undefined

    if (!id) {
      return `❌ ${t.playlist.view.choosePlaylist}`
    }

    return displayPage(interaction, t, { id, userId })
  }

  switch (control.action) {
    case 'queue': {
      const player =
        interaction.guildId && client.aqua.players.get(interaction.guildId)

      if (!player || player.destroyed) {
        return t.queue.noActivePlayerFound
      }

      const voice = await getMemberVoiceState(interaction)

      if (!voice?.channelId || voice.channelId !== player.voiceChannel) {
        return t.errors.sameVoice
      }

      return showQueue(interaction, player, t)
    }
    case 'browse':
      return displayPage(
        interaction,
        t,
        { id: control.playlistId, userId, avatarUrl: client.me?.avatarURL() },
        control.page
      )
    case 'view':
      return displayPage(interaction, t, { id: control.playlistId, userId })
    case 'play':
    case 'shuffle':
      return playPlaylist(interaction, client, t, control)
    case 'previous':
    case 'next': {
      const page = control.page || 1
      const target =
        control.action === 'previous' ? Math.max(1, page - 1) : page + 1

      return displayPage(
        interaction,
        t,
        { userId, name: control.playlistName },
        target
      )
    }
  }
}

export async function handlePlaylistInteraction(
  interaction: ControlInteraction,
  client: UsingClient,
  control: PlaylistControl,
  t: Translations
) {
  if (control.userId !== interaction.user.id) {
    if (!(await safeDefer(interaction, 64))) {
      return
    }

    return replyToControl(interaction, `❌ ${t.errors.owner}`)
  }

  const update =
    control.kind === 'playlist-select' ||
    control.action === 'browse' ||
    control.action === 'previous' ||
    control.action === 'next'

  if (update) {
    try {
      await interaction.deferUpdate()
    } catch (error) {
      if (isInteractionExpired(error)) {
        return
      }

      throw error
    }
  } else if (!(await safeDefer(interaction, 64))) {
    return
  }

  try {
    const message = await runPlaylistControl(interaction, client, control, t)

    if (message) {
      await replyToControl(
        interaction,
        message,
        update ? 'privateFollowup' : 'followup'
      )
    }
  } catch (error) {
    if (isInteractionExpired(error)) {
      return
    }

    console.error('Playlist button error:', error)
    await replyToControl(
      interaction,
      `❌ ${t.errors.general}`,
      update ? 'privateFollowup' : 'edit'
    )
  }
}
