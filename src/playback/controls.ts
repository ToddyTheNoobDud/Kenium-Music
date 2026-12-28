import type { Player } from 'aqualink'
import type { UsingClient } from 'seyfert'
import { resyncKaraokeSession } from '../lyrics/karaokeSession.ts'
import type { Translations } from '../shared/i18n.ts'
import {
  type ControlInteraction,
  isInteractionExpired,
  replyToControl,
  safeDefer
} from '../shared/interactions.ts'
import { getQueueLength, updateNowPlayingEmbed } from './nowPlaying.ts'
import { ensureMemberCanControlPlayer, playPreviousTrack } from './playback.ts'

const VOLUME_STEP = 10

async function adjustVolume(player: Player, delta: number, t: Translations) {
  const volume = Math.min(100, Math.max(0, player.volume + delta))
  await player.setVolume(volume)

  const icon = delta > 0 ? '🔊' : '🔉'

  return {
    message: `${icon} ${t.player.volumeSet.replace('{volume}', String(volume))}`,
    refresh: true
  }
}

async function runPlayerControl(
  action: string,
  player: Player,
  t: Translations
) {
  switch (action) {
    case 'volume_down':
      return adjustVolume(player, -VOLUME_STEP, t)
    case 'volume_up':
      return adjustVolume(player, VOLUME_STEP, t)
    case 'previous': {
      const played = await playPreviousTrack(player)

      return {
        message: played
          ? `⏮️ ${t.player.previousPlayed}`
          : `❌ ${t.errors.previous}`,
        refresh: false
      }
    }
    case 'resume':
      await player.pause(false)
      resyncKaraokeSession(player, 'state')

      return { message: `▶️ ${t.player.resumed}`, refresh: true }
    case 'pause':
      await player.pause(true)
      resyncKaraokeSession(player, 'state')

      return { message: `⏸️ ${t.player.paused}`, refresh: true }
    case 'skip':
      if (!getQueueLength(player.queue)) {
        return { message: `❌ ${t.player.queueEmpty}`, refresh: false }
      }

      await player.skip()

      return { message: `⏭️ ${t.player.skipped}`, refresh: false }
  }
}

export async function handlePlayerInteraction(
  interaction: ControlInteraction,
  client: UsingClient,
  t: Translations
) {
  if (!(await safeDefer(interaction, 64))) {
    return
  }

  if (!interaction.guildId) {
    return replyToControl(interaction, `❌ ${t.errors.serverOnly}`)
  }

  const player = client.aqua.players.get(interaction.guildId)

  if (!player) {
    return replyToControl(interaction, `❌ ${t.player.noPlayer}`)
  }

  if (!player.current) {
    return replyToControl(interaction, `❌ ${t.player.noTrack}`)
  }

  const access = await ensureMemberCanControlPlayer(interaction, player, {
    requesterOnly: true
  })

  if (!access.ok) {
    const reasons = {
      guild: t.errors.serverOnly,
      player: t.player.noPlayer,
      requester: t.errors.noPermission,
      'player-channel': t.errors.sameVoice,
      'member-channel': t.player.noVoiceChannel
    }

    return replyToControl(interaction, reasons[access.reason])
  }

  try {
    const result = await runPlayerControl(interaction.customId, player, t)

    if (!result) {
      return replyToControl(interaction, `❌ ${t.errors.notFound}`)
    }

    await replyToControl(interaction, result.message, 'followup')

    if (result.refresh && player.current) {
      await updateNowPlayingEmbed(player, client)
    }
  } catch (error) {
    if (isInteractionExpired(error)) {
      return
    }

    console.error('Action button error:', error)
    await replyToControl(interaction, `❌ ${t.errors.general}`)
  }
}
