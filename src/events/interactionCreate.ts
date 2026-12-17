import type { Player } from 'aqualink'
import {
  type ButtonInteraction,
  createEvent,
  type StringSelectMenuInteraction,
  type UsingClient
} from 'seyfert'
import {
  getQueueLength,
  updateNowPlayingEmbed
} from '../playback/nowPlaying.ts'
import {
  ensureMemberCanControlPlayer,
  getQueueLoadState,
  playPreviousTrack
} from '../playback/playback.ts'
import { getOrCreatePlayer } from '../playback/player.ts'
import {
  classifyInteractionId,
  type PlaylistInteraction
} from '../playlists/interactions.ts'
import { buildPlaylistPage } from '../playlists/page.ts'
import {
  decidePlaylistPlayer,
  registerPendingPlaylistLoads,
  topUpPlaylistBuffer
} from '../playlists/playback.ts'
import {
  getMemberVoiceState,
  isInteractionExpired,
  safeDefer
} from '../shared/interactions.ts'
import { shuffleArray } from '../shared/utils.ts'
import {
  getPlaylistsCollection,
  getPlaylistTracks,
  getTracksCollection
} from '../storage/db.ts'

type MusicComponentInteraction = ButtonInteraction | StringSelectMenuInteraction

const VOLUME_STEP = 10
const MAX_VOLUME = 100
const MIN_VOLUME = 0

const PLAYLIST_VIEW_FLAGS = 64 | 32768

type ActionResult = {
  message: string
  shouldUpdate: boolean
}

async function safeReply(
  interaction: MusicComponentInteraction,
  content: string,
  method: 'editOrReply' | 'followup' = 'editOrReply'
) {
  try {
    await interaction[method]({ content })
  } catch (error) {
    if (!isInteractionExpired(error)) {
      throw error
    }
  }
}

const adjustVolume = async (
  player: Player,
  delta: number
): Promise<ActionResult> => {
  const volume = Math.min(
    MAX_VOLUME,
    Math.max(MIN_VOLUME, player.volume + delta)
  )
  await player.setVolume(volume)

  return {
    message: `${delta > 0 ? '🔊' : '🔉'} Volume set to ${volume}%`,
    shouldUpdate: true
  }
}

const actionHandlers: Record<
  string,
  (player: Player) => ActionResult | Promise<ActionResult>
> = {
  volume_down: (player: Player) => adjustVolume(player, -VOLUME_STEP),
  volume_up: (player: Player) => adjustVolume(player, VOLUME_STEP),

  previous: async (player: Player) => {
    const playedPrevious = await playPreviousTrack(player)

    return playedPrevious
      ? { message: '⏮️ Playing the previous track.', shouldUpdate: false }
      : {
          message: '❌ No previous track available',
          shouldUpdate: false
        }
  },

  resume: async (player: Player) => {
    await player.pause(false)

    return { message: '▶️ Resumed playback.', shouldUpdate: true }
  },

  pause: async (player: Player) => {
    await player.pause(true)

    return { message: '⏸️ Paused playback.', shouldUpdate: true }
  },

  skip: async (player: Player) => {
    if (!getQueueLength(player.queue)) {
      return {
        message: '❌ No tracks in queue to skip to.',
        shouldUpdate: false
      }
    }

    await player.skip()

    return { message: '⏭️ Skipped to the next track.', shouldUpdate: false }
  }
}

const displayPlaylistPage = async (
  interaction: MusicComponentInteraction,
  query: { userId: string; _id?: string; name?: string },
  page = 1
): Promise<ActionResult> => {
  const playlist = getPlaylistsCollection().findOne(query, {
    fields: [
      '_id',
      'name',
      'description',
      'totalDuration',
      'playCount',
      'trackCount'
    ]
  })
  if (!playlist) {
    return { message: '❌ Playlist not found.', shouldUpdate: false }
  }

  const container = buildPlaylistPage(
    playlist,
    String(playlist.name || 'Playlist'),
    query.userId,
    page
  )
  await interaction.editOrReply({
    content: null,
    embeds: [],
    components: [container],
    flags: PLAYLIST_VIEW_FLAGS
  })

  return { message: '', shouldUpdate: false }
}

