import { cpus, loadavg } from 'node:os'
import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  Declare,
  Embed,
  LocalesT,
  Middlewares
} from 'seyfert'
import { presenceState as state } from '../../events/gateway/botReady.ts'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const CPU_CACHE = {
  model: cpus()[0]?.model.replace(/®|™/g, '').trim().split('@') || [],
  cores: cpus().length,
  lastCheck: 0,
  loadAvg: [0, 0, 0]
}

const BANNER_CACHE = {
  url: null as string | null,
  lastFetch: 0,
  ttl: 7 * 24 * 60 * 60 * 1000 // 7 days
}

function formatDates(seconds: number, lang: string) {
  const unit =
    seconds >= 86400
      ? 'day'
      : seconds >= 3600
        ? 'hour'
        : seconds >= 60
          ? 'minute'
          : 'second'
  const divisor = { day: 86400, hour: 3600, minute: 60, second: 1 }[unit]
  return new Intl.NumberFormat(lang === 'br' ? 'pt-BR' : lang, {
    style: 'unit',
    unit,
    unitDisplay: 'long'
  }).format(Math.floor(seconds / divisor))
}

function formatMemoryUsage(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0

  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024
    i++
  }

  return `${bytes.toFixed(2)} ${units[i]}`
}

async function getBannerURL(
  client: CommandContext['client']
): Promise<string | null> {
  if (client.me?.banner) {
    return client.me.bannerURL?.({ extension: 'webp', size: 4096 }) || null
  }

  const now = Date.now()

  // Check if we have a cached banner and it's still valid
  if (BANNER_CACHE.url && now - BANNER_CACHE.lastFetch < BANNER_CACHE.ttl) {
    return BANNER_CACHE.url
  }

  try {
    // Only fetch if cache is expired, empty or the client above din't work.
    const user = await client.me?.fetch()
    const bannerURL =
      user?.bannerURL?.({ size: 4096, extension: 'webp' }) || null

    // Update cache
    BANNER_CACHE.url = bannerURL
    BANNER_CACHE.lastFetch = now

    return bannerURL
  } catch (error) {
    console.error('Failed to fetch banner:', error)
    // Return cached URL if fetch fails, or null if no cache
    return BANNER_CACHE.url
  }
}

class statusCmds extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    const { client } = ctx
    if (!(await safeDefer(ctx))) {
      return
    }

    const lang = getContextLanguage(ctx)
    const t = ctx.t.get(lang)
    const now = Date.now()
    if (now - CPU_CACHE.lastCheck > 5000) {
      CPU_CACHE.loadAvg = loadavg()
      CPU_CACHE.lastCheck = now
    }

    const nodes = [...client.aqua.nodeMap.values()]

    const sortedNodes = [...nodes].sort((a, b) => {
      if (a.connected !== b.connected) {
        return a.connected ? -1 : 1
      }

      return (a.options?.name || '').localeCompare(b.options?.name || '')
    })

    const activeNode = sortedNodes.find((node) => node.connected)
    const stats = activeNode?.stats || {}
    const { players: totalPlayers = 0, playingPlayers = 0 } = stats

    const guildCount = client.cache.guilds?.count() ?? 0
    let userCount = state.cachedUserCount
    if (!userCount) {
      const allGuilds = client.cache.guilds?.values() ?? []
      userCount = (allGuilds as Array<{ memberCount?: number }>).reduce(
        (sum, guild) => sum + (guild.memberCount ?? 0),
        0
      )
    }

    const memory = process.memoryUsage()
    const gatewayLatency = client.gateway.latency
    const pingText = Number.isFinite(gatewayLatency)
      ? `${Math.round(gatewayLatency)}ms`
      : '…'

    // Use cached banner URL
    const bannerURL = await getBannerURL(client)

    const embed = new Embed()
      .setColor(0x100e09)
      .setDescription(
        t.status.intro
          .replace(
            '{creator}',
            '[`mushroom0162`](https://github.com/ToddyTheNoobDud)'
          )
          .replace('{bot}', () => client.me.username)
      )
      .addFields(
        {
          inline: true,
          name: `\`📋\` ${t.playlist.view.info}`,
          value: `\`📦\` ${t.status.servers}: ${guildCount}\n\`👤\`${t.status.users}: ${userCount}\n\`🎤\`${t.status.players}: ${totalPlayers || client.aqua.players.size} / ${t.status.playing}: ${playingPlayers || 0}`
        },
        {
          inline: true,
          name: `\`🖥️\` ${t.help.system}`,
          value: `\`💻\` Heap: ${formatMemoryUsage(memory.heapUsed)}\n\`📦\` RSS: ${formatMemoryUsage(memory.rss)}\n\`🕛\`${t.status.uptime}: ${formatDates(process.uptime(), lang)}\n\`🛜\` ${t.status.ping}: ${pingText}`
        }
      )

    // Only set image if banner URL exists
    if (bannerURL) {
      embed.setImage(bannerURL)
    }

    await ctx.editOrReply({ embeds: [embed] })
  }
}

export default defineCommand(
  statusCmds,
  Declare({
    name: 'status',
    description: English.commands.status
  }),
  LocalesT(undefined, 'commands.status'),
  Cooldown.user(1000 * 60, { uses: 2 }),
  Middlewares(['cooldown'])
)
