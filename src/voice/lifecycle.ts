import type { UsingClient } from 'seyfert'
import { createPlayerConnection } from '../playback/player.ts'
import { update247Nickname } from './channels.ts'

const CONFIRM_ATTEMPTS = 10
const CONFIRM_INTERVAL_MS = 1000
export type RejoinOutcome = 'connected' | 'retry' | 'noop'

export const isSupportedVoiceChannelType = (type?: number): boolean =>
  type === 2 || type === 13

type ConnectedPlayerLike = {
  connected?: boolean
  destroyed?: boolean
  voiceChannel?: string | null
}

export const playersRestoring = new WeakSet<ConnectedPlayerLike>()

export const isPlayerConnectedToChannel = (
  player: ConnectedPlayerLike | null | undefined,
  channelId: string
): boolean =>
  !!player &&
  !player.destroyed &&
  !playersRestoring.has(player) &&
  player.connected === true &&
  player.voiceChannel === channelId

export const isPlayerRecovering = (
  player: ConnectedPlayerLike | null | undefined
): boolean => !!player && playersRestoring.has(player)

export async function connectSavedPlayer(
  client: UsingClient,
  guildId: string,
  voiceChannelId: string,
  textChannelId: string | null
): Promise<RejoinOutcome> {
  const existing = client.aqua.players.get(guildId)

  if (isPlayerConnectedToChannel(existing, voiceChannelId)) {
    return 'connected'
  }

  if (isPlayerRecovering(existing)) {
    return 'retry'
  }

  try {
    if (existing && !existing.destroyed) {
      await existing.connect({
        guildId,
        voiceChannel: voiceChannelId,
        deaf: existing.deaf,
        mute: existing.mute
      })

      if (isPlayerRecovering(existing)) {
        return 'retry'
      }

      // Unchanged Gateway data can be deduplicated before reaching the node.
      if (
        !existing.connected &&
        existing.connection.voiceChannel === voiceChannelId
      ) {
        await existing.connection.resendVoiceUpdate(true)
      }
    } else {
      const connection = await createPlayerConnection(client, {
        guildId,
        voiceChannel: voiceChannelId,
        textChannel: textChannelId
      })

      if (connection.destroyed) {
        client.logger.warn(
          `[VoiceManager] Created player was destroyed before voice confirmation for ${guildId} in ${voiceChannelId}. Will retry.`
        )

        return 'retry'
      }
    }
  } catch (error) {
    client.logger.warn(
      `[VoiceManager] Voice connection failed for ${guildId} in ${voiceChannelId}: ${error instanceof Error ? error.message : String(error)}`
    )

    return 'retry'
  }

  const confirmed = await confirmVoiceConnection(
    client,
    guildId,
    voiceChannelId
  )

  if (!confirmed) {
    client.logger.warn(
      `[VoiceManager] Voice connection not confirmed for ${guildId} in ${voiceChannelId}. Will retry.`
    )

    return 'retry'
  }

  await update247Nickname(client, guildId)

  return 'connected'
}

/**
 * Check the latest registered player for confirmation of the configured channel.
 * A completed join request and a later server state update can report different states.
 */
export async function confirmVoiceConnection(
  client: UsingClient,
  guildId: string,
  voiceChannelId: string
): Promise<boolean> {
  const players = client.aqua.players

  for (let attempt = 0; attempt < CONFIRM_ATTEMPTS; attempt++) {
    const current = players.get(guildId)

    if (isPlayerConnectedToChannel(current, voiceChannelId)) {
      return true
    }

    if (isPlayerRecovering(current)) {
      return false
    }

    await new Promise((resolve) => setTimeout(resolve, CONFIRM_INTERVAL_MS))
  }

  const current = players.get(guildId)

  return isPlayerConnectedToChannel(current, voiceChannelId)
}
