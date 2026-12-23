import { Embed, type UsingClient } from 'seyfert'
import { isTwentyFourSevenEnabled } from '../storage/guildSettings.ts'

export async function disconnectIdlePlayer(
  client: UsingClient,
  guildId: string
) {
  const current = client.aqua.players.get(guildId)

  if (!current) {
    return
  }

  const stillIdle = () =>
    client.aqua.players.get(guildId) === current &&
    !current.destroyed &&
    !current.playing &&
    !current.paused &&
    !isTwentyFourSevenEnabled(guildId)

  if (!stillIdle()) {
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
        setTimeout(() => msg.delete().catch(() => {}), 10000).unref()
      }
    } catch {}

    if (!stillIdle()) {
      return
    }
  }

  try {
    await current.destroy()
  } catch (error) {
    client.logger.warn(`Failed to disconnect idle player in ${guildId}`, error)
  }
}
