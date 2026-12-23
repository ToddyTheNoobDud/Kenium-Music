import type {
  GuildStructure,
  StageChannelStructure,
  UsingClient,
  VoiceChannelStructure
} from 'seyfert'
import { extractDiscordApiCode } from '../shared/errorGuard.ts'
import {
  get247ChannelIds,
  isTwentyFourSevenEnabled,
  updateGuildSettingsSync
} from '../storage/guildSettings.ts'

export type VoiceGuild = Pick<GuildStructure, 'channels'>
type VoiceChannel = VoiceChannelStructure | StageChannelStructure
function clearInvalidTextChannel(
  client: UsingClient,
  guildId: string,
  channelId: string
) {
  if (get247ChannelIds(guildId)?.textChannelId !== channelId) {
    return
  }

  try {
    updateGuildSettingsSync(guildId, { textChannelId: null })
    client.logger.info(
      `[24/7] Cleared invalid text channel ${channelId} for guild ${guildId}.`
    )
  } catch (error) {
    client.logger.warn(
      `[24/7] Failed to clear text channel ${channelId} for ${guildId}:`,
      error
    )
  }
}

export async function update247Nickname(
  client: UsingClient,
  guildId: string,
  enabled = true
) {
  try {
    const member = await client.members.fetch(guildId, client.botId, !enabled)

    if (!enabled) {
      if (member.nick?.includes('[24/7]')) {
        await member.edit({ nick: member.nick.replace(/ ?\[24\/7\]/, '') })
      }

      return
    }

    const nickname = member.nick || member.user.username

    if (!nickname.includes(' [24/7]')) {
      await member.edit({ nick: `${nickname} [24/7]` })
    }
  } catch (error) {
    if (!enabled) {
      client.logger.warn(
        `[24/7] Disabled 24/7 for ${guildId}, but could not remove the nickname suffix: ${extractDiscordApiCode(error) ?? (error instanceof Error ? error.message : String(error))}`
      )
    }
  }
}

export async function fetchGuild(
  client: UsingClient,
  guildId: string
): Promise<VoiceGuild | null> {
  try {
    return await client.guilds.fetch(guildId)
  } catch (error) {
    if (
      extractDiscordApiCode(error) === 10004 &&
      isTwentyFourSevenEnabled(guildId)
    ) {
      updateGuildSettingsSync(guildId, {
        twentyFourSevenEnabled: false,
        last247DisableReason: 'unknown_guild'
      })
      client.logger.info(
        `[VoiceManager] Disabled 24/7 for unknown guild ${guildId} (Discord 10004).`
      )
    }

    return null
  }
}

export async function getVoiceChannel(
  guild: VoiceGuild,
  channelId: string,
  force = false
): Promise<VoiceChannel | null> {
  const channel = await guild.channels.fetch(channelId, force)

  return channel.isVoice() || channel.isStage() ? channel : null
}

export async function usableTextChannel(
  client: UsingClient,
  guild: VoiceGuild,
  guildId: string,
  textChannelId: string | null
) {
  if (!textChannelId) {
    return null
  }

  try {
    const channel = await guild.channels.fetch(textChannelId)

    if ([0, 5, 10, 11, 12].includes(channel.type)) {
      return textChannelId
    }

    clearInvalidTextChannel(client, guildId, textChannelId)
  } catch (error) {
    if (extractDiscordApiCode(error) === 10003) {
      clearInvalidTextChannel(client, guildId, textChannelId)
    } else {
      client.logger.warn(
        `[24/7] Failed to fetch text channel ${textChannelId} for ${guildId}; keeping its saved ID:`,
        error
      )
    }
  }

  return null
}
