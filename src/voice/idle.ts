import { Embed, type UsingClient } from 'seyfert'
import {
  cleanupKaraokeSession,
  hasKaraokeSession
} from '../commands/lyrics/karaoke.ts'
import { isTwentyFourSevenEnabled } from '../storage/guildSettings.ts'

export async function disconnectIdlePlayer(
  client: UsingClient,
  guildId: string
) {
  const current = client.aqua.players.get(guildId)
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
        setTimeout(() => {
          if (hasKaraokeSession(guildId)) {
            cleanupKaraokeSession(guildId)
          }
          void msg.delete().catch(() => {})
        }, 10000).unref()
      }
    } catch {}
  }

  void current.destroy()
}
