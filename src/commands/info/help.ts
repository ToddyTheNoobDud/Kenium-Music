import {
  type ButtonInteraction,
  Command,
  type CommandContext,
  Container,
  Declare,
  LocalesT
} from 'seyfert'
import English from '../../languages/en.ts'
import { EMBED_COLOR } from '../../shared/constants.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import type { Translations } from '../../shared/i18n.ts'
import { getContextLanguage } from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'

const COMMANDS_PER_PAGE = 4
const EPHEMERAL_FLAG = 64 | 32768

type CommandLike = { name: keyof Translations['commands'] }

const HELP_CATEGORIES = [
  'start',
  'playback',
  'queue',
  'library',
  'tools',
  'system'
] as const
type HelpCategoryId = (typeof HELP_CATEGORIES)[number]

type ButtonComponent = {
  type: 2
  custom_id: string
  label: string
  style: 1 | 2 | 3 | 4
  disabled?: boolean
}

type ActionRowComponent = {
  type: 1
  components: ButtonComponent[]
}

type TextDisplayComponent = {
  type: 10
  content: string
}

type DividerComponent = {
  type: 14
  divider: true
  spacing: 1 | 2
}

const START_COMMANDS = new Set([
  'play',
  'search',
  'queue',
  'skip',
  'nowplaying',
  'help'
])

const CATEGORY_COMMANDS: Record<
  Exclude<HelpCategoryId, 'start'>,
  Set<string>
> = {
  playback: new Set([
    '247',
    'autoplay',
    'filters',
    'karaoke',
    'loop',
    'lyrics',
    'nowplaying',
    'pause',
    'play',
    'play-file',
    'previous',
    'resume',
    'seek',
    'skip',
    'stop',
    'tts',
    'volume'
  ]),
  queue: new Set(['clear', 'jump', 'queue', 'remove', 'roulette', 'shuffle']),
  library: new Set(['export', 'grab', 'import', 'playlists']),
  tools: new Set([
    'changelog',
    'help',
    'invite',
    'ping',
    'search',
    'sources',
    'status'
  ]),
  system: new Set(['destroy', 'language', 'restart'])
}

class HelpCommand extends Command {
  public override async run(ctx: CommandContext) {
    if (!(await safeDefer(ctx, true))) {
      return
    }

    const lang = getContextLanguage(ctx)
    const t = ctx.t.get(lang)
    const commands = Array.from(
      ctx.client.commands.values as Iterable<CommandLike>
    ).sort((a: CommandLike, b: CommandLike) => a.name.localeCompare(b.name))

    const registeredCommands = await ctx.client.proxy
      .applications(ctx.client.applicationId)
      .commands.get()

    const commandMap = new Map(
      registeredCommands.map((cmd) => [cmd.name, cmd.id])
    )

    let category: HelpCategoryId = 'start'
    let page = 0

    const container = this._buildContainer(
      commands,
      commandMap,
      category,
      page,
      ctx,
      t
    )

    const message = await ctx.editOrReply(
      { components: [container], flags: EPHEMERAL_FLAG },
      true
    )

    const collector = message.createComponentCollector({
      filter: (i) => i.user.id === ctx.author.id && i.isButton(),
      idle: 60_000,
      onStop: async () => {
        const disabled = this._buildContainer(
          commands,
          commandMap,
          category,
          page,
          ctx,
          t,
          true
        )
        await message.edit({ components: [disabled] }).catch(() => null)
      }
    })

    for (const entry of HELP_CATEGORIES) {
      collector.run(
        `ignore_help_cat_${entry}`,
        async (i: ButtonInteraction) => {
          category = entry
          page = 0
          const updated = this._buildContainer(
            commands,
            commandMap,
            category,
            page,
            ctx,
            t
          )
          await i.update({ components: [updated] })
        }
      )
    }

    collector.run('ignore_help_prev', async (i: ButtonInteraction) => {
      page = Math.max(page - 1, 0)
      const updated = this._buildContainer(
        commands,
        commandMap,
        category,
        page,
        ctx,
        t
      )
      await i.update({ components: [updated] })
    })

    collector.run('ignore_help_next', async (i: ButtonInteraction) => {
      const totalPages = this._getTotalPages(commands, category)
      page = Math.min(page + 1, totalPages - 1)
      const updated = this._buildContainer(
        commands,
        commandMap,
        category,
        page,
        ctx,
        t
      )
      await i.update({ components: [updated] })
    })
  }

