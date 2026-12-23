import process from 'node:process'
import './src/shared/env.ts'
import { cooldown } from '@slipher/cooldown'
import type { Player, Track } from 'aqualink'
import {
  Client,
  definePlugins,
  LimitedMemoryAdapter,
  type Message,
  type ParseClient,
  type ParseLocales
} from 'seyfert'
import { lru } from 'tiny-lru'
import type English from './src/languages/en.ts'
import {
  cleanupAllKaraokeSessions,
  cleanupKaraokeSession,
  hasKaraokeSession,
  resyncKaraokeSession,
  syncKaraokeSessionTrack
} from './src/lyrics/karaokeSession.ts'
import { middlewares } from './src/middlewares/middlewares.ts'
import { cancelAutocomplete } from './src/playback/autocomplete.ts'
import {
  deleteNowPlayingMessage,
  publishCard,
  truncateText
} from './src/playback/nowPlaying.ts'
import { AquaManager } from './src/playback/player.ts'
import { getBanner } from './src/playback/preview.ts'
import {
  dropPendingPlaylistLoads,
  topUpPlaylistBuffer
} from './src/playlists/playback.ts'
import { databasePlugin } from './src/plugins/database.ts'
import { APP_VERSION } from './src/shared/constants.ts'
import { getContextLanguage, languageConfig } from './src/shared/i18n.ts'
import { setupLogging } from './src/shared/logger.ts'
import { stopPresence } from './src/shared/presence.ts'
import { isTwentyFourSevenEnabled } from './src/storage/guildSettings.ts'
import {
  setVoiceGatewayHealthy,
  manager as voiceManager
} from './src/voice/recovery.ts'

const plugins = definePlugins(cooldown(), databasePlugin())

const VOICE_STATUS_LENGTH = 30
const VOICE_STATUS_THROTTLE = 5000
const NOW_PLAYING_DEDUPE_WINDOW_MS = 2500
const SOCKET_CLOSE_LOG_WINDOW_MS = 30_000

const { NODE_HOST, NODE_PASSWORD, NODE_NAME, NODE_PORT, NODE_SECURE, id } =
  process.env

if (!id) {
  console.error(
    'Discord application ID (id) is not defined in environment variables.'
  )
  process.exit(1)
}

const aquaLogger = setupLogging()
const client = new Client({
  plugins,
  onShardDisconnect({ shardId, code, reason }) {
    client.logger.warn(`Shard ${shardId} disconnected: ${code} — ${reason}`)
    setVoiceGatewayHealthy(false)
  },
  onShardReconnect({ shardId }) {
    client.logger.info(`Shard ${shardId} WebSocket opened`)
  }
})

const aqua = new AquaManager(
  client,
  [
    {
      host: NODE_HOST as string,
      auth: NODE_PASSWORD as string,
      ssl: NODE_SECURE === 'true',
      port: NODE_PORT as string,
      name: NODE_NAME as string
    }
  ],
  {
    logger: aquaLogger,
    defaultSearchPlatform: 'ytsearch',
    infiniteReconnects: true,
    autoResume: true,
    resumeTimeout: 120,
    leaveOnEnd: false,
    lazyloadPlayer: true,
    send: async (payload) => {
      const shardId = client.gateway.calculateShardId(payload.d.guild_id)
      await client.gateway.send(shardId, payload)
    }
  }
)

const musicClient = Object.assign(client, { aqua })

const state = {
  // The previous update still counts at exactly 5,000 ms.
  voiceStatusUpdates: lru<true>(500, VOICE_STATUS_THROTTLE + 1),
  nowPlayingLastStart: new WeakMap<Player, { track: Track; at: number }>(),
  socketCloseLogs: lru<true>(1000, SOCKET_CLOSE_LOG_WINDOW_MS)
}

const getPlayerTextChannelId = (player: Player) =>
  player.textChannel ||
  (player.nowPlayingMessage as Message | null)?.channelId ||
  null

const shouldLogSocketClose = (guildId: string, code: unknown) => {
  const key = `${guildId}:${String(code ?? 'unknown')}`

  if (state.socketCloseLogs.get(key)) {
    return false
  }

  state.socketCloseLogs.set(key, true)

  return true
}

const cleanupPlayer = (
  player: Player,
  reason?: 'queueEnd' | 'playerDestroy'
) => {
  const guildId = player.guildId

  if (!guildId) {
    return
  }

  state.nowPlayingLastStart.delete(player)

  if (hasKaraokeSession(guildId)) {
    cleanupKaraokeSession(guildId)
  }

  void deleteNowPlayingMessage(player)

  // An idle 24/7 player keeps its voice status and last track.
  if (isTwentyFourSevenEnabled(guildId) && reason === 'queueEnd') {
    return
  }

  if (player.voiceChannel) {
    client.channels.setVoiceStatus(player.voiceChannel, null).catch(() => {})
  }

  state.voiceStatusUpdates.delete(guildId)
}

let shuttingDown = false
const shutdown = async () => {
  if (shuttingDown) {
    return
  }

  shuttingDown = true
  voiceManager.cleanup()
  cancelAutocomplete()
  stopPresence()

  await aqua.savePlayer().catch((error) => console.error(error))
  await Promise.all(
    Array.from(aqua.players.values(), deleteNowPlayingMessage)
  ).catch((error) => console.error(error))
  await cleanupAllKaraokeSessions().catch((error) => console.error(error))
  await client.close().catch((error) => console.error(error))
  process.exit(0)
}

