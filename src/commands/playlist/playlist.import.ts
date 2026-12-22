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
import {
  type PlaylistFileTrack,
  parsePlaylistFile
} from '../../playlists/format.ts'
import {
  exceedsPlaylistTrackBudget,
  limitImportedTracks,
  PLAYLIST_TRACK_MAX_BYTES,
  validatePlaylistCreation
} from '../../playlists/mutations.ts'
import type { Playlist, Track } from '../../playlists/types.ts'
import { LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { fetchImportFile, ImportFileError } from '../../shared/importFile.ts'
import { safeDefer } from '../../shared/interactions.ts'
import {
  determineSource,
  formatDuration,
  invalidatePlaylistNameCache
} from '../../shared/utils.ts'
import {
  getDatabase,
  getPlaylistAggregate,
  getPlaylistsCollection,
  getTracksCollection
} from '../../storage/db.ts'
import { generateId } from '../../storage/simpleDB.ts'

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
    const { file: attachment, name: providedName } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.import

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const fileContent = await fetchImportFile(attachment)
      const data = parsePlaylistFile(fileContent, providedName || t.imported)

      if (!data) {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t.invalidFile,
              t.invalidFileDesc,
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      const validTracks = limitImportedTracks(
        data.tracks.filter(
          (track: PlaylistFileTrack) =>
            track.title.trim() && track.author.trim()
        )
      )
      if (validTracks.length === 0) {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t.invalidFile,
              lang.import.noValidTracks,
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      const playlistName = providedName || t.imported
      if (validatePlaylistCreation(playlistName, 0) === 'name-too-long') {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t.invalidFile,
              lang.playlist.create.nameTooLong.replace(
                '{maxLength}',
                String(LIMITS.MAX_NAME_LENGTH)
              ),
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      const timestamp = new Date().toISOString()
      const playlistId = generateId()
      const tracksToInsert: Track[] = validTracks.map((track, index) => ({
        _id: generateId(),
        playlistId,
        title: track.title,
        uri:
          track.uri ||
          track.identifier ||
          track.isrc ||
          `${track.title} ${track.author}`,
        author: track.author,
        ...(track.artworkUrl && { artworkUrl: track.artworkUrl }),
        duration: track.duration || 0,
        addedAt: new Date(Date.now() + index).toISOString(),
        addedBy: userId,
        source: track.source || determineSource(track.uri || ''),
        identifier:
          track.identifier ||
          (track.isrc
            ? `isrc:${track.isrc}`
            : `${track.title} ${track.author}`),
        isrc: track.isrc || null
      }))

      const oversizedIndex = tracksToInsert.findIndex(
        exceedsPlaylistTrackBudget
      )
      if (oversizedIndex !== -1) {
        throw new ImportFileError(
          t.oversizedTrack
            .replace('{number}', String(oversizedIndex + 1))
            .replace('{bytes}', String(PLAYLIST_TRACK_MAX_BYTES))
        )
      }

      const existing = getPlaylistsCollection().findOne({
        userId,
        name: playlistName
      })
      const importResult = existing
        ? 'exists'
        : validatePlaylistCreation(
            playlistName,
            getPlaylistsCollection().count({ userId })
          )

      if (importResult === 'exists') {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t.nameConflict,
              lang.playlist.create.alreadyExists.replace(
                '{name}',
                playlistName
              ),
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      if (importResult === 'playlist-limit') {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              lang.playlist.create.limitReached,
              lang.playlist.create.maxPlaylists.replace(
                '{max}',
                String(LIMITS.MAX_PLAYLISTS)
              ),
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      let aggregate = { trackCount: 0, totalDuration: 0 }
      getDatabase().transaction(() => {
        const insertedPlaylist: Playlist = {
          _id: playlistId,
          userId,
          name: playlistName,
          description: data.description || t.imported,
          createdAt: timestamp,
          lastModified: timestamp,
          playCount: 0,
          totalDuration: 0,
          trackCount: 0
        }
        getPlaylistsCollection().insert(insertedPlaylist)
        getTracksCollection().insert(tracksToInsert)
        aggregate = getPlaylistAggregate(playlistId)
        getPlaylistsCollection().update({ _id: playlistId }, aggregate)
      })

      invalidatePlaylistNameCache(userId)

      const embed = playlistEmbed(
        'success',
        t.imported,
        null,
        [
          {
            name: lang.playlist.create.name,
            value: `**${playlistName}**`,
            inline: true
          },
          {
            name: lang.playlist.tracks,
            value: String(aggregate.trackCount),
            inline: true
          },
          {
            name: lang.player.duration,
            value: formatDuration(aggregate.totalDuration),
            inline: true
          }
        ],
        ctx.client.me?.avatarURL()
      )

      await ctx.editOrReply({ embeds: [embed], flags: 64 })
    } catch (error) {
      if (isExpiredInteraction(error)) {
        return
      }
      console.error('Import playlist error:', error)

      try {
        await ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t.importFailed,
              error instanceof ImportFileError
                ? error.message
                : t.importFailedDesc.replace(
                    '{error}',
                    error instanceof Error ? error.message : lang.common.unknown
                  ),
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      } catch (responseError) {
        if (isExpiredInteraction(responseError)) {
          return
        }

        throw responseError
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
