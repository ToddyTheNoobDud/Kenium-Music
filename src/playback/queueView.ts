import { type APIContainerComponent, Container } from 'seyfert'
import type { PlayerLike, TrackLike } from '../shared/helperTypes.ts'
import type { Translations } from '../shared/i18n.ts'
import { formatDuration, truncate } from '../shared/format.ts'
import { getTrackRequester } from './trackRequester.ts'

const TRACKS_PER_PAGE = 5
type Component = APIContainerComponent['components'][number]

export function queuePage(size: number, requested: number) {
  const pages = Math.max(1, Math.ceil(size / TRACKS_PER_PAGE))
  const page = Math.min(Math.max(1, requested), pages)
  const start = (page - 1) * TRACKS_PER_PAGE

  return { page, pages, start, end: Math.min(start + TRACKS_PER_PAGE, size) }
}

function trackMeta(track: TrackLike, t: Translations, showRequester = false) {
  const artist = truncate(track.info?.author ?? t.common.unknown, 36)
  const requester = showRequester && getTrackRequester(track.requester).id
  const credit = requester ? ` • ${t.player.requestedBy} <@${requester}>` : ''
  const length = track.info?.length ?? 0

  return `${t.player.author}: ${artist} • ${length > 0 ? formatDuration(length) : 'LIVE'}${credit}`
}

function progressBar(position: number, length: number) {
  if (length <= 0) {
    return '🔴 LIVE'
  }

  const ratio = Math.min(Math.max(position / length, 0), 1)
  const knob = Math.round(ratio * 17)

  return `${'─'.repeat(knob)}●${'─'.repeat(17 - knob)}`
}

function nowPlaying(
  track: TrackLike,
  position: number,
  t: Translations
): Component {
  const title = truncate(track.info?.title ?? t.common.unknown, 60)
  const length = track.info?.length ?? 0
  const percent = length > 0 ? Math.round((position / length) * 100) : 0
  const bar = progressBar(position, length)
  const duration = length > 0 ? formatDuration(length) : 'LIVE'
  const content = [
    `### ${t.queue.nowPlaying}`,
    `**[${title}](${track.info?.uri ?? '#'})**`,
    `-# ${trackMeta(track, t, true)}`,
    `\`${formatDuration(position)}\`  ${bar}  \`${duration}\`  **${percent}%**`
  ].join('\n')

  const url = track.info?.artworkUrl || track.thumbnail

  if (!url) {
    return { type: 10, content }
  }

  return {
    type: 9,
    components: [{ type: 10, content }],
    accessory: { type: 11, media: { url } }
  }
}

function pageButton(action: string, emoji: string, disabled: boolean) {
  return {
    type: 2,
    style: 2,
    emoji: { name: emoji },
    custom_id: `ignore_queue_${action}`,
    disabled
  } as const
}

function controls(
  player: PlayerLike,
  page: number,
  pages: number,
  t: Translations['queue']
): Component[] {
  return [
    {
      type: 1,
      components: [
        pageButton('first', '⏮️', page === 1),
        pageButton('prev', '◀️', page === 1),
        {
          type: 2,
          style: 1,
          emoji: { name: player.paused ? '▶️' : '⏸️' },
          custom_id: 'ignore_queue_playpause',
          label: player.paused ? t.resume : t.pause
        },
        pageButton('next', '▶️', page === pages),
        pageButton('last', '⏭️', page === pages)
      ]
    },
    { type: 14, divider: true, spacing: 1 },
    {
      type: 1,
      components: [
        {
          type: 2,
          style: player.loop ? 3 : 2,
          emoji: { name: '🔁' },
          custom_id: 'ignore_queue_loop',
          label: player.loop ? t.loopOn : t.loopOff
        },
        {
          type: 2,
          style: 1,
          emoji: { name: '🔄' },
          custom_id: 'ignore_queue_refresh',
          label: t.refresh
        },
        {
          type: 2,
          style: 4,
          emoji: { name: '🗑️' },
          custom_id: 'ignore_queue_clear',
          label: t.clear
        }
      ]
    }
  ]
}

export function emptyQueue(t: Translations['queue']) {
  return new Container({
    components: [
      { type: 10, content: t.queueEmpty },
      { type: 14, divider: true, spacing: 1 },
      { type: 10, content: t.noTracksInQueue },
      { type: 14, divider: true, spacing: 1 },
      { type: 10, content: t.tip }
    ]
  })
}

export function queueView(
  player: PlayerLike,
  requested: number,
  t: Translations
) {
  const size = player.queue.size
  const { page, pages, start, end } = queuePage(size, requested)
  const label = t.queue.page
    .replace('{current}', String(page))
    .replace('{total}', String(pages))
  const components: Component[] = [
    {
      type: 10,
      content: `## ${t.queue.title}\n-# ${label} • ${size} ${t.playlist.tracks}`
    },
    { type: 14, divider: true, spacing: 1 }
  ]

  if (player.current) {
    components.push(nowPlaying(player.current, player.position ?? 0, t))
  }

  if (size > 0) {
    const tracks = player.queue.toArray().slice(start, end)
    const lines = tracks.map((track: TrackLike, index: number) => {
      const title = truncate(track.info?.title ?? t.common.unknown, 52)
      const uri = track.info?.uri ?? '#'

      return `**${start + index + 1}.** [\`${title}\`](${uri})\n-# ${trackMeta(track, t)}`
    })
    const range =
      pages > 1 ? ` (${start + 1}-${end} ${t.common.of} ${size})` : ''
    components.push(
      { type: 14, divider: true, spacing: 1 },
      { type: 10, content: `### ${t.queue.comingUp}${range}` },
      {
        type: 10,
        content: lines.join('\n\n') || `*${t.queue.noTracksInQueue}*`
      }
    )
  }

  components.push(
    { type: 14, divider: true, spacing: 2 },
    ...controls(player, page, pages, t.queue)
  )

  return new Container({ components })
}
