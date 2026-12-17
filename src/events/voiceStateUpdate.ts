import process from 'node:process'
import type { Player } from 'aqualink'
import {
  createEvent,
  Embed,
  type MessageStructure,
  type UsingClient
} from 'seyfert'
import { lru } from 'tiny-lru'
import {
  cleanupKaraokeSession,
  hasKaraokeSession
} from '../commands/karaoke.ts'
import { extractDiscordApiCode } from '../shared/errorGuard.ts'
import { createPlayerConnection } from '../shared/player.ts'
import {
  MAX_REJOIN_FAILURES,
  REJOIN_DELAY,
  RejoinBackoff
} from '../shared/voiceBackoff.ts'
import {
  fetchGuild,
  getVoiceChannel,
  update247Nickname,
  usableTextChannel,
  type VoiceGuild
} from '../shared/voiceChannels.ts'
import {
  isPlayerConnectedToChannel,
  isPlayerRecovering,
  playersRestoring
} from '../shared/voiceLifecycle.ts'
import {
  get247ChannelIds,
  getAll247Settings,
  isTwentyFourSevenEnabled,
  updateGuildSettingsSync
} from '../utils/db_helper.ts'

export default createEvent({
  data: { name: 'voiceStateUpdate', once: false },
  run: async ([newState, oldState], client) => {
    const guildId = newState?.guildId ?? oldState?.guildId
    if (!guildId) {
      return
    }

    if (oldState?.channelId === newState?.channelId) {
      return
    }

    manager.register(client)
    manager.handleUpdate({ newState, oldState, guildId }, client)
  }
})

const NO_SONG_TIMEOUT = 600000

const BULK_REJOIN_STAGGER = 2500
const BULK_REJOIN_DEDUPE_WINDOW = 15000
const CONFIRM_ATTEMPTS = 10
const CONFIRM_INTERVAL_MS = 1000
const CLEANUP_INTERVAL = 300000
const CACHE_SIZE = 1000
const DEBOUNCE_DELAY = 50

type RejoinOutcome = 'connected' | 'retry' | 'noop'
type TimerLike = ReturnType<typeof setTimeout>
type RecoverySweepSource =
  'startup' | 'gatewayReconnect' | 'gatewayResumed' | 'nodeReady'
type RecoverySource =
  | RecoverySweepSource
  | 'playerDestroy'
  | 'socketClosed'
  | 'voiceStateUpdate'
  | 'retry'
type VoiceStateLike = { channelId?: string | null; userId?: string | null }
type VoiceStateUpdatePayload = {
  guildId: string
  newState?: VoiceStateLike | null | undefined
  oldState?: VoiceStateLike | null | undefined
}

// Cache human counts per channel (60s TTL)
const humanCountCache = lru<number>(CACHE_SIZE, 60000)

function unrefTimeout(callback: () => void, delay: number) {
  const timer = setTimeout(callback, delay)
  timer.unref()

  return timer
}

function deleteIdleMessage(message: MessageStructure, guildId: string) {
  if (hasKaraokeSession(guildId)) {
    cleanupKaraokeSession(guildId)
  }
  void message.delete().catch(() => {})
}

type RecoveryJob = {
  client: UsingClient
  dueAt: number
  source: RecoverySource
  timer: TimerLike
}

class VoiceManager {
  timeouts = new Map<string, TimerLike>()
  recoveryJobs = new Map<string, RecoveryJob>()
  blockedVoiceChannels = new Map<string, string>()
  rejoiningGuilds = new Set<string>()
  pendingVoiceUpdates = new Map<string, TimerLike>()
  retryBackoff = new RejoinBackoff()

  guildCache = lru<VoiceGuild>(CACHE_SIZE, 60000)
  registered = new WeakSet<UsingClient>()
  cleanupTimer: ReturnType<typeof setInterval>
  lastBulkRecoveryAt = 0
  nextRejoinAt = 0
  nextRejoinStartAt = 0

  constructor() {
    this.cleanupTimer = setInterval(
      () => this.retryBackoff.cleanup(),
      CLEANUP_INTERVAL
    ).unref()
  }