  private _getCommandsForCategory(
    commands: CommandLike[],
    category: HelpCategoryId
  ) {
    if (category === 'start') {
      return commands.filter((command) => START_COMMANDS.has(command.name))
    }

    const names = CATEGORY_COMMANDS[category]

    return commands.filter((command) => names.has(command.name))
  }

  private _getTotalPages(commands: CommandLike[], category: HelpCategoryId) {
    const categoryCommands = this._getCommandsForCategory(commands, category)

    return Math.max(1, Math.ceil(categoryCommands.length / COMMANDS_PER_PAGE))
  }

  private _formatCommandEntry(
    command: CommandLike,
    commandMap: Map<string, string>,
    t: Translations
  ) {
    const name = command.name
    const description = t.commands[name]
    const id = commandMap.get(name)

    return `**${id ? `</${name}:${id}>` : `/${name}`}**\n-# ${description}`
  }

  private _buildCategoryRows(
    category: HelpCategoryId,
    t: Translations,
    disabled: boolean
  ): ActionRowComponent[] {
    const rows = [HELP_CATEGORIES.slice(0, 3), HELP_CATEGORIES.slice(3)]

    return rows.map((row) => ({
      type: 1,
      components: row.map((entry) => ({
        type: 2,
        custom_id: `ignore_help_cat_${entry}`,
        label: entry === 'queue' ? t.queue.title : t.help[entry],
        style: entry === category ? 1 : 2,
        disabled
      }))
    }))
  }

  private _buildPaginationRow(
    page: number,
    totalPages: number,
    t: Translations,
    disabled: boolean
  ): ActionRowComponent {
    return {
      type: 1,
      components: [
        {
          type: 2,
          custom_id: 'ignore_help_prev',
          label: t.common.previous,
          style: 2,
          disabled: disabled || page === 0
        },
        {
          type: 2,
          custom_id: 'ignore_help_next',
          label: t.common.next,
          style: 2,
          disabled: disabled || page >= totalPages - 1
        }
      ]
    }
  }

  private _buildContainer(
    commands: CommandLike[],
    commandMap: Map<string, string>,
    category: HelpCategoryId,
    page: number,
    _ctx: CommandContext,
    t: Translations,
    disabled = false
  ) {
    const currentCategory =
      category === 'queue' ? t.queue.title : t.help[category]
    const categoryCommands = this._getCommandsForCategory(commands, category)
    const totalPages = Math.max(
      1,
      Math.ceil(categoryCommands.length / COMMANDS_PER_PAGE)
    )
    const safePage = Math.min(page, totalPages - 1)
    const start = safePage * COMMANDS_PER_PAGE
    const chunk = categoryCommands.slice(start, start + COMMANDS_PER_PAGE)

    const quickStart =
      category === 'start'
        ? `-# ${t.commands.play} · \`/play\` → \`/search\` → \`/queue\``
        : null

    const commandEntries =
      chunk.length > 0
        ? chunk.flatMap((command, index) => {
            const rows: Array<TextDisplayComponent | DividerComponent> = [
              {
                type: 10,
                content: this._formatCommandEntry(command, commandMap, t)
              }
            ]

            if (index < chunk.length - 1) {
              rows.push({ type: 14, divider: true, spacing: 1 })
            }

            return rows
          })
        : [
            {
              type: 10,
              content: `-# ${t.errors.notFound}`
            } satisfies TextDisplayComponent
          ]

    return new Container({
      components: [
        {
          type: 10,
          content: `## ${t.help.commands} · ${currentCategory}${totalPages > 1 ? ` (${safePage + 1}/${totalPages})` : ''}\n-# ${t.help.summary[category]}`
        },
        ...this._buildCategoryRows(category, t, disabled),
        { type: 14, divider: true, spacing: 1 },
        ...(quickStart
          ? ([
              { type: 10, content: quickStart },
              { type: 14, divider: true, spacing: 1 }
            ] as Array<TextDisplayComponent | DividerComponent>)
          : []),
        ...commandEntries,
        ...(totalPages > 1
          ? ([
              { type: 14, divider: true, spacing: 1 },
              this._buildPaginationRow(safePage, totalPages, t, disabled)
            ] as Array<DividerComponent | ActionRowComponent>)
          : [])
      ],
      accent_color: EMBED_COLOR
    })
  }
}

export default defineCommand(
  HelpCommand,
  Declare({
    name: 'help',
    description: English.commands.help
  }),
  LocalesT(undefined, 'commands.help')
)
