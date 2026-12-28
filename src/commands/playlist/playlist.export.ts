import {
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { suggestPlaylists } from '../../playlists/autocomplete.ts'
import { missingPlaylist, playlistExport } from '../../playlists/export.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { findPlaylist } from '../../storage/db.ts'

const options = {
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: suggestPlaylists
  })
}

class ExportCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name } = ctx.options
    const t = getContextTranslations(ctx)
    const playlist = findPlaylist(ctx.author.id, name)

    return ctx.write(
      playlist ? playlistExport(t, playlist) : missingPlaylist(t, name)
    )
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
