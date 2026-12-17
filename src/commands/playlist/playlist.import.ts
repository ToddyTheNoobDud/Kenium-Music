import {
  type CommandContext,
  createAttachmentOption,
  createStringOption,
  Declare,
  Options,
  SubCommand
} from 'seyfert'
import { LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { fetchImportFile, ImportFileError } from '../../shared/importFile.ts'
import {
  type PlaylistFileTrack,
  parsePlaylistFile
} from '../../shared/playlist_format.ts'
import { playlistEmbed } from '../../shared/playlistEmbed.ts'
import type { Playlist, Track } from '../../shared/types.ts'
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
} from '../../utils/db.ts'
import { getContextTranslations } from '../../utils/i18n.ts'
import { safeDefer } from '../../utils/interactions.ts'
import {
  exceedsPlaylistTrackBudget,
  limitImportedTracks,
  PLAYLIST_TRACK_MAX_BYTES,
  validatePlaylistCreation
} from '../../utils/playlistMutations.ts'
import { generateId } from '../../utils/simpleDB.ts'

const DEFAULT_IMPORTED_PLAYLIST_NAME = 'Imported Playlist'

const options = {
  file: createAttachmentOption({
    description: 'Playlist file to import',
    required: true
  }),
  name: createStringOption({
    description: 'Custom playlist name (optional)',
    required: false
  })
}

class ImportCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { file: attachment, name: providedName } = ctx.options
    const userId = ctx.author.id
    const t = getContextTranslations(ctx).playlist.import

    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const fileContent = await fetchImportFile(attachment)
      const data = parsePlaylistFile(
        fileContent,
        providedName || DEFAULT_IMPORTED_PLAYLIST_NAME
      )

      if (!data) {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t?.invalidFile || 'Invalid File',
              t?.invalidFileDesc ||
                'The file must contain a valid playlist with name and tracks array.',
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
              t?.invalidFile || 'Invalid File',
              'The playlist contains no valid tracks.',
              [],
              ctx.client.me?.avatarURL()
            )
          ],
          flags: 64
        })
      }

      const playlistName = providedName || DEFAULT_IMPORTED_PLAYLIST_NAME
      if (validatePlaylistCreation(playlistName, 0) === 'name-too-long') {
        return ctx.editOrReply({
          embeds: [
            playlistEmbed(
              'error',
              t?.invalidFile || 'Invalid Playlist Name',
              `Playlist name must be at most ${LIMITS.MAX_NAME_LENGTH} characters.`,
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
          `Track ${oversizedIndex + 1}: metadata exceeds ${PLAYLIST_TRACK_MAX_BYTES} bytes.`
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
              t?.nameConflict || 'Name Conflict',
              (
                t?.nameConflictDesc ||
                'A playlist named "{name}" already exists!'
              ).replace('{name}', playlistName),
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
              'Playlist Limit Reached',
              'You can only have a maximum of {max} playlists.'.replace(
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
          description: data.description || 'Imported playlist',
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
        t?.imported || 'Playlist Imported',
        null,
        [
          {
            name: `Playlist ${t?.name || 'Name'}`,
            value: `**${playlistName}**`,
            inline: true
          },
          {
            name: `Tracks ${t?.tracks || 'Tracks'}`,
            value: String(aggregate.trackCount),
            inline: true
          },
          {
            name: `Duration ${t?.duration || 'Duration'}`,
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
              t?.importFailed || 'Import Failed',
              error instanceof ImportFileError
                ? error.message
                : (
                    t?.importFailedDesc || 'Could not import playlist: {error}'
                  ).replace(
                    '{error}',
                    error instanceof Error ? error.message : 'Unknown error'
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
    description: 'Import a playlist from a JSON file'
  }),
  Options(options)
)
