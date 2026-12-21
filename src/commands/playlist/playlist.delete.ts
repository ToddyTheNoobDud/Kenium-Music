import {
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  createEmbed,
  handlePlaylistAutocomplete,
  invalidatePlaylistNameCache
} from '../../shared/utils.ts'
import {
  getDatabase,
  getPlaylistsCollection,
  getTracksCollection
} from '../../storage/db.ts'

const options = {
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: async (interaction) => {
      return handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
    }
  })
}

class DeleteCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name: playlistName } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.delete

    const playlist = getPlaylistsCollection().findOne(
      {
        userId,
        name: playlistName
      },
      { fields: ['_id'] }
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

    getDatabase().transaction(() => {
      const playlistId = playlist._id
      if (playlistId) {
        getTracksCollection().delete({ playlistId })
        getPlaylistsCollection().delete({ _id: playlistId })
      }
    })
    invalidatePlaylistNameCache(userId)

    const embed = createEmbed(
      'success',
      t.deleted,
      t.deletedDesc.replace('{name}', playlistName),
      [],
      ctx.client.me?.avatarURL()
    )

    return ctx.write({ embeds: [embed], flags: 64 })
  }
}

export const DeleteCommand = defineCommand(
  DeleteCommandBase,
  Declare({
    name: 'delete',
    description: English.playlistCommands.delete
  }),
  LocalesT(undefined, 'playlistCommands.delete'),
  Options(options)
)
