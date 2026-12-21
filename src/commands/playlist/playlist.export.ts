import {
  AttachmentBuilder,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { playlistEmbed } from '../../playlists/embed.ts'
import { playlistTracksToKeniumText } from '../../playlists/format.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { handlePlaylistAutocomplete } from '../../shared/utils.ts'
import {
  getPlaylistsCollection,
  getTracksCollection
} from '../../storage/db.ts'

const options = {
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  })
}

class ExportCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name: playlistName } = ctx.options
    const userId = ctx.author.id
    const t = getContextTranslations(ctx).playlist

    const playlist = getPlaylistsCollection().findOne({
      userId,
      name: playlistName
    })

    if (!playlist) {
      return ctx.write({
        embeds: [
          playlistEmbed(
            'error',
            t.notFound,
            t.notFoundDesc.replace('{name}', playlistName),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    const tracks = getTracksCollection().find(
      { playlistId: playlist._id },
      { sort: { addedAt: 1 } }
    )
    const randomId = Math.random().toString(36).substring(2, 10).toUpperCase()
    const content = playlistTracksToKeniumText(playlistName, tracks, randomId)
    const fileName = `${playlistName}.txt`
    const buffer = Buffer.from(content, 'utf-8')
    const attachment = new AttachmentBuilder()
      .setFile('buffer', buffer)
      .setName(fileName)

    await ctx.write({ files: [attachment], flags: 64 })
  }
}

export const ExportCommand = defineCommand(
  ExportCommandBase,
  Declare({
    name: 'export',
    description: English.playlistCommands.export
  }),
  LocalesT(undefined, 'playlistCommands.export'),
  Options(options)
)
