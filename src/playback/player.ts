import { Aqua, type Player } from 'aqualink'
import type { AquaClientLike } from '../shared/helperTypes.ts'

// Aqualink's node-restart loop calls restorePlayer without a pacing option.
export class AquaManager extends Aqua {
  private pendingRestoration: Promise<void> = Promise.resolve()
  private nextRestorationAt = 0

  override restorePlayer(player: Player): Promise<void> {
    const node = player.node
    const sessionId = node.sessionId
    const restoration = this.pendingRestoration.then(async () => {
      const delay = this.nextRestorationAt - Date.now()

      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay))
      }

      if (
        !node.isUsable ||
        node.sessionId !== sessionId ||
        player.node !== node ||
        player.destroyed ||
        !player.guildId ||
        this.players.get(player.guildId) !== player
      ) {
        throw new Error(
          'Player restoration was cancelled after its node or player changed.'
        )
      }

      this.nextRestorationAt = Date.now() + 2500
      await super.restorePlayer(player)
    })
    this.pendingRestoration = restoration.catch(() => {})

    return restoration
  }
}

type PlayerConnectionOptions = {
  guildId: string
  voiceChannel: string
  textChannel?: string | null
}

export const createPlayerConnection = async (
  client: AquaClientLike,
  { guildId, voiceChannel, textChannel }: PlayerConnectionOptions
) => {
  return client.aqua.createConnection({
    guildId,
    voiceChannel,
    deaf: true,
    defaultVolume: 65,
    ...(textChannel ? { textChannel } : {})
  })
}

export const getOrCreatePlayer = async (
  client: AquaClientLike,
  options: PlayerConnectionOptions
) => {
  const player = client.aqua.players.get(options.guildId)

  if (player && !player.destroyed) {
    if (
      options.voiceChannel &&
      (player.connected === false ||
        player.voiceChannel !== options.voiceChannel)
    ) {
      await player.connect({
        guildId: options.guildId,
        voiceChannel: options.voiceChannel,
        ...(options.textChannel ? { textChannel: options.textChannel } : {})
      })
    }

    if (options.textChannel && player.textChannel !== options.textChannel) {
      player.textChannel = options.textChannel
    }

    return player
  }

  return createPlayerConnection(client, options)
}
