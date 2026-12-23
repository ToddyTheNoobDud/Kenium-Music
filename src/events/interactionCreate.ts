import { createEvent } from 'seyfert'
import { handlePlayerInteraction } from '../playback/controls.ts'
import { handlePlaylistInteraction } from '../playlists/controls.ts'
import { classifyInteractionId } from '../playlists/interactions.ts'
import { getContextLanguage } from '../shared/i18n.ts'
import { replyToControl, safeDefer } from '../shared/interactions.ts'

export default createEvent({
  data: { name: 'interactionCreate' },
  run: async (interaction, client): Promise<void> => {
    if (!interaction.isButton() && !interaction.isStringSelectMenu()) {
      return
    }

    const control = classifyInteractionId(interaction.customId)

    if (control.kind === 'ignore') {
      return
    }

    const t = client.t(getContextLanguage(interaction)).get()

    switch (control.kind) {
      case 'playlist':
      case 'playlist-select':
        return handlePlaylistInteraction(interaction, client, control, t)
      case 'player':
        return handlePlayerInteraction(interaction, client, t)
      case 'unknown':
        if (!(await safeDefer(interaction, 64))) {
          return
        }

        return replyToControl(interaction, `❌ ${t.errors.notFound}`)
    }
  }
})
