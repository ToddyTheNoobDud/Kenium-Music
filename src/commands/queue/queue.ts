import { Cooldown } from '@slipher/cooldown'
import {
  Command,
  type CommandContext,
  type ComponentInteraction,
  Declare,
  LocalesT,
  Middlewares
} from 'seyfert'
import English from '../../languages/en.ts'
import { resyncKaraokeSession } from '../../lyrics/karaokeSession.ts'
import { canUsePlayerControl } from '../../playback/playback.ts'
import { emptyQueue, queuePage, queueView } from '../../playback/queueView.ts'
import { dropPendingPlaylistLoads } from '../../playlists/playback.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { isExpiredInteraction } from '../../shared/errorGuard.ts'
import type { PlayerLike } from '../../shared/helperTypes.ts'
import { getContextLanguage, type Translations } from '../../shared/i18n.ts'
import type { ControlInteraction } from '../../shared/interactions.ts'

const EPHEMERAL_FLAG = 64 | 32768
const actions = [
  'first',
  'prev',
  'next',
  'last',
  'refresh',
  'playpause',
  'loop',
  'clear'
] as const
type QueueAction = (typeof actions)[number]

function destination(action: QueueAction, page: number, size: number) {
  switch (action) {
    case 'first':
    case 'clear':
      return 1
    case 'prev':
      return page - 1
    case 'next':
      return page + 1
    case 'last':
      return queuePage(size, page).pages
    default:
      return page
  }
}

export async function showQueue(
  ctx: CommandContext | ControlInteraction,
  player: PlayerLike,
  t: Translations
) {
  if (!player.queue.size && !player.current) {
    await ctx.editOrReply({
      components: [emptyQueue(t.queue)],
      flags: EPHEMERAL_FLAG
    })

    return
  }

  const message = await ctx.editOrReply(
    { components: [queueView(player, 1, t)], flags: EPHEMERAL_FLAG },
    true
  )

  if (!message?.id) {
    return
  }

  // A stopped collector cannot publish an edit after a pending voice check.
  let page: number | null = 1
  const owner = 'interaction' in ctx ? ctx.interaction.user.id : ctx.user.id
  const collector = message.createComponentCollector({
    idle: 180_000,
    filter: (i) =>
      i.user.id === owner && (i.isButton() || i.isMenuActionItem()),
    onStop: () => {
      page = null
      message.edit({ components: [] }).catch(() => null)
    }
  })

  async function navigate(
    interaction: ComponentInteraction,
    action: QueueAction
  ) {
    await interaction.deferUpdate()
    const guildId = interaction.guildId ?? ctx.guildId
    const live = guildId ? ctx.client.aqua.players.get(guildId) : undefined

    if (!live || live.destroyed || page === null) {
      return
    }

    const mutating =
      action === 'playpause' || action === 'loop' || action === 'clear'

    if (mutating && !(await canUsePlayerControl(interaction, guildId, live))) {
      return
    }

    if (page === null || live.destroyed) {
      return
    }

    if (action === 'playpause') {
      await live.pause(!live.paused)
      resyncKaraokeSession(live, 'state')
    } else if (action === 'loop') {
      live.setLoop(live.loop ? 0 : 1)
    } else if (action === 'clear') {
      dropPendingPlaylistLoads(live)
      live.queue.clear()
    }

    if (page === null) {
      return
    }

    const requested = destination(action, page, live.queue.size)
    page = queuePage(live.queue.size, requested).page
    await interaction.editOrReply({
      components: [queueView(live, page, t)],
      flags: EPHEMERAL_FLAG
    })
  }

  for (const action of actions) {
    collector.run<ComponentInteraction>(
      `ignore_queue_${action}`,
      async (interaction) => {
        try {
          await navigate(interaction, action)
        } catch (error) {
          if (!isExpiredInteraction(error)) {
            throw error
          }
        }
      }
    )
  }
}

class QueueCommand extends Command {
  public override async run(ctx: CommandContext): Promise<void> {
    const t = ctx.t.get(getContextLanguage(ctx))
    try {
      const player = ctx.client.aqua.players.get(
        ctx.interaction.guildId as string
      )

      if (!player) {
        await ctx.editOrReply({
          content: t.queue.noActivePlayerFound,
          flags: EPHEMERAL_FLAG
        })

        return
      }

      await showQueue(ctx, player, t)
    } catch (error) {
      if (isExpiredInteraction(error)) {
        return
      }

      try {
        await ctx.editOrReply({
          content: t.queue.errorDisplayingQueue,
          flags: EPHEMERAL_FLAG
        })
      } catch {}
    }
  }
}

export default defineCommand(
  QueueCommand,
  Cooldown.user(60000, { uses: 2 }),
  Declare({ name: 'queue', description: English.commands.queue }),
  LocalesT(undefined, 'commands.queue'),
  Middlewares(['cooldown', 'checkPlayer', 'checkVoice'])
)
