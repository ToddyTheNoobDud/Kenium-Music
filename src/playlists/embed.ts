import {
  ActionRow,
  Button,
  ButtonStyle,
  type CommandContext,
  Embed
} from 'seyfert'
import { COLORS, ICONS } from '../shared/constants.ts'

const TITLE_ICONS = {
  primary: ICONS.music,
  success: '✨',
  error: '❌',
  warning: '⚠️',
  info: ICONS.info
}

type EmbedField = {
  name: string | number
  value: string | number
  inline?: boolean
}
type ButtonConfig = {
  id: string
  label: string
  style?: ButtonStyle
  emoji?: string | { name: string }
  disabled?: boolean
}

export function createEmbed(
  type: keyof typeof TITLE_ICONS,
  title: string,
  description: string | null,
  fields: EmbedField[] = [],
  iconUrl?: string
) {
  const embed = new Embed()
    .setColor(COLORS[type])
    .setTitle(`${TITLE_ICONS[type]} ${title}`)
    .setTimestamp()
    .setFooter({
      text: `${ICONS.music} Kenium Music`,
      ...(iconUrl ? { iconUrl } : {})
    })

  if (description) {
    embed.setDescription(description)
  }

  if (fields.length) {
    const clamped = fields.slice(0, 25).map((field) => ({
      name: String(field.name).slice(0, 256),
      value: String(field.value).slice(0, 1024),
      inline: Boolean(field.inline)
    }))
    embed.addFields(clamped)
  }

  return embed
}

export function createButtons(configs: ButtonConfig[]) {
  const row = new ActionRow<Button>()

  for (const config of configs.slice(0, 5)) {
    const button = new Button()
      .setCustomId(config.id)
      .setLabel(config.label)
      .setStyle(config.style ?? ButtonStyle.Secondary)

    if (config.emoji) {
      button.setEmoji(config.emoji)
    }

    if (config.disabled) {
      button.setDisabled(true)
    }

    row.addComponents(button)
  }

  return row
}

export function writeError(
  ctx: CommandContext,
  title: string,
  description: string
) {
  return ctx.write({
    embeds: [
      createEmbed('error', title, description, [], ctx.client.me?.avatarURL())
    ],
    flags: 64
  })
}

export function editError(
  ctx: CommandContext,
  title: string,
  description: string,
  type: 'error' | 'warning' = 'error'
) {
  return ctx.editOrReply({
    embeds: [
      createEmbed(type, title, description, [], ctx.client.me?.avatarURL())
    ]
  })
}

const labels = { default: 'Music', success: 'Success', error: 'Error' }

export function playlistEmbed(
  type: keyof typeof labels,
  title: string,
  description: string | null = null,
  fields: Array<{ name: string; value: string; inline?: boolean }> = [],
  iconUrl?: string | undefined
) {
  const embed = new Embed()
    .setColor(0x100e09)
    .setTitle(`${labels[type]} ${title}`)
    .setTimestamp()
    .setFooter({
      text: 'Tracks Kenium Music - Playlist System',
      ...(iconUrl ? { iconUrl } : {})
    })

  if (description) {
    embed.setDescription(`\`\`\`fix\n${description}\n\`\`\``)
  }

  if (fields.length > 0) {
    embed.addFields(fields)
  }

  return embed
}
