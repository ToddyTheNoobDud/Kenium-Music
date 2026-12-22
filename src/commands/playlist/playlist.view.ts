import {
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { playlistView } from '../../playlists/page.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'
import { handlePlaylistAutocomplete } from '../../shared/utils.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: false,
    autocomplete: (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  })
}

class ViewCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    if (!(await safeDefer(ctx, true))) {
      return
    }
    const t = getContextTranslations(ctx)
    const name = ctx.options.playlist
    const body = await playlistView(
      { userId: ctx.author.id, name, avatarUrl: ctx.client.me?.avatarURL() },
      t
    )
    return ctx.editOrReply(
      body ?? {
        content: t.playlist.notFoundDesc.replace('{name}', name ?? ''),
        allowed_mentions: { parse: [] }
      }
    )
  }
}

export const ViewCommand = defineCommand(
  ViewCommandBase,
  Declare({
    name: 'view',
    description: English.playlistCommands.view
  }),
  LocalesT(undefined, 'playlistCommands.view'),
  Options(options)
)
