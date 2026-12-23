import type { UsingClient } from 'seyfert'
import { extractDiscordApiCode } from '../shared/errorGuard.ts'
import {
  get247ChannelIds,
  isTwentyFourSevenEnabled
} from '../storage/guildSettings.ts'
import {
  fetchGuild,
  getVoiceChannel,
  usableTextChannel,
  type VoiceGuild
} from './channels.ts'
import {
  connectSavedPlayer,
  isPlayerConnectedToChannel,
  isPlayerRecovering,
  type RejoinOutcome
} from './lifecycle.ts'

type ChannelStatus = 'ready' | 'retry' | 'blocked' | 'unknown-channel'

async function checkVoiceChannel(
  client: UsingClient,
  guild: VoiceGuild,
  guildId: string,
  channelId: string
): Promise<ChannelStatus> {
  try {
    if (await getVoiceChannel(guild, channelId, true)) {
      return 'ready'
    }
  } catch (error) {
    const code = extractDiscordApiCode(error)

    if (code === 10003) {
      return 'unknown-channel'
    }

    const blocked = code === 50001 || code === 50013
    const reason =
      code === null
        ? String(error instanceof Error ? error.message : error)
        : `Discord ${code}`
    const action = blocked
      ? 'Automatic retries stopped; check the saved channel and bot permissions, then toggle /247 off and on to save a valid channel.'
      : 'Will retry.'
    client.logger.warn(
      `[VoiceManager] Failed to fetch voice channel ${channelId} for ${guildId}: ${reason}. ${action} Keeping 24/7 settings.`
    )

    return blocked ? 'blocked' : 'retry'
  }

  client.logger.warn(
    `[VoiceManager] Voice channel ${channelId} for ${guildId} has an unsupported type. Automatic retries stopped; toggle /247 off and on in a voice channel. Keeping 24/7 settings.`
  )

  return 'blocked'
}

export async function rejoinSavedChannel(
  client: UsingClient,
  guildId: string,
  channels: { voiceChannelId: string; textChannelId: string | null }
): Promise<RejoinOutcome | 'disabled' | 'blocked' | 'unknown-channel'> {
  const { voiceChannelId } = channels
  const player = client.aqua.players.get(guildId)

  if (isPlayerConnectedToChannel(player, voiceChannelId)) {
    return 'connected'
  }

  if (isPlayerRecovering(player)) {
    client.logger.warn(
      `[VoiceManager] recovery blocked ${guildId}: Aqualink recovering`
    )

    return 'retry'
  }

  const guild = await fetchGuild(client, guildId)

  if (!guild) {
    if (!isTwentyFourSevenEnabled(guildId)) {
      return 'disabled'
    }

    client.logger.warn(
      `[VoiceManager] recovery blocked ${guildId}: guild lookup failed`
    )

    return 'retry'
  }

  const status = await checkVoiceChannel(client, guild, guildId, voiceChannelId)

  if (status !== 'ready') {
    return status
  }

  const textChannelId = await usableTextChannel(
    client,
    guild,
    guildId,
    channels.textChannelId
  )

  // The user may have changed /247 while Discord was resolving the channels.
  const savedChannels = get247ChannelIds(guildId)

  if (!savedChannels) {
    return 'noop'
  }

  if (savedChannels.voiceChannelId !== voiceChannelId) {
    return 'retry'
  }

  return connectSavedPlayer(client, guildId, voiceChannelId, textChannelId)
}