  clearTimeout(key: string) {
    const timer = this.timeouts.get(key)
    if (!timer) {
      return
    }
    clearTimeout(timer)
    this.timeouts.delete(key)
  }

  setTimeout(key: string, callback: () => void, delay: number) {
    this.clearTimeout(key)
    this.timeouts.set(
      key,
      unrefTimeout(() => {
        this.timeouts.delete(key)
        callback()
      }, delay)
    )
  }

  cancelRecovery(guildId: string) {
    const job = this.recoveryJobs.get(guildId)
    if (!job) {
      return
    }
    clearTimeout(job.timer)
    this.recoveryJobs.delete(guildId)
  }

  cancelAllRecovery() {
    this.lastBulkRecoveryAt = 0
    this.nextRejoinAt = 0
    this.nextRejoinStartAt = 0

    for (const job of this.recoveryJobs.values()) {
      clearTimeout(job.timer)
    }

    this.recoveryJobs.clear()

    for (const timer of this.pendingVoiceUpdates.values()) {
      clearTimeout(timer)
    }

    this.pendingVoiceUpdates.clear()
  }

  register(client: UsingClient) {
    if (this.registered.has(client)) {
      return
    }

    const aqua = client.aqua
    this.registered.add(client)

    aqua.on('nodeDisconnect', (node) => {
      if (!aqua.leastUsedNodes.length) {
        this.cancelAllRecovery()
      }

      for (const player of node.players) {
        if (player.guildId) {
          this.cancelRecovery(player.guildId)
        }
      }

      if (node.autoResume) {
        for (const player of node.players) {
          playersRestoring.add(player)
        }
      }
    })
    aqua.on('nodeReady', (node, payload) => {
      for (const player of node.players) {
        if (node.autoResume && !payload.resumed) {
          playersRestoring.add(player)
        } else {
          playersRestoring.delete(player)
        }
      }
      requestTwentyFourSevenRecovery(client, 'nodeReady')
    })
    aqua.on('playerReconnected', (player) => {
      playersRestoring.delete(player)
      if (
        player.guildId &&
        !player.destroyed &&
        aqua.players.get(player.guildId) === player
      ) {
        this.cancelRecovery(player.guildId)
        this.retryBackoff.reset(player.guildId)
      }
    })
    aqua.on('reconnectionFailed', (player) => {
      playersRestoring.delete(player)
      if (
        player.guildId &&
        !player.destroyed &&
        aqua.players.get(player.guildId) === player
      ) {
        player.connected = false
        if (isTwentyFourSevenEnabled(player.guildId)) {
          this.scheduleRejoin(client, player.guildId, 'nodeReady')
        }
      }
    })

    const handlers = {
      trackStart: (player: Player) => {
        if (!player.guildId) {
          return
        }

        this.clearTimeout(player.guildId)
        this.cancelRecovery(player.guildId)
      },

      queueEnd: (player: Player) => {
        if (!player.guildId) {
          return
        }

        if (!isTwentyFourSevenEnabled(player.guildId)) {
          this.scheduleDestroy(client, player)
        }
      },

      playerDestroy: (player: Player) => {
        if (!player.guildId) {
          return
        }
        playersRestoring.delete(player)
        this.clearTimeout(player.guildId)

        if (isTwentyFourSevenEnabled(player.guildId)) {
          this.scheduleRejoin(client, player.guildId, 'playerDestroy')
        }
      },

      socketClosed: (
        player: Player,
        payload: {
          code?: number
        }
      ) => {
        const guildId = player.guildId
        const code = payload?.code
        if (
          !guildId ||
          code === undefined ||
          ![1001, 1006, 4014, 4015, 4022, 5001].includes(code)
        ) {
          return
        }

        if (!isTwentyFourSevenEnabled(guildId)) {
          return
        }
        // Don't fight Aqualink's built-in recovery/reconnection
        if (isPlayerRecovering(player)) {
          return
        }

        this.scheduleRejoin(client, guildId, 'socketClosed')
      }
    }

    aqua.on('trackStart', handlers.trackStart)
    aqua.on('queueEnd', handlers.queueEnd)
    aqua.on('playerDestroy', handlers.playerDestroy)
    aqua.on('socketClosed', handlers.socketClosed)
  }

