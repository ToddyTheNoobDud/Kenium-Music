import { Cooldown } from '@slipher/cooldown'
import {
  type CommandContext,
  createBooleanOption,
  createStringOption,
  Declare,
  LocalesT,
  Middlewares,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { suggestPlaylists } from '../../playlists/autocomplete.ts'
import { createEmbed, editError, writeError } from '../../playlists/embed.ts'
import {
  playbackTracks,
  startPlaylistPlayback
} from '../../playlists/playback.ts'
import { ICONS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { getMemberVoiceState, safeDefer } from '../../shared/interactions.ts'
import { formatDuration } from '../../shared/format.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: suggestPlaylists
  }),
  shuffle: createBooleanOption({
    description: English.playlist.view.shuffle,
    locales: { description: 'playlist.view.shuffle' },
    required: false
  })
}

class PlayCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, shuffle = false } = ctx.options

    const lang = getContextTranslations(ctx)
    const translations = lang.playlist.play

    const playlistDb = getPlaylistsCollection().findOne(
      {
        userId: ctx.author.id,
        name: playlistName
      },
      {
        fields: ['_id', 'totalDuration']
      }
    )

    if (!playlistDb) {
      return writeError(
        ctx,
        lang.playlist.notFound,
        lang.playlist.notFoundDesc.replace('{name}', playlistName)
      )
    }

    const dbTracks = playbackTracks(playlistDb._id)

    if (dbTracks.length === 0) {
      return writeError(ctx, translations.empty, translations.emptyDesc)
    }

    if (!(await safeDefer(ctx, true))) {
      return
    }

    const voiceState = await getMemberVoiceState(ctx)

    if (!voiceState?.channelId) {
      return editError(
        ctx,
        translations.noVoiceChannel,
        translations.noVoiceChannelDesc
      )
    }

    try {
      const result = await startPlaylistPlayback(ctx.client, {
        guildId: ctx.guildId as string,
        voiceChannel: voiceState.channelId,
        textChannel: ctx.channelId,
        playlistId: playlistDb._id,
        tracks: dbTracks,
        requester: ctx.interaction.user,
        shuffle
      })

      if (result.status === 'wrong-channel') {
        return editError(ctx, translations.playFailed, lang.errors.sameVoice)
      }

      if (result.status === 'join-failed') {
        return editError(
          ctx,
          translations.playFailed,
          lang.search.failedToJoinVoice
        )
      }

      if (result.status === 'full') {
        return editError(ctx, lang.queue.title, lang.errors.limit)
      }

      if (result.status === 'cancelled') {
        return editError(ctx, translations.playlist, lang.errors.cancelled)
      }

      if (result.status === 'failed') {
        return editError(
          ctx,
          translations.loadFailed,
          translations.loadFailedDesc
        )
      }

      const { accepted, queueSize, pending } = result
      const total = dbTracks.length
      const notes: string[] = []

      if (pending > 0) {
        notes.push(lang.playlist.more)
      }

      if (accepted < total) {
        notes.push(
          lang.errors.limit +
            ' ' +
            lang.queue.omitted.replace('{count}', String(total - accepted))
        )
      }

      return ctx.editOrReply({
        embeds: [
          createEmbed(
            'success',
            shuffle ? translations.shuffling : translations.playing,
            notes.length > 0 ? `\n\n${notes.join('\n')}` : null,
            [
              {
                name: `${ICONS.playlist} ${translations.playlist}`,
                value: `**${playlistName}**`,
                inline: true
              },
              {
                name: `${ICONS.tracks} ${lang.playlist.add.added}`,
                value: `${accepted}/${total}`,
                inline: true
              },
              {
                name: `${ICONS.duration} ${lang.player.duration}`,
                value: formatDuration(playlistDb.totalDuration || 0),
                inline: true
              },
              {
                name: `${ICONS.music} ${translations.channel}`,
                value: voiceState.channelId,
                inline: true
              },
              {
                name: `${ICONS.shuffle} ${translations.mode}`,
                value: shuffle
                  ? translations.shuffled
                  : translations.sequential,
                inline: true
              },
              {
                name: `${ICONS.tracks} ${lang.player.queueSize}`,
                value: String(queueSize),
                inline: true
              }
            ],
            ctx.client.me?.avatarURL()
          )
        ]
      })
    } catch (err) {
      return editError(
        ctx,
        translations.playFailed,
        `${
          translations.playFailedDesc
        }\n\n${err instanceof Error ? err.message : lang.common.unknown}`
      )
    }
  }
}

export const PlayCommand = defineCommand(
  PlayCommandBase,
  Declare({
    name: 'play',
    description: English.playlistCommands.play
  }),
  LocalesT(undefined, 'playlistCommands.play'),
  Options(options),
  Cooldown.user(20000, { uses: 2 }),
  Middlewares(['checkVoice'])
)
