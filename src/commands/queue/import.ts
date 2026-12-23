import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  createAttachmentOption,
  Declare,
  Embed,
  LocalesT,
  Middlewares,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import {
  enqueueTrack,
  getQueueCapacity,
  getQueueLoadState,
  maybeStartPlayback
} from '../../playback/playback.ts'
import {
  buildTrackResolveQueries,
  parsePlaylistFile
} from '../../playlists/format.ts'
import {
  MAX_RESOLVE_CONCURRENCY,
  resolveTrack,
  resolveTracksConcurrently
} from '../../playlists/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { fetchImportFile, ImportFileError } from '../../shared/importFile.ts'
import { safeDefer } from '../../shared/interactions.ts'

const options = {
  file: createAttachmentOption({
    description: English.options.file,
    locales: { description: 'options.file' },
    required: true
  })
}

class importcmds extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    try {
      if (!(await safeDefer(ctx, true))) {
        return
      }

      const { client } = ctx
      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)
      const { file } = ctx.options

      if (!ctx.guildId) {
        return
      }

      const player = client.aqua.players.get(ctx.guildId)

      if (!player) {
        return
      }

      if (!getQueueCapacity(player)) {
        await ctx.editOrReply({ content: t.errors.limit })

        return
      }

      const state = getQueueLoadState(player)
      const fileContent = await fetchImportFile(file)

      if (state.cancelled || player.destroyed) {
        await ctx.editOrReply({ content: t.errors.cancelled })

        return
      }

      if (!fileContent.trim()) {
        await ctx.editOrReply({
          embeds: [
            new Embed().setDescription(t.import.emptyFile).setColor(0xff0000)
          ]
        })

        return
      }

      const parsed = parsePlaylistFile(fileContent, 'Kenium Queue')
      const validTracks =
        parsed?.tracks.filter(
          (track) => buildTrackResolveQueries(track).length
        ) || []
      const tracks = validTracks.slice(0, getQueueCapacity(player))

      if (tracks.length === 0) {
        await ctx.editOrReply({
          embeds: [
            new Embed()
              .setDescription(t.import.noValidTracks)
              .setColor(0xff0000)
          ]
        })

        return
      }

      const importingText = t.import.importing.replace(
        '{count}',
        tracks.length.toString()
      )

      const embed = new Embed().setDescription(importingText).setColor(0x00ff00)

      await ctx.editOrReply({ embeds: [embed], flags: 64 })

      let successCount = 0
      let failCount = 0

      for (
        let offset = 0;
        offset < tracks.length && getQueueCapacity(player);
        offset += MAX_RESOLVE_CONCURRENCY
      ) {
        const batch = tracks.slice(offset, offset + MAX_RESOLVE_CONCURRENCY)
        const resolved = await resolveTracksConcurrently(
          batch,
          MAX_RESOLVE_CONCURRENCY,
          (track) =>
            resolveTrack(client.aqua, track, ctx.interaction.user, state)
        )

        if (state.cancelled || player.destroyed) {
          await ctx.editOrReply({ content: t.errors.cancelled })

          return
        }

        for (const track of resolved) {
          if (enqueueTrack(player, track, state)) {
            successCount += 1
          }
        }
        failCount += batch.length - resolved.length
      }

      await maybeStartPlayback(player)

      const completeTitle = t.import.complete
      const successText = t.import.successfullyImported.replace(
        '{count}',
        successCount.toString()
      )
      const failText =
        failCount > 0
          ? t.import.failedToImport.replace('{count}', failCount.toString())
          : ''
      const totalText = t.import.totalQueueSize.replace(
        '{count}',
        player.queue.size.toString()
      )

      const omitted = validTracks.length - successCount - failCount
      const limitText =
        omitted > 0
          ? `${t.queue.omitted.replace('{count}', String(omitted))} ${t.errors.limit}`
          : ''
      const description = [successText, failText, totalText, limitText]
        .filter(Boolean)
        .join('\n')

      const resultEmbed = new Embed()
        .setTitle(completeTitle)
        .setDescription(description)
        .setColor(0x100e09)
        .setTimestamp()

      await ctx.editOrReply({ embeds: [resultEmbed], flags: 64 })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      const message =
        error instanceof ImportFileError
          ? error.message
          : ctx.t.get(getContextLanguage(ctx)).playlist.import.importFailed

      try {
        await ctx.editOrReply({
          embeds: [
            new Embed().setDescription(`❌ ${message}`).setColor(0xff0000)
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

export default defineCommand(
  importcmds,
  Cooldown.user(1000 * 60, { uses: 2 }),
  Declare({
    name: 'import',
    description: English.commands.import
  }),
  LocalesT(undefined, 'commands.import'),
  Options(options),
  Middlewares(['checkVoice', 'cooldown', 'checkPlayer'])
)
