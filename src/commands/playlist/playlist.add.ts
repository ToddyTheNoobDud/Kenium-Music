import {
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
import {
  suggestPlaylists,
  suggestTracks
} from '../../playlists/autocomplete.ts'
import { editError, writeError } from '../../playlists/embed.ts'
import { playlistAdded } from '../../playlists/page.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'
import { findPlaylist } from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: suggestPlaylists
  }),
  tracks: createStringOption({
    description: English.options.tracks,
    locales: { description: 'options.tracks' },
    required: true,
    autocomplete: suggestTracks
  })
}

class AddCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, tracks: rawQuery } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const translations = lang.playlist.add

    const playlistDb = findPlaylist(userId, playlistName)

    const missing = lang.playlist.notFoundDesc.replace('{name}', playlistName)

    if (!playlistDb) {
      return writeError(ctx, lang.playlist.notFound, missing)
    }

    if (!(await safeDefer(ctx, true))) {
      return
    }

    const timestamp = Date.now()
    const nothingAdded = () =>
      editError(
        ctx,
        translations.nothingAdded,
        translations.nothingAddedDesc,
        'warning'
      )

    try {
      const toAdd = await resolvePlaylistTracks(ctx, playlistDb.id, rawQuery)

      if (!toAdd.length) {
        return nothingAdded()
      }

      const result = appendPlaylistTracks(
        userId,
        playlistName,
        toAdd,
        timestamp
      )

      if (result.status === 'not-found') {
        return editError(ctx, lang.playlist.notFound, missing, 'warning')
      }

      if (result.status !== 'added') {
        return nothingAdded()
      }

      return ctx.editOrReply(await playlistAdded(playlistDb, result, lang))
    } catch (err) {
      console.error('Failed to add playlist tracks:', err)

      return editError(
        ctx,
        translations.addFailed,
        translations.addFailedDesc.replace(
          '{error}',
          err instanceof Error ? err.message : lang.common.unknown
        )
      )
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