const playPlaylist = async (
  interaction: MusicComponentInteraction,
  client: UsingClient,
  userId: string,
  playlistName: string,
  shuffle = false
) => {
  const playlist = getPlaylistsCollection().findOne(
    {
      userId,
      name: playlistName
    },
    {
      fields: ['_id']
    }
  )
  if (!playlist) {
    return { message: '❌ Playlist not found', shouldUpdate: false }
  }

  const trackCount = getTracksCollection().count({ playlistId: playlist._id })
  if (trackCount === 0) {
    return { message: '❌ Playlist is empty', shouldUpdate: false }
  }

  const voiceState = await getMemberVoiceState(interaction)
  if (!voiceState?.channelId) {
    return {
      message: '\u274c Join a voice channel first',
      shouldUpdate: false
    }
  }

  if (!interaction.guildId) {
    return { message: '\u274c Guild not found', shouldUpdate: false }
  }

  const existingPlayer = client.aqua.players.get(interaction.guildId)
  const playerDecision = decidePlaylistPlayer(
    existingPlayer,
    voiceState.channelId
  )
  if (playerDecision.action === 'reject') {
    return {
      message: '❌ You must be in the same voice channel as the player.',
      shouldUpdate: false
    }
  }

  const player =
    playerDecision.action === 'reuse'
      ? existingPlayer
      : await getOrCreatePlayer(client, {
          guildId: interaction.guildId,
          voiceChannel: voiceState.channelId,
          ...(interaction.channel.id !== undefined
            ? { textChannel: interaction.channel.id }
            : {})
        })
  if (!player) {
    return { message: '\u274c Failed to create player', shouldUpdate: false }
  }

  const docs = getPlaylistTracks(playlist._id, {
    fields: ['uri', 'source', 'identifier', 'title', 'author', 'isrc']
  })
  const state = getQueueLoadState(player)
  const accepted = registerPendingPlaylistLoads(
    player,
    shuffle ? shuffleArray(docs) : docs,
    interaction.user
  )
  if (!accepted) {
    return { message: 'The queue limit is 1,000 tracks.', shouldUpdate: false }
  }

  const loaded = await topUpPlaylistBuffer(client.aqua, player, 10)
  if (state.cancelled) {
    return { message: 'Playback loading was cancelled.', shouldUpdate: false }
  }

  if (!loaded && !state.pending) {
    return { message: 'No tracks could be loaded.', shouldUpdate: false }
  }

  getPlaylistsCollection().updateAtomic(
    { _id: playlist._id },
    {
      $inc: { playCount: 1 },
      $set: { lastPlayedAt: new Date().toISOString() }
    }
  )

  return {
    message: `${shuffle ? '🔀' : '▶️'} Queued playlist "${playlistName}" (${accepted} tracks; remaining tracks load during playback)`,
    shouldUpdate: false
  }
}

type PlaylistControl = Extract<
  PlaylistInteraction,
  { kind: 'playlist' | 'playlist-select' }
>

async function runPlaylistControl(
  interaction: MusicComponentInteraction,
  client: UsingClient,
  control: PlaylistControl
) {
  const { userId } = control
  if (control.kind === 'playlist-select') {
    const id = interaction.isStringSelectMenu()
      ? interaction.values[0]
      : undefined
    if (!id) {
      return { message: '❌ No playlist was selected.', shouldUpdate: false }
    }

    return displayPlaylistPage(interaction, { _id: id, userId })
  }

  switch (control.action) {
    case 'view':
      return displayPlaylistPage(interaction, {
        _id: control.playlistId,
        userId
      })
    case 'play':
    case 'shuffle':
      return playPlaylist(
        interaction,
        client,
        userId,
        control.playlistName,
        control.action === 'shuffle'
      )
    case 'previous':
    case 'next': {
      const page = control.page || 1
      const target =
        control.action === 'previous' ? Math.max(1, page - 1) : page + 1

      return displayPlaylistPage(
        interaction,
        { userId, name: control.playlistName },
        target
      )
    }
  }
}

export default createEvent({
  data: { name: 'interactionCreate' },
  run: async (interaction, client): Promise<void> => {
    if (!interaction.isButton() && !interaction.isStringSelectMenu()) {
      return
    }

    const classified = classifyInteractionId(interaction.customId)
    if (classified.kind === 'ignore') {
      return
    }

    if (classified.kind === 'unknown') {
      if (!(await safeDefer(interaction, 64))) {
        return
      }

      await safeReply(
        interaction,
        '❌ This component action is not recognized.'
      )

      return
    }

    if (
      classified.kind === 'playlist' ||
      classified.kind === 'playlist-select'
    ) {
      if (classified.userId !== interaction.user.id) {
        if (!(await safeDefer(interaction, 64))) {
          return
        }

        await safeReply(
          interaction,
          '❌ Only the playlist owner can use this control.'
        )

        return
      }
      // Page turns edit the detail card in place so flipping through a
      // playlist never spams new messages; everything else keeps a reply.
      const isPageTurn =
        classified.kind === 'playlist' &&
        (classified.action === 'previous' || classified.action === 'next')
      if (isPageTurn) {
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
        const result = await runPlaylistControl(interaction, client, classified)
        if (result.message) {
          await safeReply(interaction, result.message, 'followup')
        }
      } catch (err) {
        if (isInteractionExpired(err)) {
          return
        }
        console.error('Playlist button error:', err)
        await safeReply(interaction, '❌ An error occurred.')
      }

      return
    }

    if (!(await safeDefer(interaction, 64))) {
      return
    }

    if (!interaction.guildId) {
      await safeReply(interaction, '❌ This control requires a server.')

      return
    }

    const player = client.aqua.players.get(interaction.guildId)
    if (!player) {
      await safeReply(
        interaction,
        '\u274c There is no active music player in this server.'
      )

      return
    }

    if (!player.current) {
      await safeReply(
        interaction,
        '\u274c There is no music playing right now.'
      )

      return
    }

    const controlCheck = await ensureMemberCanControlPlayer(
      interaction,
      player,
      {
        requesterOnly: true
      }
    )
    if (!controlCheck.ok) {
      await safeReply(
        interaction,
        controlCheck.reason || '\u274c You are not allowed to use this button.'
      )

      return
    }

    const handler = actionHandlers[interaction.customId]
    if (!handler) {
      await safeReply(
        interaction,
        '\u274c This button action is not recognized.'
      )

      return
    }

    try {
      const result = await handler(player)
      await safeReply(interaction, result.message, 'followup')
      if (result.shouldUpdate && player.current) {
        await updateNowPlayingEmbed(player, client)
      }
    } catch (err) {
      if (isInteractionExpired(err)) {
        return
      }
      console.error('Action button error:', err)
      safeReply(interaction, '❌ An error occurred. Please try again.')
    }
  }
})
