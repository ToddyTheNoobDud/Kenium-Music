import {
  type CommandContext,
  createIntegerOption,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { ICONS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  createEmbed,
  extractYouTubeId,
  handlePlaylistAutocomplete,
  handleTrackIndexAutocomplete
} from '../../shared/utils.ts'
import {
  getDatabase,
  getPlaylistAggregate,
  getPlaylistsCollection,
  getPlaylistTracks,
  getTracksCollection
} from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: async (interaction) => {
      return handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
    }
  }),
  index: createIntegerOption({
    description: English.options.number,
    locales: { description: 'options.number' },
    required: true,
    min_value: 1,
    autocomplete: async (interaction) => {
      return handleTrackIndexAutocomplete(interaction, getPlaylistsCollection())
    }
  })
}

class RemoveCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, index } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.remove

    const playlist = getPlaylistsCollection().findOne(
      {
        userId,
        name: playlistName
      },
      {
        fields: ['_id', 'trackCount', 'totalDuration']
      }
    )

    if (!playlist) {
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

    let totalTracks = 0
    let removedTrack: ReturnType<typeof getPlaylistTracks>[number] | undefined

    try {
      totalTracks = getTracksCollection().count({ playlistId: playlist._id })
      removedTrack =
        index >= 1 && index <= totalTracks
          ? getPlaylistTracks(playlist._id, {
              limit: 1,
              skip: index - 1,
              fields: ['title', 'author', 'source', 'uri', 'duration']
            })[0]
          : undefined
      if (index < 1 || index > totalTracks || !removedTrack) {
        return ctx.write({
          embeds: [
            createEmbed(
              'error',
              t.invalidIndex,
              t.invalidIndexDesc.replace('{max}', String(totalTracks)),
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      const trackId = removedTrack._id
      getDatabase().transaction(() => {
        const deleted = getTracksCollection().delete({ _id: trackId })
        if (deleted !== 1) {
          throw new Error('Track was not deleted; playlist metadata unchanged')
        }

        const aggregate = getPlaylistAggregate(playlist._id)
        const updated = getPlaylistsCollection().update(
          { _id: playlist._id },
          {
            lastModified: new Date().toISOString(),
            ...aggregate
          }
        )
        if (updated !== 1) {
          throw new Error('Playlist metadata was not updated')
        }
        totalTracks = aggregate.trackCount
      })
    } catch (dbError) {
      console.error('Failed to update playlist after track removal:', dbError)

      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            lang.errors.general,
            lang.errors.databaseError,
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    const embed = createEmbed(
      'success',
      t.removed,
      null,
      [
        {
          name: `${ICONS.remove} ${t.removedTrack}`,
          value: `**${removedTrack.title}**`,
          inline: false
        },
        {
          name: `${ICONS.artist} ${lang.playlist.artist}`,
          value: removedTrack.author || lang.common.unknown,
          inline: true
        },
        {
          name: `${ICONS.source} ${lang.playlist.source}`,
          value: removedTrack.source || lang.common.unknown,
          inline: true
        },
        {
          name: `${ICONS.tracks} ${t.remaining}`,
          value: `${totalTracks} tracks`,
          inline: true
        }
      ],
      ctx.client.me?.avatarURL()
    )

    const videoId = extractYouTubeId(removedTrack.uri)
    if (videoId) {
      embed.setThumbnail(
        `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
      )
    }

    return ctx.write({ embeds: [embed], flags: 64 })
  }
}

export const RemoveCommand = defineCommand(
  RemoveCommandBase,
  Declare({
    name: 'remove',
    description: English.playlistCommands.remove
  }),
  LocalesT(undefined, 'playlistCommands.remove'),
  Options(options)
)