client.setServices({
  langs: languageConfig,
  middlewares,
  cache: {
    disabledCache: {
      bans: true,
      emojis: true,
      stickers: true,
      roles: true,
      presences: true,
      stageInstances: true,
      // Never read: now-playing/collector messages are held live, and no
      // permission checks run. Disabling skips the write+evict path.
      messages: true,
      overwrites: true
    },
    adapter: new LimitedMemoryAdapter({
      // Quiet listeners may stay connected for hours without another update.
      voice_state: { limit: 5000 },
      member: { expire: 900_000, limit: 10000 },
      channel: { expire: 1_800_000, limit: 5000 },
      user: { expire: 3_600_000, limit: 5000 },
      overwrite: { expire: 3_600_000, limit: 2000 }
    })
  }
})

function updateVoiceStatus(player: Player, track: Track) {
  if (state.voiceStatusUpdates.get(player.guildId)) {
    return
  }

  state.voiceStatusUpdates.set(player.guildId, true)
  const title = track.info?.title || track.title

  if (!title || !player.voiceChannel) {
    return
  }

  const status = `⭐ ${truncateText(title, VOICE_STATUS_LENGTH)} - Kenium ${APP_VERSION}`
  client.channels.setVoiceStatus(player.voiceChannel, status).catch(() => {})
}

aqua.on('trackStart', async (player: Player, track: Track | null) => {
  const guildId = player.guildId

  if (!guildId) {
    return
  }

  const activeTrack = player.current || track

  if (!activeTrack) {
    return
  }

  // Consecutive requests can have identical metadata and different requesters.
  const last = state.nowPlayingLastStart.get(player)
  const now = Date.now()

  if (
    last?.track === activeTrack &&
    now - last.at < NOW_PLAYING_DEDUPE_WINDOW_MS
  ) {
    return
  }

  state.nowPlayingLastStart.set(player, { track: activeTrack, at: now })
  await syncKaraokeSessionTrack(guildId, activeTrack)

  const channel = getPlayerTextChannelId(player)

  if (!channel || player.destroyed || player.current !== activeTrack) {
    return
  }

  updateVoiceStatus(player, activeTrack)
  const sent = await publishCard(player, activeTrack, client, channel)

  if (sent && player.loop !== 1 && player.hasQueue) {
    const next = player.queue.at(0)

    if (next) {
      void getBanner(next, player)
    }
  }
})

aqua.on('trackError', async (player, track, error) => {
  const payload = error as { exception?: { message?: string } }
  const textChannelId = getPlayerTextChannelId(player)

  if (!textChannelId) {
    return
  }

  const t = client.t(getContextLanguage(player)).get()
  const errorMsg = payload.exception?.message || t.errors.failed
  const fallbackTrack = player.current || track
  const rawTitle =
    fallbackTrack?.info?.title || fallbackTrack?.title || t.common.unknown
  const title = truncateText(rawTitle, 25)

  await client.messages
    .write(textChannelId, {
      content: `❌ **${title}**: ${truncateText(errorMsg, 50)}`
    })
    .catch(() => {})
})

aqua.on('error', (sourceOrError: unknown, maybeError?: unknown) => {
  const error = [maybeError, sourceOrError].find(
    (value) => value instanceof Error
  )
  const message =
    error?.message ??
    String(maybeError || sourceOrError || 'Unknown Aqualink error')

  // A message can be deleted while its now-playing edit is in flight.
  if (message.includes('10008')) {
    return
  }

  client.logger.warn(`[Aqua Error] ${message}`)
})

aqua.on('playerDestroy', (player: Player) => {
  dropPendingPlaylistLoads(player)
  cleanupPlayer(player, 'playerDestroy')
})
aqua.on('queueEnd', (player: Player) => {
  cleanupPlayer(player, 'queueEnd')
  void topUpPlaylistBuffer(aqua, player)
})
aqua.on('trackEnd', (player: Player) => {
  void topUpPlaylistBuffer(aqua, player)
})

aqua.on('nodeError', (node, error) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`Node [${node.name}] error: ${message}`)
})

aqua.on(
  'seek',
  (player: Player, _track: Track | null, payload: { position?: number }) => {
    if (player.guildId) {
      resyncKaraokeSession(player.guildId, payload.position)
    }
  }
)

aqua.on('socketClosed', (player, payload) => {
  if (!player.guildId) {
    return
  }

  const code = payload?.code ?? 'unknown'

  if (!shouldLogSocketClose(player.guildId, code)) {
    return
  }

  client.logger.debug(`Socket closed [${player.guildId}], code: ${code}`)
})

aqua.on('nodeDisconnect', (_, reason) => {
  const details =
    typeof reason === 'string' ? reason : JSON.stringify(reason ?? {})
  client.logger.info(`Node disconnected: ${details}`)
})

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

try {
  voiceManager.register(musicClient)
  await client.start()
  await client.uploadCommands({ cachePath: './commands.json' }).catch(() => {})
} catch (error) {
  console.error('Startup failed:', error)
  await client.close().catch((error) => console.error(error))
  process.exit(1)
}

declare module 'seyfert' {
  interface SeyfertRegistry {
    client: ParseClient<typeof musicClient>
    langs: ParseLocales<typeof English>
    middlewares: typeof middlewares
    plugins: typeof plugins
  }
}
