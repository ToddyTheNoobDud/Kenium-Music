import {
  ActionRow,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  StringSelectMenu,
  StringSelectOption,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { buildPlaylistEmbed, loadPlaylistPage } from '../../playlists/page.ts'
import { ICONS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  createEmbed,
  formatDuration,
  handlePlaylistAutocomplete
} from '../../shared/utils.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'

const options = {
  playlist: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: false,
    autocomplete: async (interaction) =>
      handlePlaylistAutocomplete(interaction, getPlaylistsCollection())
  })
}

function createSelectMenu(
  customId: string,
  placeholder: string,
  opts: Array<{
    label: string
    value: string
    description?: string
    emoji?: string
  }>
) {
  const menu = new StringSelectMenu()
    .setCustomId(customId)
    .setPlaceholder(placeholder)

  for (const opt of opts) {
    const option = new StringSelectOption()
      .setLabel(opt.label)
      .setValue(opt.value)
    if (opt.description) {
      option.setDescription(opt.description)
    }

    if (opt.emoji) {
      option.setEmoji(opt.emoji)
    }
    menu.addOption(option)
  }

  return new ActionRow().addComponents(menu)
}

class ViewCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { playlist: playlistName } = ctx.options
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.view
    const userId = ctx.author.id

    if (!playlistName) {
      const playlists = getPlaylistsCollection().find(
        { userId },
        {
          sort: { lastModified: -1 },
          limit: 25,
          fields: [
            '_id',
            'name',
            'totalDuration',
            'lastModified',
            'createdAt',
            'playCount',
            'trackCount'
          ]
        }
      )
      if (!playlists.length) {
        const embed = createEmbed(
          'info',
          t.noPlaylists,
          t.noPlaylistsDesc,
          [
            {
              name: `${ICONS.info} ${t.gettingStarted}`,
              value: t.gettingStartedDesc
            }
          ],
          ctx.client.me?.avatarURL()
        )

        return ctx.write({ embeds: [embed], flags: 64 })
      }

      const embed = createEmbed(
        'primary',
        t.yourPlaylists,
        `**${playlists.length}**`,
        [],
        ctx.client.me?.avatarURL()
      )
      playlists.slice(0, 10).forEach((playlist) => {
        const duration = formatDuration(playlist.totalDuration || 0)
        const lastMod = new Date(
          playlist.lastModified || playlist.createdAt
        ).toLocaleDateString()
        const trackCount = playlist.trackCount || 0
        embed.addFields({
          name: `${ICONS.playlist} ${playlist.name}`,
          value: `${ICONS.tracks} ${trackCount} ${lang.playlist.tracks} - ${ICONS.duration} ${duration}\n${ICONS.info} ${lang.playlist.modified}: ${lastMod}`,
          inline: true
        })
      })

      const selectOptions = playlists.slice(0, 25).map((playlist) => ({
        label: playlist.name,
        value: playlist._id,
        description: `${playlist.trackCount || 0} ${lang.playlist.tracks} - ${formatDuration(playlist.totalDuration || 0)}`,
        emoji: ICONS.playlist
      }))
      const components =
        selectOptions.length > 0
          ? [
              createSelectMenu(
                `playlist:select:${userId}`,
                t.choosePlaylist,
                selectOptions
              )
            ]
          : []

      return ctx.write({ embeds: [embed], components, flags: 64 })
    }

    const page = loadPlaylistPage({ userId, name: playlistName }, 1, lang)
    if (!page) {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            lang.playlist.notFound,
            lang.playlist.notFoundDesc.replace('{name}', playlistName),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    return ctx.write(buildPlaylistEmbed(page, lang, ctx.client.me?.avatarURL()))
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
