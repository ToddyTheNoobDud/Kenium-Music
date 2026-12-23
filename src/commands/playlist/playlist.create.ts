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
import {
  createButtons,
  createEmbed,
  writeError
} from '../../playlists/embed.ts'
import { validatePlaylistCreation } from '../../playlists/mutations.ts'
import { playlistNamesByUser } from '../../playlists/nameCache.ts'
import type { Playlist } from '../../playlists/types.ts'
import { ICONS, LIMITS } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextTranslations } from '../../shared/i18n.ts'
import {
  countPlaylists,
  findPlaylist,
  insertPlaylist
} from '../../storage/db.ts'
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

    const existing = findPlaylist(userId, name)
    const creation = existing
      ? 'exists'
      : validatePlaylistCreation(name, countPlaylists(userId))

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

    const timestamp = Date.now()
    const playlist: Playlist = {
      id: generateId(),
      userId,
      name,
      createdAt: timestamp,
      modifiedAt: timestamp,
      playCount: 0,
      totalDuration: 0,
      trackCount: 0
    }
    insertPlaylist(playlist)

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
          id: `playlist:view:${playlist.id}:${userId}`,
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
