import {
  type APIButtonComponentWithCustomId,
  ButtonStyle,
  ComponentType,
  Container,
  type Message,
  MessageFlags,
  type RESTAPIContainerComponents,
  Spacing,
  type UsingClient,
  type WebhookMessage
} from 'seyfert'
import English from '../languages/en.ts'
import { MUSIC_PLATFORMS, PLAYBACK_E } from '../shared/emojis.ts'
import type { PlayerLike, QueueLike, TrackLike } from '../shared/helperTypes.ts'
import { getContextLanguage } from '../shared/i18n.ts'
import { bannerName, cancelBanners, getBanner } from './preview.ts'
import { getTrackRequester } from './trackRequester.ts'

const NOW_PLAYING_FLAGS =
  MessageFlags.IsComponentsV2 | MessageFlags.SuppressNotifications
const MAX_TITLE_LENGTH = 60
const TITLE_SANITIZE_RE = /[^\w\s\-_.]/g
type NowPlayingMessage = Message | WebhookMessage | null | undefined
type CardOwner = Pick<PlayerLike, 'nowPlayingMessage'>
type CardClient = Partial<Pick<UsingClient, 't'>>

export const getQueueLength = (queue?: QueueLike<TrackLike> | null) =>
  queue?.size ?? 0

type QueueSourceLike<TTrack> =
  { queue?: Pick<QueueLike<TTrack>, 'size' | 'toArray'> } | null | undefined

export const getTrackTitle = (track: TrackLike | null | undefined) =>
  track?.info?.title || track?.title || ''

export const getQueueItems = <TTrack = TrackLike>(
  player: QueueSourceLike<TTrack>
): TTrack[] => player?.queue?.toArray() ?? []

export const getQueueSize = (player: QueueSourceLike<TrackLike>): number =>
  player?.queue?.size ?? 0

export const truncateText = (
  text: string | undefined,
  maxLength = MAX_TITLE_LENGTH
) => {
  if (!text) {
    return ''
  }

  if (text.length <= maxLength) {
    return text
  }

  const processed = String(text).replace(TITLE_SANITIZE_RE, '').trim()

  if (processed.length <= maxLength) {
    return processed
  }

  return `${processed.slice(0, maxLength - 3).trimEnd()}...`
}

