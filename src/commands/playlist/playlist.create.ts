import {
  ButtonStyle,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options,
  SubCommand
} from 'seyfert'
import English from '../../languages/en.ts'
import { createButtons, createEmbed, writeError } from '../../playlists/embed.ts'
import { validatePlaylistCreation } from '../../playlists/mutations.ts'
import type { Playlist } from '../../playlists/types.ts'
import { ICONS, LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import { playlistNamesByUser } from '../../playlists/nameCache.ts'
import { getPlaylistsCollection } from '../../storage/db.ts'
import { generateId } from '../../storage/simpleDB.ts'

const options = {
  name: createStringOption({
    description: English.options.playlist,
    locales: { description: 'options.playlist' },
    required: true
  })
}

class CreateCommandBase extends SubCommand {
  async run(ctx: CommandContext<typeof options>) {
    const { name } = ctx.options
    const userId = ctx.author.id
    const lang = getContextTranslations(ctx)
    const t = lang.playlist.create

    if (validatePlaylistCreation(name, 0) === 'name-too-long') {
      return writeError(
        ctx,
        t.invalidName,
        t.nameTooLong.replace('{maxLength}', String(LIMITS.MAX_NAME_LENGTH))
      )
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
      return writeError(ctx, t.exists, t.alreadyExists.replace('{name}', name))
    }

    if (creation === 'playlist-limit') {
      return writeError(
        ctx,
        t.limitReached,
        t.maxPlaylists.replace('{max}', String(LIMITS.MAX_PLAYLISTS))
      )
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

    playlistNamesByUser.invalidate(userId)

    const embed = createEmbed(
      'success',
      t.created,
      null,
      [
        {
          name: `${ICONS.playlist} ${t.name}`,
          value: `**${name}**`,
          inline: true
        },
        {
          name: `${ICONS.star} ${t.status}`,
          value: t.readyForTracks,
          inline: true
        }
      ],
      ctx.client.me?.avatarURL()
    )

    embed.addFields({
      name: `${ICONS.info} ${t.addTracks}`,
      value: `\`/playlists add playlist:${name}\``
    })

    const components = [
      createButtons([
        {
          id: `playlist:view:${playlist._id}:${userId}`,
          label: t.viewPlaylist,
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
    description: English.playlistCommands.create
  }),
  LocalesT(undefined, 'playlistCommands.create'),
  Options(options)
)
