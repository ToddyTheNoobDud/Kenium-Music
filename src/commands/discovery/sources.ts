import type { Node } from 'aqualink'
import {
  Command,
  type CommandContext,
  Container,
  Declare,
  LocalesT
} from 'seyfert'
import { lru } from 'tiny-lru'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const SOURCE_CACHE = lru<{
  fingerprint: string
  sources: string[]
  version: string
}>(100, 3 * 24 * 60 * 60 * 1000)

const COMPONENTS_V2_FLAG = 64 | 32768
const SOURCE_GROUPS = Object.freeze([
  { label: 'A-H', start: 'A', end: 'H' },
  { label: 'I-P', start: 'I', end: 'P' },
  { label: 'Q-Z', start: 'Q', end: 'Z' }
])

const SOURCE_LABELS: Record<string, string> = Object.freeze({
  applemusic: 'Apple Music',
  bandcamp: 'Bandcamp',
  deezer: 'Deezer',
  flowerytts: 'Flowery TTS',
  http: 'HTTP',
  jiosaavn: 'JioSaavn',
  local: 'Local',
  pandora: 'Pandora',
  soundcloud: 'SoundCloud',
  spotify: 'Spotify',
  speak: 'Speak',
  twitch: 'Twitch',
  vimeo: 'Vimeo',
  yandexmusic: 'Yandex Music',
  youtube: 'YouTube'
})

type SourcesSummary = {
  nodeName: string
  version: string
  sources: string[]
}

type TextComponent = { type: 10; content: string }
type DividerComponent = { type: 14; divider: true; spacing: 1 | 2 }

const formatSourceName = (source: string): string => {
  const normalized = source.trim().toLowerCase()
  if (!normalized) {
    return 'Unknown'
  }

  if (SOURCE_LABELS[normalized]) {
    return SOURCE_LABELS[normalized]
  }

  return normalized
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

async function getNodeSources(
  node: Node | null | undefined
): Promise<SourcesSummary> {
  if (!node) {
    return {
      nodeName: 'Unknown',
      version: 'Unknown',
      sources: [] as string[]
    }
  }

  const nodeName = String(
    node.options?.name || node.name || node.host || 'Unknown'
  )
  let info = node.info ?? null

  if (!info) {
    try {
      info = (await node.rest.getInfo()) ?? null
      node.info = info
    } catch {
      info = null
    }
  }

  const fingerprint = [
    info?.version?.semver ?? 'unknown-version',
    info?.buildTime ?? 'unknown-build'
  ].join(':')

  const cached = SOURCE_CACHE.get(nodeName)
  if (cached && cached.fingerprint === fingerprint) {
    return {
      nodeName,
      version: cached.version,
      sources: cached.sources
    }
  }

  const rawSources = Array.isArray(info?.sourceManagers)
    ? (info.sourceManagers as unknown[]).map((source) => String(source))
    : []

  const sources = [...new Set(rawSources)]
    .sort((a, b) => a.localeCompare(b))
    .map(formatSourceName)

  const version = String(info?.version?.semver || 'Unknown')

  SOURCE_CACHE.set(nodeName, {
    fingerprint,
    version,
    sources
  })

  return {
    nodeName,
    version,
    sources
  }
}

const groupSources = (sources: string[]) =>
  SOURCE_GROUPS.map((group) => ({
    label: group.label,
    sources: sources.filter((source) => {
      const firstChar = source.charAt(0).toUpperCase()

      return firstChar >= group.start && firstChar <= group.end
    })
  })).filter((group) => group.sources.length > 0)

const getTargetNodes = (ctx: CommandContext): Node[] => {
  const player = ctx.client.aqua.players.get(ctx.guildId as string)
  const playerNode = player?.nodes as Node | undefined

  if (playerNode) {
    return [playerNode]
  }

  const allNodes = Array.from(
    ctx.client.aqua.nodeMap.values() as Iterable<Node>
  )
  const connectedNodes = allNodes.filter((node) => node?.connected)

  return connectedNodes.length > 0 ? connectedNodes : allNodes
}

function createSourcesContainer(
  summary: SourcesSummary,
  options: {
    isCurrentPlayerNode: boolean
    page: number
    total: number
    t: typeof English
  }
): Container {
  const groupedSources = groupSources(summary.sources)
  const { t } = options
  const title = `### ${t.commands.sources}${options.total > 1 ? ` (${options.page}/${options.total})` : ''}`
  const scope = options.isCurrentPlayerNode
    ? t.player.nowPlaying
    : t.status.lavalinkNodes
  const compactSummary = `**${summary.nodeName}** • \`${summary.version}\` • ${t.playlist.source}: ${summary.sources.length} • ${scope}`
  const components: Array<TextComponent | DividerComponent> = [
    { type: 10, content: title },
    { type: 14, divider: true, spacing: 1 },
    { type: 10, content: compactSummary }
  ]

  if (!groupedSources.length) {
    components.push(
      { type: 14, divider: true, spacing: 1 },
      {
        type: 10,
        content: t.errors.notFound
      }
    )

    return new Container({
      components
    })
  }

  for (const group of groupedSources) {
    components.push(
      { type: 14, divider: true, spacing: 1 },
      {
        type: 10,
        content: `**${group.label}:** ${group.sources.join(', ')}`
      }
    )
  }

  return new Container({
    components
  })
}

class SourcesCommand extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    try {
      if (!(await safeDefer(ctx))) {
        return
      }

      const lang = getContextLanguage(ctx)
      const t = ctx.t.get(lang)
      const nodes = getTargetNodes(ctx)

      if (!nodes.length) {
        await ctx.editOrReply({
          components: [
            new Container({
              components: [
                { type: 10, content: '### Sources' },
                { type: 14, divider: true, spacing: 2 },
                {
                  type: 10,
                  content: `${t.status.lavalinkNodes}: ${t.errors.notFound}`
                }
              ]
            })
          ],
          flags: COMPONENTS_V2_FLAG
        })

        return
      }

      const summaries = await Promise.all(
        nodes.map((node) => getNodeSources(node))
      )
      const showingCurrentPlayerNode = !!ctx.client.aqua.players.get(
        ctx.guildId as string
      )?.nodes

      const containers = summaries.map((summary, index) =>
        createSourcesContainer(summary, {
          isCurrentPlayerNode: showingCurrentPlayerNode && index === 0,
          page: index + 1,
          total: summaries.length,
          t
        })
      )

      await ctx.editOrReply({
        components: containers,
        flags: COMPONENTS_V2_FLAG
      })
    } catch (error: unknown) {
      if (isExpiredInteraction(error)) {
        return
      }

      throw error
    }
  }
}

export default defineCommand(
  SourcesCommand,
  Declare({
    name: 'sources',
    description: English.commands.sources
  }),
  LocalesT(undefined, 'commands.sources')
)
