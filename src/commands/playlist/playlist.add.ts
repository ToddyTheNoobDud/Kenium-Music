import {
  ButtonStyle,
  type CommandContext,
  createStringOption,
  Declare,
  Options,
  SubCommand
} from 'seyfert'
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
    description: 'Playlist name',
    required: true,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  }),
  tracks: createStringOption({
    description: 'Track names or URLs (comma/newline separated)',
    required: true,
    autocomplete: async (interaction) => handleTrackAutocomplete(interaction)
  })
}

class AddCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, tracks: rawQuery } = ctx.options
    const userId = ctx.author.id
    const translations = getContextTranslations(ctx).playlist.add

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
            translations?.notFound || 'Playlist Not Found',
            (
              translations?.notFoundDesc || 'No playlist named "{name}" exists!'
            ).replace('{name}', playlistName),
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
              translations?.nothingAdded || 'Nothing Added',
              translations?.nothingAddedDesc ||
                'No new tracks were added. They may already exist in the playlist or no matches were found.',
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
                  ? translations?.notFound || 'Playlist Not Found'
                  : translations?.nothingAdded || 'Nothing Added',
                result.status === 'not-found'
                  ? (
                      translations?.notFoundDesc ||
                      'No playlist named "{name}" exists!'
                    ).replace('{name}', playlistName)
                  : translations?.nothingAddedDesc ||
                      'No new tracks were added. They may already exist or the playlist may be full.',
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
              translations?.addFailed || 'Add Failed',
              (
                translations?.addFailedDesc ||
                'Could not save playlist changes: {error}'
              ).replace(
                '{error}',
                dbError instanceof Error ? dbError.message : 'Unknown error'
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
        count > 1
          ? translations?.tracksAdded || 'Tracks Added'
          : translations?.trackAdded || 'Track Added',
        null,
        [
          {
            name: `${ICONS.music} ${count > 1 ? translations?.tracks || 'Tracks' : translations?.track || 'Track'}`,
            value:
              count > 1
                ? `**${primary.title}** (+${count - 1} more)`
                : `**${primary.title}**`,
            inline: false
          },
          {
            name: `${ICONS.artist} ${translations?.artist || 'Artist'}`,
            value: primary.author,
            inline: true
          },
          {
            name: `${ICONS.source} ${translations?.source || 'Source'}`,
            value: primary.source,
            inline: true
          },
          {
            name: `${ICONS.tracks} ${translations?.added || 'Added'}`,
            value: `${count} track${count !== 1 ? 's' : ''}`,
            inline: true
          },
          {
            name: `${ICONS.playlist} ${translations?.total || 'Total'}`,
            value: `${aggregate.trackCount}/${LIMITS.MAX_TRACKS} tracks`,
            inline: true
          },
          {
            name: `${ICONS.duration} ${translations?.duration || 'Duration'}`,
            value: formatDuration(aggregate.totalDuration),
            inline: true
          }
        ],
        ctx.client.me?.avatarURL()
      )

      const buttons = createButtons([
        {
          id: `play_playlist_${playlistName}_${userId}`,
          label: translations?.playNow || 'Play Now',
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
            translations?.addFailed || 'Add Failed',
            (
              translations?.addFailedDesc || 'Could not add tracks: {error}'
            ).replace(
              '{error}',
              err instanceof Error ? err.message : 'Unknown error'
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
    description: 'Add tracks to playlist'
  }),
  Options(options)
)
