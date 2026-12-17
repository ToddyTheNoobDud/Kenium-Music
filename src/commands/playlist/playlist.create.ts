import {
  ButtonStyle,
  type CommandContext,
  createStringOption,
  Declare,
  Options,
  SubCommand
} from 'seyfert'
import { validatePlaylistCreation } from '../../playlists/mutations.ts'
import type { Playlist } from '../../playlists/types.ts'
import { ICONS, LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  createButtons,
  createEmbed,
  invalidatePlaylistNameCache
} from '../../shared/utils.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'
import { generateId } from '../../storage/simpleDB.ts'

const options = {
  name: createStringOption({ description: 'Playlist name', required: true })
}

class CreateCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name } = ctx.options
    const userId = ctx.author.id
    const t = getContextTranslations(ctx).playlist.create

    if (validatePlaylistCreation(name, 0) === 'name-too-long') {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            t?.invalidName || 'Invalid Name',
            (
              t?.nameTooLong ||
              'Playlist name must be less than {maxLength} characters.'
            ).replace('{maxLength}', String(LIMITS.MAX_NAME_LENGTH)),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    const existing = getPlaylistsCollection().findOne(
      { userId, name },
      { fields: ['_id'] }
    )
    const creation = existing
      ? 'exists'
      : validatePlaylistCreation(
          name,
          getPlaylistsCollection().count({ userId })
        )

    if (creation === 'exists') {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            t?.exists || 'Playlist Exists',
            (
              t?.alreadyExists || 'A playlist named "{name}" already exists!'
            ).replace('{name}', name),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    if (creation === 'playlist-limit') {
      return ctx.write({
        embeds: [
          createEmbed(
            'error',
            t.limitReached || 'Playlist Limit Reached',
            (
              t.maxPlaylists ||
              'You can only have a maximum of {max} playlists.'
            ).replace('{max}', String(LIMITS.MAX_PLAYLISTS)),
            [],
            ctx.client.me?.avatarURL()
          )
        ],
        flags: 64
      })
    }

    const timestamp = new Date().toISOString()
    const playlist: Playlist = {
      _id: generateId(),
      userId,
      name,
      createdAt: timestamp,
      lastModified: timestamp,
      playCount: 0,
      totalDuration: 0,
      trackCount: 0
    }
    getPlaylistsCollection().insert(playlist)

    invalidatePlaylistNameCache(userId)

    const embed = createEmbed(
      'success',
      t?.created || 'Playlist Created',
      null,
      [
        {
          name: `${ICONS.playlist} ${t?.name || 'Name'}`,
          value: `**${name}**`,
          inline: true
        },
        {
          name: `${ICONS.star} ${t?.status || 'Status'}`,
          value: t?.readyForTracks || 'Ready for tracks!',
          inline: true
        }
      ],
      ctx.client.me?.avatarURL()
    )

    embed.addFields({
      name: `${ICONS.info} Next Steps`,
      value: `Use \`/playlists add playlist:${name}\` to add tracks.`
    })

    const components = [
      createButtons([
        {
          id: `playlist:view:${playlist._id}:${userId}`,
          label: t?.viewPlaylist || 'View Playlist',
          emoji: ICONS.playlist,
          style: ButtonStyle.Primary
        }
      ])
    ]

    return ctx.write({ embeds: [embed], components, flags: 64 })
  }
}

export const CreateCommand = defineCommand(
  CreateCommandBase,
  Declare({
    name: 'create',
    description: 'Create a new playlist'
  }),
  Options(options)
)
