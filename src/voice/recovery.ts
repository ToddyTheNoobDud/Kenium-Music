import type { Node, Player } from 'aqualink'
import type { UsingClient } from 'seyfert'
import {
  get247ChannelIds,
  getAll247Settings,
  isTwentyFourSevenEnabled,
  updateGuildSettingsSync
} from '../storage/guildSettings.ts'
import { MAX_REJOIN_FAILURES, RejoinBackoff } from './backoff.ts'
import { update247Nickname } from './channels.ts'
import { disconnectIdlePlayer } from './idle.ts'
import {
  isPlayerConnectedToChannel,
  isPlayerRecovering,
  playersRestoring,
  type RejoinOutcome
} from './lifecycle.ts'
import { rejoinSavedChannel } from './rejoin.ts'

const NO_SONG_TIMEOUT = 600000

// At most 80 starts per minute, leaving gateway capacity for other traffic.
const REJOIN_INTERVAL_MS = 750
const MAX_CONCURRENT_REJOINS = 8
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
  private nextRejoinStartAt = 0
  private nextRejoin?: { guildId: string; timer: TimerLike; startAt: number }

  cancelIdle(guildId: string) {
    clearTimeout(this.idleTimers.get(guildId))
    this.idleTimers.delete(guildId)
  }

  cancelRecovery(guildId: string) {
    this.recoveryJobs.delete(guildId)

    if (this.nextRejoin?.guildId === guildId) {
      clearTimeout(this.nextRejoin.timer)
      this.nextRejoin = undefined
      this.scheduleNextRejoin()
    }
  }

  cancelAllRecovery() {
    this.lastBulkRecoveryAt = 0
    this.nextRejoinStartAt = 0
    clearTimeout(this.nextRejoin?.timer)
    this.nextRejoin = undefined
    this.recoveryJobs.clear()

    for (const timer of this.pendingVoiceUpdates.values()) {
      clearTimeout(timer)
    }

    this.pendingVoiceUpdates.clear()
  }

  register(client: UsingClient) {
    const aqua = client.aqua

    aqua.on('nodeDisconnect', (node) => this.onNodeDisconnect(client, node))
    aqua.on('nodeReady', (node, payload) =>
      this.onNodeReady(client, node, payload.resumed)
    )
    aqua.on('playerReconnected', (player) =>
      this.finishRestoration(client, player, 'connected')
    )
    aqua.on('reconnectionFailed', (player) =>
      this.finishRestoration(client, player, 'failed')
    )
    aqua.on('playerDestroy', (player) => this.onPlayerDestroy(client, player))
    aqua.on('socketClosed', (player, payload) =>
      this.onSocketClosed(client, player, payload?.code)
    )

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
  }

  private onNodeDisconnect(client: UsingClient, node: Node) {
    if (!client.aqua.leastUsedNodes.length) {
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
  }

  private onNodeReady(client: UsingClient, node: Node, resumed = false) {
    // Aqualink restores players itself when the previous session could not resume.
    for (const player of node.players) {
      if (node.autoResume && !resumed) {
        playersRestoring.add(player)
      } else {
        playersRestoring.delete(player)
      }
    }
    requestTwentyFourSevenRecovery(client, 'nodeReady')
  }

  private finishRestoration(
    client: UsingClient,
    player: Player,
    result: 'connected' | 'failed'
  ) {
    playersRestoring.delete(player)
    const { guildId } = player

    if (
      !guildId ||
      player.destroyed ||
      client.aqua.players.get(guildId) !== player
    ) {
      return
    }

    if (result === 'connected') {
      this.cancelRecovery(guildId)
      this.retryBackoff.reset(guildId)

      return
    }

    player.connected = false

    if (isTwentyFourSevenEnabled(guildId)) {
      this.scheduleRejoin(client, guildId, 'nodeReady')
    }
  }

  private onPlayerDestroy(client: UsingClient, player: Player) {
    const { guildId } = player

    if (!guildId) {
      return
    }

    playersRestoring.delete(player)
    this.cancelIdle(guildId)

    if (isTwentyFourSevenEnabled(guildId)) {
      this.scheduleRejoin(client, guildId, 'playerDestroy')
    }
  }

  private onSocketClosed(client: UsingClient, player: Player, code?: number) {
    // 4014 can accompany a channel move. Wait for the Gateway update.
    if (code === undefined || ![1001, 1006, 4015, 4022, 5001].includes(code)) {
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
  }

  scheduleRejoin(
    client: UsingClient,
    guildId: string,
    source: RecoverySource = 'retry'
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

    this.cancelIdle(guildId)
    const existing = this.recoveryJobs.get(guildId)
    const eligibleAt = Date.now() + this.retryBackoff.getDelay(guildId)
    const dueAt = existing ? Math.min(existing.dueAt, eligibleAt) : eligibleAt
    this.recoveryJobs.set(guildId, { client, source, dueAt })

    if (!this.nextRejoin || dueAt < this.nextRejoin.startAt) {
      this.scheduleNextRejoin()
    }
  }

  private scheduleNextRejoin() {
    if (this.rejoiningGuilds.size >= MAX_CONCURRENT_REJOINS) {
      return
    }

    // Backoff belongs to one guild. Equal deadlines keep insertion order.
    let guildId: string | undefined
    let earliest = Infinity

    for (const [id, job] of this.recoveryJobs) {
      if (job.dueAt < earliest) {
        guildId = id
        earliest = job.dueAt
      }
    }

    if (!guildId) {
      return
    }

    const startAt = Math.max(earliest, this.nextRejoinStartAt)

    if (this.nextRejoin && this.nextRejoin.startAt <= startAt) {
      return
    }

    clearTimeout(this.nextRejoin?.timer)
    const timer = unrefTimeout(
      () => this.runRecovery(guildId, timer),
      Math.max(0, startAt - Date.now())
    )
    this.nextRejoin = { guildId, timer, startAt }
  }

  private async runRecovery(guildId: string, timer: TimerLike) {
    const job = this.recoveryJobs.get(guildId)

    if (!job || this.nextRejoin?.timer !== timer) {
      return
    }

    this.nextRejoin = undefined
    this.recoveryJobs.delete(guildId)

    if (!gatewayHealthy) {
      return
    }

    if (this.rejoiningGuilds.has(guildId)) {
      this.scheduleRejoin(job.client, guildId, job.source)
      this.scheduleNextRejoin()

      return
    }

    this.nextRejoinStartAt = Date.now() + REJOIN_INTERVAL_MS
    this.rejoiningGuilds.add(guildId)
    this.scheduleNextRejoin()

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

      if (!this.nextRejoin) {
        this.scheduleNextRejoin()
      }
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

  async rejoinChannel(
    client: UsingClient,
    guildId: string
  ): Promise<RejoinOutcome> {
    const channels = get247ChannelIds(guildId)

    if (!channels || !client.aqua.leastUsedNodes.length) {
      return 'noop'
    }

    const outcome = await rejoinSavedChannel(client, guildId, channels)

    switch (outcome) {
      case 'disabled':
        this.cancelRecovery(guildId)
        this.retryBackoff.reset(guildId)

        return 'noop'
      case 'blocked':
        this.blockedVoiceChannels.set(guildId, channels.voiceChannelId)
        this.cancelRecovery(guildId)

        return 'noop'
      case 'unknown-channel':
        await disableTwentyFourSevenForUnknownChannel(
          client,
          guildId,
          channels.voiceChannelId
        )

        return get247ChannelIds(guildId) ? 'retry' : 'noop'
      default:
        return outcome
    }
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

      this.scheduleRejoin(client, settings.guildId, source)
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
