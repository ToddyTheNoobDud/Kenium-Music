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
import { getQueueLoadState } from '../../playback/playback.ts'
import { getOrCreatePlayer } from '../../playback/player.ts'
import {
  decidePlaylistPlayer,
  registerPendingPlaylistLoads,
  topUpPlaylistBuffer
} from '../../playlists/playback.ts'
import { ICONS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { getMemberVoiceState, safeDefer } from '../../shared/interactions.ts'
import {
  createEmbed,
  formatDuration,
  handlePlaylistAutocomplete,
  shuffleArray
} from '../../shared/utils.ts'
import { getPlaylistsCollection, getPlaylistTracks } from '../../storage/db.ts'

const FIRST_CHUNK_TRACKS = 10

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  }),
  shuffle: createBooleanOption({
    description: English.playlist.view.shuffle,
    locales: { description: 'playlist.view.shuffle' },
    required: false
  })
}

function writeError(ctx: CommandContext, title: string, description: string) {
  return ctx.write({
    embeds: [
      createEmbed('error', title, description, [], ctx.client.me?.avatarURL())
    ],
    flags: 64
  })
}

function editError(ctx: CommandContext, title: string, description: string) {
  return ctx.editOrReply({
    embeds: [
      createEmbed('error', title, description, [], ctx.client.me?.avatarURL())
    ]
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

    const dbTracks = getPlaylistTracks(playlistDb._id, {
      fields: ['uri', 'source', 'identifier', 'title', 'author', 'isrc']
    })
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
      const guildId = ctx.guildId as string
      const existingPlayer = ctx.client.aqua.players.get(guildId)
      const playerDecision = decidePlaylistPlayer(
        existingPlayer,
        voiceState.channelId
      )
      if (playerDecision.action === 'reject') {
        return editError(ctx, translations.playFailed, lang.errors.sameVoice)
      }

      const player =
        existingPlayer && !existingPlayer.destroyed
          ? existingPlayer
          : await getOrCreatePlayer(ctx.client, {
              guildId,
              voiceChannel: voiceState.channelId,
              textChannel: ctx.channelId
            })

      const total = dbTracks.length
      const ordered = shuffle ? shuffleArray(dbTracks) : dbTracks
      const state = getQueueLoadState(player)
      const accepted = registerPendingPlaylistLoads(
        player,
        ordered,
        ctx.interaction.user
      )
      if (!accepted) {
        return editError(ctx, lang.queue.title, lang.errors.limit)
      }

      const loadedCount = await topUpPlaylistBuffer(
        ctx.client.aqua,
        player,
        FIRST_CHUNK_TRACKS
      )
      if (state.cancelled) {
        return editError(ctx, translations.playlist, lang.errors.cancelled)
      }

      if (!loadedCount && !state.pending) {
        return editError(
          ctx,
          translations.loadFailed,
          translations.loadFailedDesc
        )
      }

      try {
        getPlaylistsCollection().updateAtomic(
          { _id: playlistDb._id },
          {
            $inc: { playCount: 1 },
            $set: { lastPlayedAt: new Date().toISOString() }
          }
        )
      } catch (dbError) {
        console.error('Database error updating playlist stats:', dbError)
      }

      const notes: string[] = []
      if (state.pending > 0) {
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
                value: `${player.queue?.size ?? loadedCount}`,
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
