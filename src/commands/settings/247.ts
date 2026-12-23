import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { authorizeVoiceChannel } from '../../playback/playback.ts'
import { createPlayerConnection } from '../../playback/player.ts'
import { EMBED_COLOR } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { getMemberVoiceState, safeDefer } from '../../shared/interactions.ts'
import {
  getGuildSettings,
  updateGuildSettingsSync
} from '../../storage/guildSettings.ts'
import { update247Nickname } from '../../voice/channels.ts'
import { resetRejoinBreaker } from '../../voice/recovery.ts'

class TwentyFourSevenCommand extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      const guildId = ctx.guildId

      if (!guildId) {
        return
      }

      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)

      if (!(await safeDefer(ctx, true))) {
        return
      }

      const channelId = (await getMemberVoiceState(ctx))?.channelId
      const player = ctx.client.aqua.players.get(guildId)

      if (!channelId || !authorizeVoiceChannel(guildId, channelId, player).ok) {
        await ctx.editOrReply({
          content: channelId ? t.errors.sameVoice : t.player.noVoiceChannel,
          flags: 64
        })

        return
      }

      const newEnabled = !getGuildSettings(guildId).twentyFourSevenEnabled
      const voiceChannelId = newEnabled ? channelId : null

      if (newEnabled && !player) {
        await createPlayerConnection(ctx.client, {
          guildId,
          voiceChannel: channelId,
          textChannel: ctx.channelId
        })
      }

      updateGuildSettingsSync(guildId, {
        twentyFourSevenEnabled: newEnabled,
        voiceChannelId,
        textChannelId: newEnabled ? ctx.channelId : null
      })

      if (newEnabled) {
        resetRejoinBreaker(guildId)
      }

      void update247Nickname(ctx.client, guildId, newEnabled)

      const embed = new Embed()
        .setTitle(t.mode247.title)
        .setDescription(newEnabled ? t.mode247.enabled : t.mode247.disabled)
        .setColor(EMBED_COLOR)
        .setTimestamp()

      if (newEnabled && voiceChannelId) {
        embed.addFields({
          name: t.playlist.play.channel,
          value: `<#${voiceChannelId}>`,
          inline: true
        })
      }

      await ctx.editOrReply({ embeds: [embed], flags: 64 })
    } catch (err: unknown) {
      if (isExpiredInteraction(err)) {
        return
      }

      console.error('247 command error:', err)
    }
  }
}

export default defineCommand(
  TwentyFourSevenCommand,
  Declare({
    name: '247',
    description: English.commands['247']
  }),
  LocalesT(undefined, 'commands.247'),
  Cooldown.user(60000, { uses: 2 }),
  Middlewares(['cooldown', 'checkVoice'])
)
