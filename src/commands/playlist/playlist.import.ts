import {
  type CommandContext,
  createAttachmentOption,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { playlistEmbed } from '../../playlists/embed.ts'
import { importPlaylist } from '../../playlists/import.ts'
import { PLAYLIST_TRACK_MAX_BYTES } from '../../playlists/mutations.ts'
import { LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { fetchImportFile, ImportFileError } from '../../shared/importFile.ts'
import { safeDefer } from '../../shared/interactions.ts'
import { formatDuration } from '../../shared/format.ts'

const options = {
  file: createAttachmentOption({
    description: English.options.file,
    locales: { description: 'options.file' },
    required: true
  }),
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: false
  })
}

class ImportCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.import
    const create = lang.playlist.create
    const name = ctx.options.name || t.imported
    const avatar = ctx.client.me?.avatarURL()

    const errorReply = (title: string, message: string) =>
      ctx.editOrReply({
        embeds: [playlistEmbed('error', title, message, [], avatar)],
        flags: 64
      })

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const content = await fetchImportFile(ctx.options.file)
      const result = importPlaylist(ctx.author.id, name, content, t.imported)
      switch (result.status) {
        case 'invalid':
          return errorReply(t.invalidFile, t.invalidFileDesc)
        case 'empty':
          return errorReply(t.invalidFile, lang.import.noValidTracks)
        case 'name-too-long':
          return errorReply(
            t.invalidFile,
            create.nameTooLong.replace(
              '{maxLength}',
              String(LIMITS.MAX_NAME_LENGTH)
            )
          )
        case 'oversized':
          return errorReply(
            t.importFailed,
            t.oversizedTrack
              .replace('{number}', String(result.number))
              .replace('{bytes}', String(PLAYLIST_TRACK_MAX_BYTES))
          )
        case 'exists':
          return errorReply(
            t.nameConflict,
            create.alreadyExists.replace('{name}', name)
          )
        case 'playlist-limit':
          return errorReply(
            create.limitReached,
            create.maxPlaylists.replace('{max}', String(LIMITS.MAX_PLAYLISTS))
          )
      }

      const { trackCount, totalDuration } = result.aggregate
      const embed = playlistEmbed(
        'success',
        t.imported,
        null,
        [
          { name: create.name, value: `**${name}**`, inline: true },
          {
            name: lang.playlist.tracks,
            value: String(trackCount),
            inline: true
          },
          {
            name: lang.player.duration,
            value: formatDuration(totalDuration),
            inline: true
          }
        ],
        avatar
      )
      await ctx.editOrReply({ embeds: [embed], flags: 64 })
    } catch (error) {
      if (isExpiredInteraction(error)) {
        return
      }

      console.error('Import playlist error:', error)
      const message =
        error instanceof ImportFileError
          ? error.message
          : t.importFailedDesc.replace(
              '{error}',
              error instanceof Error ? error.message : lang.common.unknown
            )
      try {
        await errorReply(t.importFailed, message)
      } catch (responseError) {
        if (!isExpiredInteraction(responseError)) {
          throw responseError
        }
      }
    }
  }
}

export const ImportCommand = defineCommand(
  ImportCommandBase,
  Declare({
    name: 'import',
    description: English.playlistCommands.import
  }),
  LocalesT(undefined, 'playlistCommands.import'),
  Options(options)
)
