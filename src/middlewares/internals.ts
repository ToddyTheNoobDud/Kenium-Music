import { createMiddleware, Embed } from 'seyfert'
import { authorizeVoiceChannel } from '../playback/playback.ts'
import { getContextLanguage } from '../shared/i18n.ts'
import {
  getMemberVoiceState,
  isInteractionExpired
} from '../shared/interactions.ts'

export const checkPlayer = createMiddleware<void>(
  async ({ context, stop, next }) => {
    if (!context.inGuild()) {
      return next()
    }

    const { client } = context

    const player = client.aqua.players.get(context.guildId)

    if (!player) {
      try {
        await context.editOrReply({
          flags: 64,
          embeds: [
            new Embed()
              .setColor(0x100e09)
              .setDescription(
                `**[❌ | ${context.t.get(getContextLanguage(context)).player.noPlayer}](https://discord.com/oauth2/authorize?client_id=1202232935311495209)**`
              )
          ]
        })
      } catch (err) {
        if (!isInteractionExpired(err)) {
          throw err
        }
      }

      return stop()
    }

    next()
  },
  { stage: 'beforeOptions' }
)

export const checkVoice = createMiddleware<void>(
  async ({ context, stop, next }) => {
    const memberVoice = await getMemberVoiceState(context)
    const guildId = context.inGuild() ? context.guildId : null
    const player = guildId
      ? context.client.aqua.players.get(guildId)
      : undefined
    const authorization = authorizeVoiceChannel(
      guildId,
      memberVoice?.channelId,
      player
    )

    if (!authorization.ok) {
      try {
        await context.editOrReply({
          flags: 64,
          embeds: [
            new Embed()
              .setColor(0x100e09)
              .setDescription(
                `**[❌ | ${context.t.get(getContextLanguage(context)).player.noVoiceChannel}](https://discord.com/oauth2/authorize?client_id=1202232935311495209)**`
              )
          ]
        })
      } catch (err) {
        if (!isInteractionExpired(err)) {
          throw err
        }
      }

      return stop()
    }

    next()
  },
  { stage: 'beforeOptions' }
)

export const checkTrack = createMiddleware<void>(
  async ({ context, stop, next }) => {
    if (!context.inGuild()) {
      return next()
    }

    const { client } = context

    const player = client.aqua.players.get(context.guildId)

    if (!player?.current) {
      try {
        await context.editOrReply({
          flags: 64,
          embeds: [
            new Embed()
              .setColor(0x100e09)
              .setDescription(
                `**[❌ | ${context.t.get(getContextLanguage(context)).player.noTrack}](https://discord.com/oauth2/authorize?client_id=1202232935311495209)**`
              )
          ]
        })
      } catch (err) {
        if (!isInteractionExpired(err)) {
          throw err
        }
      }

      return stop()
    }

    next()
  },
  { stage: 'beforeOptions' }
)
