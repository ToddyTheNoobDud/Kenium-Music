import type { Player } from 'aqualink'
import {
  type ButtonInteraction,
  ComponentType,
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
import { type PlaylistQuery, playlistView } from '../playlists/page.ts'
import {
  decidePlaylistPlayer,
  playbackTracks,
  registerPendingPlaylistLoads,
  topUpPlaylistBuffer
} from '../playlists/playback.ts'
import {
  getMemberVoiceState,
  isInteractionExpired,
  safeDefer
} from '../shared/interactions.ts'
import { shuffleArray } from '../shared/utils.ts'
import { getPlaylistsCollection, getTracksCollection } from '../storage/db.ts'

type MusicComponentInteraction = ButtonInteraction | StringSelectMenuInteraction

import { getContextLanguage, type Translations } from '../shared/i18n.ts'

const VOLUME_STEP = 10
const MAX_VOLUME = 100
const MIN_VOLUME = 0

type ActionResult = {
  message: string
  shouldUpdate: boolean
}

async function safeReply(
  interaction: MusicComponentInteraction,
  content: string,
  method: 'editOrReply' | 'followup' = 'editOrReply',
  ephemeral = false
) {
  try {
    await interaction[method]({ content, ...(ephemeral ? { flags: 64 } : {}) })
  } catch (error) {
    if (!isInteractionExpired(error)) {
      throw error
    }
  }
}

const adjustVolume = async (
  player: Player,
  delta: number,
  t: Translations
): Promise<ActionResult> => {
  const volume = Math.min(
    MAX_VOLUME,
    Math.max(MIN_VOLUME, player.volume + delta)
  )
  await player.setVolume(volume)

  return {
    message: `${delta > 0 ? '🔊' : '🔉'} ${t.player.volumeSet.replace('{volume}', String(volume))}`,
    shouldUpdate: true
  }
}

const actionHandlers: Record<
  string,
  (player: Player, t: Translations) => ActionResult | Promise<ActionResult>
> = {
  volume_down: (player: Player, t: Translations) =>
    adjustVolume(player, -VOLUME_STEP, t),
  volume_up: (player: Player, t: Translations) =>
    adjustVolume(player, VOLUME_STEP, t),

  previous: async (player: Player, t: Translations) => {
    const playedPrevious = await playPreviousTrack(player)

    return playedPrevious
      ? { message: `⏮️ ${t.player.previousPlayed}`, shouldUpdate: false }
      : {
          message: `❌ ${t.errors.previous}`,
          shouldUpdate: false
        }
  },

  resume: async (player: Player, t: Translations) => {
    await player.pause(false)

    return { message: `▶️ ${t.player.resumed}`, shouldUpdate: true }
  },

  pause: async (player: Player, t: Translations) => {
    await player.pause(true)

    return { message: `⏸️ ${t.player.paused}`, shouldUpdate: true }
  },

  skip: async (player: Player, t: Translations) => {
    if (!getQueueLength(player.queue)) {
      return {
        message: `❌ ${t.player.queueEmpty}`,
        shouldUpdate: false
      }
    }

    await player.skip()

    return { message: `⏭️ ${t.player.skipped}`, shouldUpdate: false }
  }
}

const displayPlaylistPage = async (
  interaction: MusicComponentInteraction,
  t: Translations,
  query: PlaylistQuery,
  page = 1
): Promise<ActionResult> => {
  const container = interaction.message?.components?.[0]?.toJSON()
  const gallery =
    container?.type === ComponentType.Container
      ? container.components[0]
      : undefined
  const url =
    gallery?.type === ComponentType.MediaGallery
      ? gallery.items[0]?.media.url
      : undefined
  const bannerUrl =
    query._id && url && URL.parse(url)?.pathname.endsWith('/playlist.png')
      ? url
      : undefined
  const body = await playlistView(query, t, page, bannerUrl)
  if (!body) {
    return { message: `❌ ${t.playlist.notFound}`, shouldUpdate: false }
  }

  await interaction.editOrReply({
    content: null,
    embeds: [],
    ...(body.files.length || bannerUrl ? {} : { attachments: [] }),
    ...body
  })

  return { message: '', shouldUpdate: false }
}

const playPlaylist = async (
  interaction: MusicComponentInteraction,
  client: UsingClient,
  t: Translations,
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
    return { message: `❌ ${t.playlist.notFound}`, shouldUpdate: false }
  }

  const trackCount = getTracksCollection().count({ playlistId: playlist._id })
  if (trackCount === 0) {
    return { message: `❌ ${t.playlist.view.empty}`, shouldUpdate: false }
  }

  const voiceState = await getMemberVoiceState(interaction)
  if (!voiceState?.channelId) {
    return {
      message: `\u274c ${t.playlist.play.noVoiceChannelDesc}`,
      shouldUpdate: false
    }
  }

  if (!interaction.guildId) {
    return { message: `\u274c ${t.errors.serverOnly}`, shouldUpdate: false }
  }

  const existingPlayer = client.aqua.players.get(interaction.guildId)
  const playerDecision = decidePlaylistPlayer(
    existingPlayer,
    voiceState.channelId
  )
  if (playerDecision.action === 'reject') {
    return {
      message: `❌ ${t.errors.sameVoice}`,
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
    return {
      message: `\u274c ${t.search.failedToJoinVoice}`,
      shouldUpdate: false
    }
  }

  const docs = playbackTracks(playlist._id)
  const state = getQueueLoadState(player)
  const accepted = registerPendingPlaylistLoads(
    player,
    shuffle ? shuffleArray(docs) : docs,
    interaction.user
  )
  if (!accepted) {
    return { message: t.errors.limit, shouldUpdate: false }
  }

  const loaded = await topUpPlaylistBuffer(client.aqua, player, 10)
  if (state.cancelled) {
    return { message: t.errors.cancelled, shouldUpdate: false }
  }

  if (!loaded && !state.pending) {
    return { message: t.playlist.play.loadFailedDesc, shouldUpdate: false }
  }

  getPlaylistsCollection().updateAtomic(
    { _id: playlist._id },
    {
      $inc: { playCount: 1 },
      $set: { lastPlayedAt: new Date().toISOString() }
    }
  )

  return {
    message: `${shuffle ? '🔀' : '▶️'} ${t.playlist.play.playlist}: "${playlistName}" (${t.playlist.add.added}: ${accepted}).${state.pending > 0 ? ` ${t.playlist.more}` : ''}`,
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
  control: PlaylistControl,
  t: Translations
) {
  const { userId } = control
  if (control.kind === 'playlist-select') {
    const id = interaction.isStringSelectMenu()
      ? interaction.values[0]
      : undefined
    if (!id) {
      return {
        message: `❌ ${t.playlist.view.choosePlaylist}`,
        shouldUpdate: false
      }
    }

    return displayPlaylistPage(interaction, t, { _id: id, userId })
  }

  switch (control.action) {
    case 'browse':
      return displayPlaylistPage(
        interaction,
        t,
        { _id: control.playlistId, userId, avatarUrl: client.me?.avatarURL() },
        control.page
      )
    case 'view':
      return displayPlaylistPage(interaction, t, {
        _id: control.playlistId,
        userId
      })
    case 'play':
    case 'shuffle':
      return playPlaylist(
        interaction,
        client,
        t,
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
        t,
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

    const t = client.t(getContextLanguage(interaction)).get()
    if (classified.kind === 'unknown') {
      if (!(await safeDefer(interaction, 64))) {
        return
      }

      await safeReply(interaction, `❌ ${t.errors.notFound}`)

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

        await safeReply(interaction, `❌ ${t.errors.owner}`)

        return
      }
      const update =
        classified.kind === 'playlist-select' ||
        classified.action === 'browse' ||
        classified.action === 'previous' ||
        classified.action === 'next'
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
        const result = await runPlaylistControl(
          interaction,
          client,
          classified,
          t
        )
        if (result.message) {
          await safeReply(interaction, result.message, 'followup', update)
        }
      } catch (err) {
        if (isInteractionExpired(err)) {
          return
        }
        console.error('Playlist button error:', err)
        await safeReply(
          interaction,
          `❌ ${t.errors.general}`,
          update ? 'followup' : 'editOrReply',
          update
        )
      }

      return
    }

    if (!(await safeDefer(interaction, 64))) {
      return
    }

    if (!interaction.guildId) {
      await safeReply(interaction, `❌ ${t.errors.serverOnly}`)

      return
    }

    const player = client.aqua.players.get(interaction.guildId)
    if (!player) {
      await safeReply(interaction, `\u274c ${t.player.noPlayer}`)

      return
    }

    if (!player.current) {
      await safeReply(interaction, `\u274c ${t.player.noTrack}`)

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
        controlCheck.reason === 'requester'
          ? t.errors.noPermission
          : controlCheck.reason === 'player-channel'
            ? t.errors.sameVoice
            : t.player.noVoiceChannel
      )

      return
    }

    const handler = actionHandlers[interaction.customId]
    if (!handler) {
      await safeReply(interaction, `\u274c ${t.errors.notFound}`)

      return
    }

    try {
      const result = await handler(player, t)
      await safeReply(interaction, result.message, 'followup')
      if (result.shouldUpdate && player.current) {
        await updateNowPlayingEmbed(player, client)
      }
    } catch (err) {
      if (isInteractionExpired(err)) {
        return
      }
      console.error('Action button error:', err)
      safeReply(interaction, `❌ ${t.errors.general}`)
    }
  }
})
