import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  Middlewares
} from 'seyfert'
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
      const settings = getGuildSettings(guildId)
      const newEnabled = !settings.twentyFourSevenEnabled

      let voiceChannelId: string | null = null
      if (!(await safeDefer(ctx, true))) {
        return
      }

      if (newEnabled) {
        const voiceState = await getMemberVoiceState(ctx)
        voiceChannelId = voiceState?.channelId ?? null
        if (!voiceChannelId) {
          await ctx.editOrReply({
            content:
              t.player?.noVoiceChannel ||
              'You must be in a voice channel to use this command.',
            flags: 64
          })

          return
        }
        if (!ctx.client.aqua.players.has(guildId)) {
          await createPlayerConnection(ctx.client, {
            guildId,
            voiceChannel: voiceChannelId,
            textChannel: ctx.channelId
          })
        }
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
        .setTitle(t.mode247?.title || '24/7 Mode')
        .setDescription(
          newEnabled
            ? t.mode247?.enabled ||
                '24/7 mode is enabled. I will stay in your voice channel and keep the player alive when idle.'
            : t.mode247?.disabled ||
                '24/7 mode is disabled. I can disconnect again after the idle timeout.'
        )
        .setColor(EMBED_COLOR)
        .setTimestamp()

      if (newEnabled && voiceChannelId) {
        embed.addFields({
          name: 'Connected Channel',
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
    description:
      'Keep the bot connected and prevent the player from timing out.'
  }),
  Cooldown.user(60000, { uses: 2 }),
  Middlewares(['cooldown', 'checkVoice'])
)
