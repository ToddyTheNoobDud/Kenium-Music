import {
  type APIMenuActionItemComponentWithCustomId,
  type APIOverflowMenuGroup,
  ButtonStyle,
  ComponentType,
  Container,
  MenuActionItemStyle,
  type RESTAPIContainerComponents,
  Spacing,
  ThumbnailSize
} from 'seyfert'
import { cleanMarkdown, formatDuration, trackLabel } from '../shared/format.ts'
import type { PlayerLike, TrackLike } from '../shared/helperTypes.ts'
import type { Translations } from '../shared/i18n.ts'
import { getTrackRequester } from './trackRequester.ts'

const TRACKS_PER_PAGE = 5
const text = (content: string) =>
  ({ type: ComponentType.TextDisplay, content }) as const
const divider = {
  type: ComponentType.Separator,
  divider: true,
  spacing: Spacing.Small
} as const

export function queuePage(size: number, requested: number) {
  const pages = Math.max(1, Math.ceil(size / TRACKS_PER_PAGE))
  const page = Math.min(Math.max(1, requested), pages)
  const start = (page - 1) * TRACKS_PER_PAGE

  return { page, pages, start, end: Math.min(start + TRACKS_PER_PAGE, size) }
}

function progress(position: number, length: number) {
  const elapsed = Math.max(0, Math.min(position, length))
  const knob = Math.round((elapsed / length) * 17)
  const bar = `${'─'.repeat(knob)}●${'─'.repeat(17 - knob)}`

  return `\`${formatDuration(elapsed)}\` ${bar} \`${formatDuration(length)}\``
}

function trackLength(track: TrackLike) {
  if (track.isStream || track.info?.isStream) {
    return 0
  }

  const length = track.info?.length ?? track.length ?? track.duration ?? 0

  return Number.isFinite(length) && length > 0 ? length : 0
}

function trackRow(
  track: TrackLike,
  t: Translations,
  row: { position: number } | { number: number; startsAt?: number }
): RESTAPIContainerComponents {
  const info = track.info ?? track
  const label = trackLabel(info.title || t.common.unknown, info.uri)
  const artist = cleanMarkdown(info.author || t.common.unknown, 36)
  const length = trackLength(track)
  const duration = length > 0 ? formatDuration(length) : 'LIVE'
  const current = 'position' in row
  let content: string

  if (current) {
    const requester = getTrackRequester(track.requester).id
    const credit = requester
      ? `\n-# ${t.player.requestedBy} <@${requester}>`
      : ''
    const time = length > 0 ? progress(row.position, length) : duration
    content = `## ${label}\n${artist}\n${time}${credit}`
  } else {
    const number = String(row.number).padStart(2, '0')
    const time = row.startsAt
      ? ` · <t:${Math.floor(row.startsAt / 1000)}:t>`
      : ''
    content = `\`${number}\`  **${label}**\n-# ${artist} · ${duration}${time}`
  }

  const url = info.artworkUrl || track.thumbnail

  if (!url || !/^https?:\/\//i.test(url)) {
    return text(content)
  }

  return {
    type: ComponentType.Section,
    components: [text(content)],
    accessory: {
      type: ComponentType.Thumbnail,
      size: current ? ThumbnailSize.Large : ThumbnailSize.Small,
      media: { url }
    }
  }
}

function button(
  action: 'prev' | 'next' | 'playpause',
  label: string,
  disabled: boolean
) {
  return {
    type: ComponentType.Button,
    custom_id: `ignore_queue_${action}`,
    label,
    disabled,
    style: action === 'playpause' ? ButtonStyle.Primary : ButtonStyle.Secondary
  } as const
}

function menuItem(
  action: string,
  label: string,
  disabled = false
): APIMenuActionItemComponentWithCustomId {
  return {
    type: ComponentType.MenuActionItem,
    custom_id: `ignore_queue_${action}`,
    label,
    disabled,
    style:
      action === 'clear'
        ? MenuActionItemStyle.Danger
        : MenuActionItemStyle.Default
  }
}

export function emptyQueue(t: Translations['queue']) {
  return new Container({
    components: [
      text(`## ${t.queueEmpty}`),
      text(t.noTracksInQueue),
      text(`-# ${t.tip}`)
    ]
  })
}

export function queueView(
  player: PlayerLike,
  requested: number,
  t: Translations
) {
  const size = player.queue.size

  if (!size && !player.current) {
    return emptyQueue(t.queue)
  }

  const { page, pages, start, end } = queuePage(size, requested)
  const q = t.queue
  const pageLabel = (target: number) =>
    q.page
      .replace('{current}', String(target))
      .replace('{total}', String(pages))
  const components: RESTAPIContainerComponents[] = []

  if (player.current) {
    components.push(
      trackRow(player.current, t, { position: player.position ?? 0 })
    )

    if (size) {
      components.push(divider)
    }
  }

  if (size) {
    const pagination = pages > 1 ? ` · ${pageLabel(page)}` : ''
    components.push(text(`### ${q.title} · ${size}${pagination}`))
    const tracks = player.queue.toArray()
    const length = player.current && trackLength(player.current)
    const elapsed = player.position ?? 0
    let startsAt =
      player.playing &&
      !player.paused &&
      !player.loop &&
      length &&
      length > elapsed
        ? Date.now() + length - elapsed
        : undefined

    for (let index = startsAt ? 0 : start; index < end; index++) {
      const track = tracks[index]

      if (!track) {
        break
      }

      if (index >= start) {
        components.push(trackRow(track, t, { number: index + 1, startsAt }))
      }

      const duration = trackLength(track)
      startsAt = startsAt && duration ? startsAt + duration : undefined
    }
  }

  components.push(divider)

  const controls = []
  const groups: APIOverflowMenuGroup[] = [
    {
      components: [
        menuItem('refresh', q.refresh),
        menuItem('loop', player.loop ? q.loopOn : q.loopOff)
      ]
    }
  ]

  if (pages > 1) {
    controls.push(
      button('prev', t.common.previous, page === 1),
      button('next', t.common.next, page === pages)
    )
  }

  if (pages > 2) {
    groups.push({
      components: [
        menuItem('first', pageLabel(1), page === 1),
        menuItem('last', pageLabel(pages), page === pages)
      ]
    })
  }

  groups.push({ components: [menuItem('clear', q.clear)] })
  controls.push(
    button('playpause', player.paused ? q.resume : q.pause, !player.current),
    { type: ComponentType.OverflowMenu, groups } as const
  )
  components.push({ type: ComponentType.ActionRow, components: controls })

  return new Container({ components })
}
