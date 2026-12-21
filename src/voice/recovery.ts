import type { Player } from 'aqualink'
import type { UsingClient } from 'seyfert'
import { extractDiscordApiCode } from '../shared/errorGuard.ts'
import {
  get247ChannelIds,
  getAll247Settings,
  isTwentyFourSevenEnabled,
  updateGuildSettingsSync
} from '../storage/guildSettings.ts'
import { MAX_REJOIN_FAILURES, REJOIN_DELAY, RejoinBackoff } from './backoff.ts'
import {
  fetchGuild,
  getVoiceChannel,
  update247Nickname,
  usableTextChannel,
  type VoiceGuild
} from './channels.ts'
import { disconnectIdlePlayer } from './idle.ts'
import {
  connectSavedPlayer,
  isPlayerConnectedToChannel,
  isPlayerRecovering,
  playersRestoring,
  type RejoinOutcome
} from './lifecycle.ts'

const NO_SONG_TIMEOUT = 600000

const BULK_REJOIN_STAGGER = 2500
const BULK_REJOIN_DEDUPE_WINDOW = 15000
const CLEANUP_INTERVAL = 300000
const DEBOUNCE_DELAY = 50

type TimerLike = ReturnType<typeof setTimeout>
type RecoverySweepSource =
  'startup' | 'gatewayReconnect' | 'gatewayResumed' | 'nodeReady'
type RecoverySource =
  | RecoverySweepSource
  | 'playerDestroy'
  | 'socketClosed'
  | 'voiceStateUpdate'
  | 'retry'

function unrefTimeout(callback: () => void, delay: number) {
  const timer = setTimeout(callback, delay)
  timer.unref()

  return timer
}

function debounce(
  timers: Map<string, TimerLike>,
  guildId: string,
  delay: number,
  run: () => void
) {
  clearTimeout(timers.get(guildId))
  const timer = unrefTimeout(() => {
    timers.delete(guildId)
    run()
  }, delay)
  timers.set(guildId, timer)
}

type RecoveryJob = {
  client: UsingClient
  dueAt: number
  source: RecoverySource
  timer: TimerLike
}

class VoiceManager {
  idleTimers = new Map<string, TimerLike>()
  recoveryJobs = new Map<string, RecoveryJob>()
  blockedVoiceChannels = new Map<string, string>()
  rejoiningGuilds = new Set<string>()
  pendingVoiceUpdates = new Map<string, TimerLike>()
  retryBackoff = new RejoinBackoff()

  cleanupTimer = setInterval(
    () => this.retryBackoff.cleanup(),
    CLEANUP_INTERVAL
  ).unref()
  lastBulkRecoveryAt = 0
  nextRejoinAt = 0
  nextRejoinStartAt = 0

  cancelIdle(guildId: string) {
    clearTimeout(this.idleTimers.get(guildId))
    this.idleTimers.delete(guildId)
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
    const aqua = client.aqua

    aqua.on('nodeDisconnect', (node) => {
      if (!aqua.leastUsedNodes.length) {
        this.cancelAllRecovery()
      }

      for (const player of node.players) {
        if (player.guildId) {
          this.cancelRecovery(player.guildId)
        }
        if (node.autoResume) {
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
    const finishRestoration = (player: Player) => {
      playersRestoring.delete(player)
      const { guildId } = player
      if (
        guildId &&
        !player.destroyed &&
        aqua.players.get(guildId) === player
      ) {
        return guildId
      }
    }
    aqua.on('playerReconnected', (player) => {
      const guildId = finishRestoration(player)
      if (!guildId) {
        return
      }
      this.cancelRecovery(guildId)
      this.retryBackoff.reset(guildId)
    })
    aqua.on('reconnectionFailed', (player) => {
      const guildId = finishRestoration(player)
      if (!guildId) {
        return
      }
      player.connected = false
      if (isTwentyFourSevenEnabled(guildId)) {
        this.scheduleRejoin(client, guildId, 'nodeReady')
      }
    })

    aqua.on('trackStart', ({ guildId }) => {
      if (!guildId) {
        return
      }
      this.cancelIdle(guildId)
      this.cancelRecovery(guildId)
    })
    aqua.on('queueEnd', ({ guildId }) => {
      if (guildId) {
        this.scheduleDestroy(client, guildId)
      }
    })
    aqua.on('playerDestroy', (player) => {
      const { guildId } = player
      if (!guildId) {
        return
      }
      playersRestoring.delete(player)
      this.cancelIdle(guildId)
      if (isTwentyFourSevenEnabled(guildId)) {
        this.scheduleRejoin(client, guildId, 'playerDestroy')
      }
    })
    aqua.on('socketClosed', (player, payload) => {
      // 4014 can accompany a channel move. Wait for the Gateway update.
      const code = payload?.code
      if (
        code === undefined ||
        ![1001, 1006, 4015, 4022, 5001].includes(code)
      ) {
        return
      }
      const { guildId } = player
      if (
        guildId &&
        isTwentyFourSevenEnabled(guildId) &&
        !isPlayerRecovering(player)
      ) {
        this.scheduleRejoin(client, guildId, 'socketClosed')
      }
    })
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

    this.cancelIdle(guildId)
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
    const pair = get247ChannelIds(guildId)
    if (!pair || !client.aqua.leastUsedNodes.length) {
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

    const guild = await fetchGuild(client, guildId)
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

    return connectSavedPlayer(client, guildId, voiceChannelId, textChannelId)
  }

  scheduleDestroy(client: UsingClient, guildId: string) {
    // 24/7 players are exempt from the idle destroy below, so don't let
    // an empty-channel reading cancel their queued rejoin either.
    if (isTwentyFourSevenEnabled(guildId)) {
      return
    }

    this.cancelRecovery(guildId)
    debounce(this.idleTimers, guildId, NO_SONG_TIMEOUT, () =>
      disconnectIdlePlayer(client, guildId)
    )
  }

  scheduleActivityCheck(client: UsingClient, guildId: string) {
    debounce(this.pendingVoiceUpdates, guildId, DEBOUNCE_DELAY, () =>
      this.checkActivity(client, guildId)
    )
  }

  async checkActivity(client: UsingClient, guildId: string) {
    const player = client.aqua.players.get(guildId)
    const voiceId = player?.voiceChannel
    if (!player || !voiceId) {
      return
    }
    const channel = await client.channels.fetch(voiceId).catch(() => null)
    if (!channel || !(channel.isVoice() || channel.isStage())) {
      return
    }
    const members = await channel.members().catch(() => null)
    if (
      !members ||
      client.aqua.players.get(guildId) !== player ||
      player.voiceChannel !== voiceId
    ) {
      return
    }
    if (members.some((member) => !member.user.bot)) {
      this.cancelIdle(guildId)
    } else {
      this.scheduleDestroy(client, guildId)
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
    for (const timer of this.idleTimers.values()) {
      clearTimeout(timer)
    }

    this.cancelAllRecovery()
    clearInterval(this.cleanupTimer)
    this.idleTimers.clear()
    this.blockedVoiceChannels.clear()
    this.rejoiningGuilds.clear()
    this.retryBackoff.cleanup()
  }
}

export const manager = new VoiceManager()

let gatewayHealthy = false
// Saved playback is restored before any 24/7 rejoin is queued.
let startupRecoveryPending = true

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

  await update247Nickname(client, guildId, false)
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
