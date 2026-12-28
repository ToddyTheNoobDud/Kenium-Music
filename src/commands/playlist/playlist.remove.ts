import {
  type CommandContext,
  ComponentType,
  Container,
  createIntegerOption,
  createStringOption,
  Declare,
  LocalesT,
  MessageFlags,
  Options,
  type RESTAPIContainerComponents,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  suggestPlaylists,
  suggestTrackPositions
} from '../../playlists/autocomplete.ts'
import { playlistCover } from '../../playlists/cover.ts'
import { writeError } from '../../playlists/embed.ts'
import type { PlaylistAggregate } from '../../playlists/mutations.ts'
import { playlistNamesByUser } from '../../playlists/nameCache.ts'
import { stats, text } from '../../playlists/page.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import {
  cleanMarkdown,
  formatDuration,
  trackLabel
} from '../../shared/format.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  deleteTrack,
  findPlaylist,
  getDatabase,
  getPlaylistTracks,
  refreshPlaylistTotals
} from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: suggestPlaylists
  }),
  index: createIntegerOption({
    description: English.options.number,
    locales: { description: 'options.number' },
    required: true,
    min_value: 1,
    autocomplete: suggestTrackPositions
  })
}

class RemoveCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName, index } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.remove

    const playlist = findPlaylist(userId, playlistName)

    if (!playlist) {
      return writeError(
        ctx,
        lang.playlist.notFound,
        lang.playlist.notFoundDesc.replace('{name}', playlistName)
      )
    }

    let totals: PlaylistAggregate = playlist
    let removedTrack: ReturnType<typeof getPlaylistTracks>[number] | undefined

    try {
      const totalTracks = playlist.trackCount
      removedTrack =
        index >= 1 && index <= totalTracks
          ? getPlaylistTracks(playlist.id, 1, index - 1)[0]
          : undefined

      if (index < 1 || index > totalTracks || !removedTrack) {
        return writeError(
          ctx,
          t.invalidIndex,
          t.invalidIndexDesc.replace('{max}', String(totalTracks))
        )
      }

      const trackId = removedTrack.id
      getDatabase().transaction(() => {
        const deleted = deleteTrack(playlist.id, trackId)

        if (deleted !== 1) {
          throw new Error('Track was not deleted; playlist metadata unchanged')
        }

        totals = refreshPlaylistTotals(playlist.id, Date.now())
      })
      playlistNamesByUser.invalidate(userId)
    } catch (dbError) {
      console.error('Failed to update playlist after track removal:', dbError)

      return writeError(ctx, lang.errors.general, lang.errors.databaseError)
    }

    const track = removedTrack
    const name = cleanMarkdown(playlist.name)
    const cover = playlistCover([track])
    const artist = cleanMarkdown(track.author || lang.common.unknown)
    const details = text(
      `**${trackLabel(track.title, track.uri)}**\n${artist} · ${formatDuration(track.duration)}`
    )
    const components: RESTAPIContainerComponents[] = [
      text(
        `## ${name}\n-# ${t.removed} · ${stats(lang, totals.trackCount, totals.totalDuration)}`
      ),
      cover
        ? {
            type: ComponentType.Section,
            components: [details],
            accessory: { type: ComponentType.Thumbnail, media: { url: cover } }
          }
        : details
    ]

    return ctx.write({
      components: [new Container({ components })],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    })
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