  handleUpdate(event: VoiceStateUpdatePayload, client: UsingClient) {
    const guildId = event.guildId
    if (!guildId) {
      return
    }

    const existing = this.pendingVoiceUpdates.get(guildId)
    if (existing) {
      clearTimeout(existing)
    }

    this.pendingVoiceUpdates.set(
      guildId,
      unrefTimeout(() => {
        this.pendingVoiceUpdates.delete(guildId)
        this.processUpdate(event, client)
      }, DEBOUNCE_DELAY)
    )
  }

  processUpdate(event: VoiceStateUpdatePayload, client: UsingClient) {
    const { newState, oldState } = event
    const guildId = event.guildId
    if (!guildId || oldState?.channelId === newState?.channelId) {
      return
    }
    // Invalidate human count cache for affected channels
    if (oldState?.channelId) {
      humanCountCache.delete(oldState.channelId)
    }

    if (newState?.channelId) {
      humanCountCache.delete(newState.channelId)
    }

    const players = client.aqua.players
    const player = players.get(guildId)
    const is247 = isTwentyFourSevenEnabled(guildId)

    if (is247) {
      const botId = client.botId
      const userId = newState?.userId ?? oldState?.userId
      const botLeft =
        botId && userId === botId && oldState?.channelId && !newState?.channelId

      if (botLeft) {
        if (isPlayerRecovering(player)) {
          return
        }

        this.scheduleRejoin(client, guildId, 'voiceStateUpdate')

        return
      }

      if (!player) {
        const pair = get247ChannelIds(guildId)
        if (pair) {
          this.scheduleRejoin(client, guildId, 'voiceStateUpdate')
        }

        return
      }

      return
    }

    if (player) {
      void this.checkActivity(client, guildId, player)
    }
  }

  scheduleRejoin(
    client: UsingClient,
    guildId: string,
    source: RecoverySource = 'retry',
    minimumDelay = 0
  ) {
    if (!gatewayHealthy || startupRecoveryPending) {
      return
    }

    if (this.retryBackoff.count(guildId) >= MAX_REJOIN_FAILURES) {
      return
    }

    const blockedChannelId = this.blockedVoiceChannels.get(guildId)
    if (blockedChannelId) {
      const voiceChannelId = get247ChannelIds(guildId)?.voiceChannelId
      if (voiceChannelId === blockedChannelId) {
        return
      }

      this.blockedVoiceChannels.delete(guildId)
    }

    const retryDelay = this.retryBackoff.getDelay(guildId)

    this.clearTimeout(guildId)
    const now = Date.now()
    const dueAt = Math.max(
      now + retryDelay,
      now + minimumDelay,
      this.nextRejoinAt
    )
    const delay = dueAt - now
    const existingJob = this.recoveryJobs.get(guildId)

    if (existingJob) {
      existingJob.client = client
      existingJob.source = source
      if (existingJob.dueAt <= dueAt) {
        return
      }
      clearTimeout(existingJob.timer)
    }

    this.nextRejoinAt = dueAt + BULK_REJOIN_STAGGER

    const timer = unrefTimeout(() => this.runRecovery(guildId, timer), delay)
    this.recoveryJobs.set(guildId, { client, dueAt, source, timer })
  }

