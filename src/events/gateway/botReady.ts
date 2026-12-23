import { createEvent, type UsingClient } from 'seyfert'
import { startPresence } from '../../shared/presence.ts'
import { purgeInvalidSettings } from '../../storage/guildSettings.ts'
import {
  requestTwentyFourSevenRecovery,
  setStartupRecoveryPending
} from '../../voice/recovery.ts'

const STARTUP_DELAY = 12000
const PURGE_DELAY = 6000
const AQUA_RETRY_DELAY = 30000

let startupStarted = false
let aquaRetryTimer: ReturnType<typeof setTimeout> | null = null

const hasReadyAqua = (client: UsingClient) =>
  client.aqua.initiated && client.aqua.leastUsedNodes.length > 0

const restoreSavedPlayers = async (client: UsingClient): Promise<void> => {
  if (startupStarted) {
    return
  }

  startupStarted = true

  try {
    await client.aqua.loadPlayers()
    client.logger.info('[Aqua] Restored saved players from disk.')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      client.logger.info('[Aqua] No saved players file found, starting fresh.')
    } else {
      client.logger.warn(
        `[Aqua] Failed to load saved players: ${error instanceof Error ? error.message : String(error)}`
      )
    }
  }

  setTimeout(() => {
    setStartupRecoveryPending(false)
    requestTwentyFourSevenRecovery(client, 'startup')
  }, STARTUP_DELAY)
}

const scheduleAquaRetry = (client: UsingClient) => {
  if (aquaRetryTimer) {
    clearTimeout(aquaRetryTimer)
  }

  aquaRetryTimer = setTimeout(() => {
    aquaRetryTimer = null
    void tryInitAqua(client)
  }, AQUA_RETRY_DELAY)
  aquaRetryTimer.unref()
}

const tryInitAqua = async (client: UsingClient) => {
  if (!client.botId) {
    return false
  }

  try {
    if (!hasReadyAqua(client)) {
      await client.aqua.init(client.botId)
      client.logger.info('[Aqua] Connected to Lavalink node(s).')
    }

    if (hasReadyAqua(client)) {
      void restoreSavedPlayers(client)
    } else {
      client.aqua.once('nodeReady', () => void restoreSavedPlayers(client))
    }

    return true
  } catch (err) {
    client.logger.warn(
      `[Aqua] Init failed: ${err instanceof Error ? err.message : String(err)}. Retrying in ${AQUA_RETRY_DELAY / 1000}s.`
    )
    scheduleAquaRetry(client)

    return false
  }
}

export default createEvent({
  data: { once: true, name: 'botReady' },
  run: async (user, client) => {
    if (!client.botId) {
      client.botId = user.id
    }

    await tryInitAqua(client)
    startPresence(client)
    client.logger.info(`${user.username} is ready`)

    setTimeout(async () => {
      const purged = await purgeInvalidSettings()

      if (purged > 0) {
        client.logger.info(
          `[24/7] Purged ${purged} malformed guild settings from database.`
        )
      }
    }, PURGE_DELAY)

    await client.me?.fetch()
  }
})