function button(
  id: keyof typeof PLAYBACK_E,
  style: APIButtonComponentWithCustomId['style'] = ButtonStyle.Secondary
) {
  return {
    type: ComponentType.Button as const,
    emoji: { name: PLAYBACK_E[id] },
    style,
    custom_id: id
  }
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const wideCharacter =
  /[MWmw\p{Emoji_Presentation}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff01-\uff60\uffe0-\uffe6\ufe0f]/u

// Approximate Discord's heading width, leaving a margin inside the 480 px cover.
function titleWidth(letter: string) {
  if (wideCharacter.test(letter)) {
    return 20
  }

  if (/^[ ilI.,'!:|]$/.test(letter)) {
    return 6
  }

  return /^\p{Lu}/u.test(letter) ? 14 : 11
}

function displayTitle(title = 'Unknown') {
  const limit = 460

  if (title.length * 20 <= limit) {
    return title
  }

  let width = 0
  let end = 0
  for (const { segment, index } of graphemes.segment(title)) {
    width += titleWidth(segment)

    if (width > limit) {
      return `${title.slice(0, end).trimEnd()}...`
    }

    if (width <= limit - 18) {
      end = index + segment.length
    }
  }

  return title
}

export const createNowPlayingEmbed = (
  player: Partial<PlayerLike>,
  track: TrackLike,
  client: CardClient,
  controls = true,
  artworkUrl = existingBanner(player, track)
) => {
  const requester = getTrackRequester(track.requester)
  const t = client.t?.(getContextLanguage(player)).get() ?? English

  return createNowPlayingContainer({
    requestedBy: t.player.requestedBy,
    queueLabel: t.queue.title,
    paused: player.paused,
    endsLabel: player.paused ? undefined : t.player.ends,
    position: player.position,
    volume: player.volume,
    loop: player.loop,
    queueLength: getQueueLength(player.queue),
    title: displayTitle(track.title || track.info?.title),
    author: track.author ?? track.info?.author,
    uri: track.uri,
    length: track.length,
    requesterName: requester.username || 'Unknown',
    artworkUrl,
    controls
  })
}

function existingBanner(player: CardOwner, track: TrackLike) {
  const message = player.nowPlayingMessage as NowPlayingMessage

  if (!message) {
    return
  }

  const filename = `${bannerName(track)}.jpg`
  const attachment = message.attachments?.find(
    (file) => file.filename === filename
  )

  if (attachment?.url) {
    return attachment.url
  }

  // Discord can return the image only in the V2 gallery.
  const container = message.components?.[0]?.toJSON()

  if (container?.type !== ComponentType.Container) {
    return
  }

  const gallery = container.components.find(
    (item) => item.type === ComponentType.MediaGallery
  )
  const url = gallery?.items[0]?.media.url

  if (url && URL.parse(url)?.pathname.endsWith(`/${filename}`)) {
    return url
  }
}

export async function resolveBanner(
  player: Partial<PlayerLike>,
  track: TrackLike,
  controls = false
) {
  const existing = existingBanner(player, track)
  const file = existing
    ? undefined
    : await getBanner(track, controls ? player : undefined)
  const url = file ? `attachment://${file.data.filename}` : (existing ?? '')

  return { url, file }
}

export async function startCard(
  player: Partial<PlayerLike>,
  track: TrackLike,
  client: CardClient,
  controls = true
) {
  const { url, file } = await resolveBanner(player, track, controls)
  const body = {
    components: [createNowPlayingEmbed(player, track, client, controls, url)],
    flags: controls ? NOW_PLAYING_FLAGS : MessageFlags.IsComponentsV2,
    allowed_mentions: { parse: [] }
  }

  return file ? { ...body, files: [file] } : body
}

const publications = new WeakMap<
  CardOwner,
  { writing?: Promise<NowPlayingMessage> }
>()

export async function publishCard(
  player: PlayerLike,
  track: TrackLike,
  client: Pick<UsingClient, 'messages' | 't'>,
  channel: string
) {
  const publication = { writing: publications.get(player)?.writing }
  publications.set(player, publication)
  cancelBanners(player, track)
  const current = () =>
    publications.get(player) === publication &&
    !player.destroyed &&
    player.current === track

  // Only Discord writes serialize. The next track can fetch its cover immediately.
  try {
    const [body] = await Promise.all([
      startCard(player, track, client),
      publication.writing
    ])

    if (!current()) {
      return false
    }

    const previous = player.nowPlayingMessage as NowPlayingMessage
    let message: NowPlayingMessage

    if (previous) {
      // Only a track change can clear the previous cover.
      const replace = !('files' in body) && !existingBanner(player, track)
      publication.writing = previous
        .edit(replace ? { ...body, attachments: [] } : body)
        .catch(() => null)
      message = await publication.writing
    }

    if (!current()) {
      return false
    }

    if (!message) {
      publication.writing = client.messages
        .write(channel, body)
        .catch(() => null)
      message = await publication.writing

      if (!current()) {
        await message?.delete().catch(() => {})

        return false
      }
    }

    player.nowPlayingMessage = message

    return !!message
  } finally {
    if (publications.get(player) === publication) {
      publications.delete(player)
    }
  }
}

export const updateNowPlayingEmbed = async (
  player: PlayerLike,
  client: CardClient
) => {
  const message = player.nowPlayingMessage as NowPlayingMessage
  const track = player.current

  if (!message || !track) {
    player.nowPlayingMessage = null

    return
  }

  try {
    const body = await startCard(player, track, client)

    if (player.current !== track || player.nowPlayingMessage !== message) {
      return
    }

    const edited = await message.edit(body)

    if (player.current === track && player.nowPlayingMessage === message) {
      player.nowPlayingMessage = edited
    }
  } catch {
    if (player.nowPlayingMessage === message) {
      player.nowPlayingMessage = null
    }
  }
}

export const deleteNowPlayingMessage = async (
  player: CardOwner | null | undefined
): Promise<void> => {
  const message = player?.nowPlayingMessage as NowPlayingMessage

  if (player) {
    publications.delete(player)
    cancelBanners(player)
    player.nowPlayingMessage = null
  }

  if (!message) {
    return
  }

  await message.delete().catch(() => {})
}

type NowPlayingUIOptions = {
  queueLabel?: string
  endsLabel?: string
  position?: number
  volume?: number
  loop?: PlayerLike['loop']
  queueLength?: number
  title?: string
  author?: string
  controls?: boolean
  paused?: boolean
  requestedBy?: string
  uri?: string | null
  length?: number
  requesterName?: string
  artworkUrl?: string
}

function formatTime(ms: number) {
  const seconds = Math.floor(ms / 1000)

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function playbackProgress(options: NowPlayingUIOptions) {
  const { position = 0, length = 0 } = options
  const elapsed = Math.max(0, position)

  if (length <= 0 || !Number.isFinite(length)) {
    return `\`${formatTime(elapsed)}\``
  }

  const played = Math.min(elapsed, length)
  const steps = 46
  const filled = Math.round((steps * played) / length)
  const bar = `${'━'.repeat(filled)}●${'─'.repeat(steps - filled)}`

  return `\`${formatTime(played)}\` ${bar} \`${formatTime(length)}\``
}

function platformLink(uri?: string | null) {
  if (!uri || !URL.canParse(uri)) {
    return ''
  }

  const { hostname, protocol } = new URL(uri)

  if (protocol !== 'http:' && protocol !== 'https:') {
    return ''
  }

  const platform = (
    ['youtube', 'soundcloud', 'spotify', 'deezer'] as const
  ).find(
    (name) => hostname === `${name}.com` || hostname.endsWith(`.${name}.com`)
  )
  const name = platform
    ? MUSIC_PLATFORMS[platform].name
    : hostname === 'youtu.be'
      ? 'YouTube'
      : hostname

  return `[${name}](${uri})`
}

function playbackDetails(options: NowPlayingUIOptions) {
  const {
    volume = 0,
    loop,
    queueLength,
    endsLabel,
    length = 0,
    position = 0
  } = options
  const speaker = volume === 0 ? '🔇' : volume < 50 ? '🔈' : '🔊'
  const details = [platformLink(options.uri), `${speaker} ${volume}%`]

  if (queueLength) {
    details.push(`${options.queueLabel ?? English.queue.title}: ${queueLength}`)
  }

  if (endsLabel && Number.isFinite(length) && length > Math.max(0, position)) {
    const end = Math.floor((Date.now() + length - Math.max(0, position)) / 1000)
    details.push(`${endsLabel} <t:${end}:R>`)
  }

  if (loop === 'track' || loop === 1) {
    details.push(PLAYBACK_E.loop_one)
  } else if (loop === 'queue' || loop === 2) {
    details.push(PLAYBACK_E.loop)
  }

  return details.filter(Boolean).join('  ·  ')
}

const text = (content: string) =>
  ({ type: ComponentType.TextDisplay, content }) as const
const divider = {
  type: ComponentType.Separator,
  divider: true,
  spacing: Spacing.Small
} as const

export function createNowPlayingContainer(options: NowPlayingUIOptions) {
  const {
    title = 'Unknown',
    author,
    artworkUrl,
    controls,
    paused,
    requestedBy = English.player.requestedBy,
    requesterName = 'Unknown'
  } = options
  const heading = text(`## ${title}${author ? `\n${author}` : ''}`)
  const components: RESTAPIContainerComponents[] = []

  if (artworkUrl) {
    components.push({
      type: ComponentType.MediaGallery,
      items: [{ media: { url: artworkUrl } }]
    })
  }

  components.push(
    heading,
    divider,
    text(playbackProgress(options)),
    text(playbackDetails(options))
  )

  if (controls) {
    components.push({
      type: ComponentType.ActionRow,
      components: [
        button('volume_down'),
        button('previous'),
        paused
          ? button('resume', ButtonStyle.Success)
          : button('pause', ButtonStyle.Primary),
        button('skip'),
        button('volume_up')
      ]
    })
  }

  components.push(divider, text(`-# ${requestedBy} **${requesterName}**`))

  return new Container({ components })
}
