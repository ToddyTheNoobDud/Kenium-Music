import {
  ButtonStyle,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  appendPlaylistTracks,
  resolvePlaylistTracks
} from '../../playlists/add.ts'
import { ICONS, LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'
import {
  createButtons,
  createEmbed,
  formatDuration,
  handlePlaylistAutocomplete,
  handleTrackAutocomplete
} from '../../shared/utils.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  }),
  tracks: createStringOption({
    description: English.options.tracks,
    locales: { description: 'options.tracks' },
    required: true,
    autocomplete: async (interaction) => handleTrackAutocomplete(interaction)
  })
}

class AddCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, tracks: rawQuery } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const translations = lang.playlist.add

    const playlistDb = getPlaylistsCollection().findOne(
      {
        userId,
        name: playlistName
      },
      {
        fields: ['_id', 'trackCount', 'totalDuration']
      }
    )

    if (!playlistDb) {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            lang.playlist.notFound,
            lang.playlist.notFoundDesc.replace('{name}', playlistName),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    if (!(await safeDefer(ctx, true))) {
      return
    }

    const timestamp = new Date().toISOString()

    try {
      const toAdd = await resolvePlaylistTracks(ctx, playlistDb._id, rawQuery)
      if (!toAdd.length) {
        return ctx.editOrReply({
          embeds: [
            createEmbed(
              'warning',
              translations.nothingAdded,
              translations.nothingAddedDesc,
              [],
              ctx.client.me?.avatarURL()
            )
          ]
        })
      }

      let result: ReturnType<typeof appendPlaylistTracks>

      try {
        result = appendPlaylistTracks(userId, playlistName, toAdd, timestamp)
        if (result.status !== 'added') {
          return ctx.editOrReply({
            embeds: [
              createEmbed(
                'warning',
                result.status === 'not-found'
                  ? lang.playlist.notFound
                  : translations.nothingAdded,
                result.status === 'not-found'
                  ? lang.playlist.notFoundDesc.replace('{name}', playlistName)
                  : translations.nothingAddedDesc,
                [],
                ctx.client.me?.avatarURL()
              )
            ]
          })
        }
      } catch (dbError) {
        console.error('Failed to update playlist:', dbError)

        return ctx.editOrReply({
          embeds: [
            createEmbed(
              'error',
              translations.addFailed,
              translations.addFailedDesc.replace(
                '{error}',
                dbError instanceof Error ? dbError.message : lang.common.unknown
              ),
              [],
              ctx.client.me?.avatarURL()
            )
          ]
        })
      }

      const { primary, aggregate, count } = result

      const embed = createEmbed(
        'success',
        count > 1 ? translations.tracksAdded : translations.trackAdded,
        null,
        [
          {
            name: `${ICONS.music} ${count > 1 ? lang.playlist.tracks : translations.track}`,
            value:
              count > 1
                ? `**${primary.title}** (+${count - 1})`
                : `**${primary.title}**`,
            inline: false
          },
          {
            name: `${ICONS.artist} ${lang.playlist.artist}`,
            value: primary.author,
            inline: true
          },
          {
            name: `${ICONS.source} ${lang.playlist.source}`,
            value: primary.source,
            inline: true
          },
          {
            name: `${ICONS.tracks} ${translations.added}`,
            value: String(count),
            inline: true
          },
          {
            name: `${ICONS.playlist} ${translations.total}`,
            value: `${aggregate.trackCount}/${LIMITS.MAX_TRACKS}`,
            inline: true
          },
          {
            name: `${ICONS.duration} ${lang.player.duration}`,
            value: formatDuration(aggregate.totalDuration),
            inline: true
          }
        ],
        ctx.client.me?.avatarURL()
      )

      const buttons = createButtons([
        {
          id: `play_playlist_${playlistName}_${userId}`,
          label: translations.playNow,
          emoji: ICONS.play,
          style: ButtonStyle.Success
        }
      ])

      return ctx.editOrReply({ embeds: [embed], components: [buttons] })
    } catch (err) {
      return ctx.editOrReply({
        embeds: [
          createEmbed(
            'error',
            translations.addFailed,
            translations.addFailedDesc.replace(
              '{error}',
              err instanceof Error ? err.message : lang.common.unknown
            ),
            [],
            ctx.client.me?.avatarURL()
          )
        ]
      })
    }
  }
}

export const AddCommand = defineCommand(
  AddCommandBase,
  Declare({
    name: 'add',
    description: English.playlistCommands.add
  }),
  LocalesT(undefined, 'playlistCommands.add'),
  Options(options)
)