  private async runRecovery(guildId: string, timer: TimerLike) {
    const job = this.recoveryJobs.get(guildId)
    if (!job || job.timer !== timer) {
      return
    }

    this.recoveryJobs.delete(guildId)
    if (!gatewayHealthy) {
      return
    }

    if (this.rejoiningGuilds.has(guildId)) {
      this.scheduleRejoin(job.client, guildId, job.source, REJOIN_DELAY)

      return
    }

    const remainingDelay = this.nextRejoinStartAt - Date.now()
    if (remainingDelay > 0) {
      this.scheduleRejoin(job.client, guildId, job.source, remainingDelay)

      return
    }

    this.nextRejoinStartAt = Date.now() + BULK_REJOIN_STAGGER

    this.rejoiningGuilds.add(guildId)

    let outcome: RejoinOutcome

    try {
      outcome = await this.rejoinChannel(job.client, guildId)
    } catch (error) {
      job.client.logger.warn(
        `[VoiceManager] Unexpected recovery error for ${guildId}:`,
        error
      )
      outcome = 'retry'
    } finally {
      this.rejoiningGuilds.delete(guildId)
    }

    const attempt = this.retryBackoff.count(guildId) + 1
    if (outcome === 'retry' || attempt > 1) {
      job.client.logger.info(
        `[VoiceManager] rejoin ${job.source} ${guildId}: ${outcome} (attempt ${attempt})`
      )
    }

    if (outcome === 'connected') {
      this.retryBackoff.reset(guildId)
    } else if (outcome === 'retry') {
      this.cancelRecovery(guildId)
      this.retryBackoff.recordFailure(guildId)
      if (this.retryBackoff.count(guildId) === MAX_REJOIN_FAILURES) {
        job.client.logger.warn(
          `[VoiceManager] Stopped automatic recovery for ${guildId} after ${MAX_REJOIN_FAILURES} failures. Toggle /247 off and on to retry. Saved settings are unchanged.`
        )
      }

      this.scheduleRejoin(job.client, guildId, 'retry')
    }
  }

  private blockChannel(guildId: string, channelId: string) {
    this.blockedVoiceChannels.set(guildId, channelId)
    this.cancelRecovery(guildId)
  }

  private async checkVoiceChannel(
    client: UsingClient,
    guild: VoiceGuild,
    guildId: string,
    channelId: string
  ): Promise<'retry' | 'noop' | null> {
    try {
      if (await getVoiceChannel(guild, channelId, true)) {
        return null
      }
    } catch (error) {
      const code = extractDiscordApiCode(error)
      if (code === 10003) {
        await disableTwentyFourSevenForUnknownChannel(
          client,
          guildId,
          channelId
        )

        return get247ChannelIds(guildId) ? 'retry' : 'noop'
      }

      const outcome = code === 50001 || code === 50013 ? 'noop' : 'retry'
      if (outcome === 'noop') {
        this.blockChannel(guildId, channelId)
      }

      const reason =
        code === null
          ? String(error instanceof Error ? error.message : error)
          : `Discord ${code}`
      const action =
        outcome === 'retry'
          ? 'Will retry.'
          : 'Automatic retries stopped; check the saved channel and bot permissions, then toggle /247 off and on to save a valid channel.'
      client.logger.warn(
        `[VoiceManager] Failed to fetch voice channel ${channelId} for ${guildId}: ${reason}. ${action} Keeping 24/7 settings.`
      )

      return outcome
    }

    this.blockChannel(guildId, channelId)
    client.logger.warn(
      `[VoiceManager] Voice channel ${channelId} for ${guildId} has an unsupported type. Automatic retries stopped; toggle /247 off and on in a voice channel. Keeping 24/7 settings.`
    )

    return 'noop'
  }

  async rejoinChannel(
    client: UsingClient,
    guildId: string
  ): Promise<RejoinOutcome> {
    if (
      !isTwentyFourSevenEnabled(guildId) ||
      !client.aqua.leastUsedNodes.length
    ) {
      return 'noop'
    }

    const pair = get247ChannelIds(guildId)
    if (!pair) {
      return 'noop'
    }

    const players = client.aqua.players
    const existing = players.get(guildId)

    if (isPlayerConnectedToChannel(existing, pair.voiceChannelId)) {
      return 'connected'
    }

    if (isPlayerRecovering(existing)) {
      client.logger.warn(
        `[VoiceManager] recovery blocked ${guildId}: Aqualink recovering`
      )

      return 'retry'
    }

    const guild = await fetchGuild(this.guildCache, client, guildId)
    if (!guild) {
      if (!isTwentyFourSevenEnabled(guildId)) {
        this.cancelRecovery(guildId)
        this.retryBackoff.reset(guildId)

        return 'noop'
      }
      client.logger.warn(
        `[VoiceManager] recovery blocked ${guildId}: guild lookup failed`
      )

      return 'retry'
    }

    const { voiceChannelId } = pair
    const blocked = await this.checkVoiceChannel(
      client,
      guild,
      guildId,
      voiceChannelId
    )
    if (blocked) {
      return blocked
    }

    const textChannelId = await usableTextChannel(
      client,
      guild,
      guildId,
      pair.textChannelId
    )

    // Channel lookups yield; another task may have restored or replaced the player.
    const savedChannels = get247ChannelIds(guildId)
    if (!savedChannels) {
      return 'noop'
    }

    if (savedChannels.voiceChannelId !== pair.voiceChannelId) {
      return 'retry'
    }

    return this.connectSavedPlayer(
      client,
      guildId,
      voiceChannelId,
      textChannelId
    )
  }

