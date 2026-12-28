import {
  ButtonStyle,
  type CommandContext,
  type ComponentInteraction,
  ComponentType,
  Container,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { suggestPlaylists } from '../../playlists/autocomplete.ts'
import {
  missingPlaylist,
  playlistExport,
  privateFlags
} from '../../playlists/export.ts'
import { playlistNamesByUser } from '../../playlists/nameCache.ts'
import { button, playlistSummary, text } from '../../playlists/page.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { cleanMarkdown } from '../../shared/format.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  deletePlaylist,
  findPlaylist,
  findPlaylistById
} from '../../storage/db.ts'

const options = {
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true,
    autocomplete: suggestPlaylists
  })
}

class DeleteCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name } = ctx.options
    const userId = ctx.author.id
    const t = getContextTranslations(ctx)
    const playlist = findPlaylist(userId, name)

    if (!playlist) {
      return ctx.write(missingPlaylist(t, name))
    }

    const labels = t.playlist.delete
    const prompt = labels.deletePrompt.replace('{name}', () =>
      cleanMarkdown(name)
    )
    const message = await ctx.write(
      {
        flags: privateFlags,
        components: [
          new Container({
            components: [
              playlistSummary(playlist, t, prompt),
              { type: ComponentType.Separator, divider: true },
              text(labels.deleteWarning),
              {
                type: ComponentType.ActionRow,
                components: [
                  button('ignore_delete_cancel', labels.cancel),
                  button('ignore_delete_export', labels.exportFirst),
                  button(
                    'ignore_delete_confirm',
                    labels.confirmDelete,
                    false,
                    ButtonStyle.Danger
                  )
                ]
              }
            ]
          })
        ]
      },
      true
    )

    if (!message?.id) {
      return
    }

    let active = true
    const collector = message.createComponentCollector({
      timeout: 60_000,
      filter: (i) => i.isButton() && i.user.id === userId,
      onStop: (reason) => {
        active = false

        if (reason === 'timeout') {
          return ctx.deleteResponse().catch(() => {})
        }
      }
    })

    collector.run<ComponentInteraction>(
      /^ignore_delete_(cancel|export|confirm)$/,
      async (i) => {
        if (!active) {
          return
        }

        if (i.customId === 'ignore_delete_cancel') {
          collector.stop()
          await i.deferUpdate()

          return ctx.deleteResponse()
        }

        const current = findPlaylistById(userId, playlist.id)

        if (!current) {
          collector.stop()

          return i.update({ components: missingPlaylist(t, name).components })
        }

        if (i.customId === 'ignore_delete_export') {
          return i.write(playlistExport(t, current))
        }

        collector.stop()
        deletePlaylist(userId, current.id)
        playlistNamesByUser.invalidate(userId)

        return i.update({
          components: [
            text(
              t.playlist.delete.deletedDesc.replace('{name}', () =>
                cleanMarkdown(current.name)
              )
            )
          ]
        })
      }
    )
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
