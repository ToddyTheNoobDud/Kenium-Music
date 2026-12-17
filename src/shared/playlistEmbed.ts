import { Embed } from 'seyfert'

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