  private async connectSavedPlayer(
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

    const confirmed = await this.confirmVoiceConnection(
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
  async confirmVoiceConnection(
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

  scheduleDestroy(client: UsingClient, player: Player) {
    if (!player.guildId) {
      return
    }

    const guildId = player.guildId
    // 24/7 players are exempt from the idle destroy below, so don't let
    // an empty-channel reading cancel their queued rejoin either.
    if (isTwentyFourSevenEnabled(guildId)) {
      return
    }

    this.cancelRecovery(guildId)
    this.setTimeout(
      guildId,
      async () => {
        const players = client.aqua.players
        const current = players.get(guildId)
        if (!current || current.playing || isTwentyFourSevenEnabled(guildId)) {
          return
        }

        if (current.textChannel) {
          const embed = new Embed()
            .setColor(0x100e09)
            .setDescription(
              'No song added in 10 minutes, disconnecting...\nUse `/247` to keep the bot in VC.'
            )
            .setFooter({ text: 'Automatically destroying player' })

          try {
            const msg = await client.messages.write(current.textChannel, {
              embeds: [embed]
            })
            if (msg?.id) {
              this.setTimeout(
                `msg_${msg.id}`,
                () => deleteIdleMessage(msg, guildId),
                10000
              )
            }
          } catch {}
        }

        void current.destroy()
      },
      NO_SONG_TIMEOUT
    )
  }

  async checkActivity(client: UsingClient, guildId: string, player: Player) {
    const voiceId = player.voiceChannel
    if (!voiceId) {
      return
    }

    const guild = await fetchGuild(this.guildCache, client, guildId)
    if (!guild) {
      return
    }

    const voiceChannel = await getVoiceChannel(guild, voiceId).catch(() => null)
    if (!voiceChannel) {
      return
    }

    let humanCount = humanCountCache.get(voiceId)
    if (humanCount === undefined) {
      const members = await voiceChannel.members().catch(() => null)
      if (!members) {
        return
      }
      humanCount = members.filter((member) => !member.user.bot).length
      humanCountCache.set(voiceId, humanCount)
    }

    if (humanCount === 0) {
      this.scheduleDestroy(client, player)
    } else {
      this.clearTimeout(guildId)
    }
  }

  requestBulkRecovery(client: UsingClient, source: RecoverySweepSource) {
    if (startupRecoveryPending) {
      client.logger.info(
        '[VoiceManager] recovery waits for saved playback to load.'
      )

      return
    }

    if (!gatewayHealthy) {
      return
    }

    if (!client.aqua.initiated || !client.aqua.leastUsedNodes.length) {
      return
    }

    const now = Date.now()
    if (now - this.lastBulkRecoveryAt < BULK_REJOIN_DEDUPE_WINDOW) {
      return
    }

    this.lastBulkRecoveryAt = now

    const settingsList = getAll247Settings()
    if (!settingsList.length) {
      return
    }

    const players = client.aqua.players
    let scheduled = 0
    let alreadyConnected = 0
    let ownedByAqualink = 0

    for (const settings of settingsList) {
      const player = players.get(settings.guildId)

      if (isPlayerConnectedToChannel(player, settings.voiceChannelId)) {
        this.cancelRecovery(settings.guildId)
        this.retryBackoff.reset(settings.guildId)
        if (source === 'startup') {
          void update247Nickname(client, settings.guildId)
        }
        alreadyConnected++
        continue
      }

      if (isPlayerRecovering(player)) {
        ownedByAqualink++
        continue
      }

      this.scheduleRejoin(
        client,
        settings.guildId,
        source,
        REJOIN_DELAY +
          scheduled * BULK_REJOIN_STAGGER +
          Math.random() * BULK_REJOIN_STAGGER
      )
      scheduled++
    }

    client.logger.info(
      `[VoiceManager] ${source}: ${alreadyConnected} already connected, ${ownedByAqualink} recovering in Aqualink, ${scheduled} queued.`
    )
  }

  cleanup() {
    for (const timer of this.timeouts.values()) {
      clearTimeout(timer)
    }

    this.cancelAllRecovery()
    clearInterval(this.cleanupTimer)
    this.timeouts.clear()
    this.blockedVoiceChannels.clear()
    this.rejoiningGuilds.clear()
    this.guildCache.clear()
    this.retryBackoff.cleanup()
  }
}

export const manager = new VoiceManager()

let gatewayHealthy = false
// Saved playback is restored before any 24/7 rejoin is queued.
let startupRecoveryPending = true

export const isVoiceGatewayHealthy = () => gatewayHealthy

export const setVoiceGatewayHealthy = (healthy: boolean) => {
  gatewayHealthy = healthy
  if (!healthy) {
    manager.cancelAllRecovery()
  }
}

export const setStartupRecoveryPending = (running: boolean) => {
  startupRecoveryPending = running
  // Keep queued joins from racing saved-player restoration.
  if (running) {
    manager.cancelAllRecovery()
  }
}

/** Reset the rejoin circuit breaker for a guild. Call when 24/7 is re-enabled. */
export const resetRejoinBreaker = (guildId: string) => {
  manager.retryBackoff.reset(guildId)
  manager.blockedVoiceChannels.delete(guildId)
}

export const disableTwentyFourSevenForUnknownChannel = async (
  client: UsingClient,
  guildId: string,
  voiceChannelId: string
) => {
  if (get247ChannelIds(guildId)?.voiceChannelId !== voiceChannelId) {
    return
  }
  updateGuildSettingsSync(guildId, {
    twentyFourSevenEnabled: false,
    voiceChannelId: null,
    textChannelId: null,
    last247DisableReason: 'unknown_voice_channel'
  })
  manager.cancelRecovery(guildId)
  resetRejoinBreaker(guildId)
  client.logger.info(
    `[24/7] Disabled 24/7 for ${guildId}: saved voice channel ${voiceChannelId} is unknown (Discord 10003). Cleared saved channel IDs.`
  )

  try {
    const member = await client.members.fetch(guildId, client.botId, true)
    const nickname = member.nick
    if (nickname?.includes('[24/7]')) {
      await member.edit({ nick: nickname.replace(/ ?\[24\/7\]/, '') })
    }
  } catch (error) {
    client.logger.warn(
      `[24/7] Disabled 24/7 for ${guildId}, but could not remove the nickname suffix: ${extractDiscordApiCode(error) ?? (error instanceof Error ? error.message : String(error))}`
    )
  }
}

/** Invalidate cached guild data after 24/7 settings change. */
export const refresh247Cache = () => {
  manager.guildCache.clear()
}

/** Request one deduplicated, globally staggered 24/7 recovery sweep. */
export const requestTwentyFourSevenRecovery = (
  client: UsingClient,
  source: RecoverySweepSource
) => {
  const gateway = client.gateway
  if (
    gateway.size === 0 ||
    gateway.size !== gateway.shardEnd - gateway.shardStart
  ) {
    return
  }

  for (const shard of gateway.values()) {
    if (!shard.isOpen || !shard.isReady) {
      return
    }
  }
  setVoiceGatewayHealthy(true)
  manager.requestBulkRecovery(client, source)
}

/** Register VoiceManager event handlers on client. */
export const registerVoiceManager = (client: UsingClient) => {
  manager.register(client)
  if (!cleanupHooksAdded) {
    cleanupHooksAdded = true
    const cleanup = () => manager.cleanup()
    process.once('exit', cleanup)
    process.once('SIGTERM', cleanup)
    process.once('SIGINT', cleanup)
  }
}

let cleanupHooksAdded = false
