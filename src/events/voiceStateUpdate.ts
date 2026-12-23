import { createEvent } from 'seyfert'
import {
  get247ChannelIds,
  isTwentyFourSevenEnabled
} from '../storage/guildSettings.ts'
import { isPlayerRecovering } from '../voice/lifecycle.ts'
import { manager } from '../voice/recovery.ts'

export default createEvent({
  data: { name: 'voiceStateUpdate', once: false },
  run: async ([newState, oldState], client) => {
    const guildId = newState?.guildId ?? oldState?.guildId

    if (!guildId || oldState?.channelId === newState?.channelId) {
      return
    }

    const player = client.aqua.players.get(guildId)

    if (!isTwentyFourSevenEnabled(guildId)) {
      const channelId = player?.voiceChannel

      if (
        channelId &&
        (channelId === newState?.channelId || channelId === oldState?.channelId)
      ) {
        manager.scheduleActivityCheck(client, guildId)
      }

      return
    }

    // A later member update must not replace the bot's disconnect.
    const userId = newState?.userId ?? oldState?.userId
    const botLeft =
      client.botId && userId === client.botId && !newState?.channelId

    if (
      (!player && get247ChannelIds(guildId)) ||
      (botLeft && !isPlayerRecovering(player))
    ) {
      manager.scheduleRejoin(client, guildId, 'voiceStateUpdate')
    }
  }
})
