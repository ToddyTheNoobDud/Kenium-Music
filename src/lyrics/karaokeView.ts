import {
  ActionRow,
  Button,
  ButtonStyle,
  Container,
  MediaGallery,
  MediaGalleryItem,
  Section,
  Separator,
  Spacing,
  TextDisplay,
  Thumbnail
} from 'seyfert'

import type { Translations } from '../shared/i18n.ts'

export type LyricLine = {
  line: string
  timestamp?: number
  range?: { start: number; end?: number }
}

const divider = () => new Separator().setDivider(true).setSpacing(Spacing.Small)
export const cleanLyricText = (text: string) => text.replace(/\s+/g, ' ').trim()
export const errorContainer = (msg: string, t: Translations) =>
  new Container().addComponents(
    new TextDisplay().setContent(`### ${t.karaoke.label}\n${msg}`)
  )

export type KaraokeEnd =
  'finished' | 'error' | 'changed' | { stoppedBy: string }

export function endedContainer(details: KaraokeDetails, reason: KaraokeEnd) {
  const { karaoke } = details.t
  const status =
    typeof reason === 'object'
      ? karaoke.stopped.replace('{user}', `<@${reason.stoppedBy}>`)
      : reason === 'error'
        ? karaoke.sessionEnded
        : `${karaoke.sessionEnded} · ${karaoke[reason]}`

  return new Container().addComponents(
    songHeader(details),
    divider(),
    new TextDisplay().setContent(status)
  )
}

const viewportLine = (line: LyricLine, kind: 'past' | 'current' | 'next') => {
  const t = cleanLyricText(line.line) || '...'

  return kind === 'current' ? `## ${t}` : `-# ${t}`
}

function viewport(t: Translations, lines: LyricLine[], lineIndex: number) {
  if (lineIndex < 0) {
    const preview = lines
      .slice(0, 2)
      .map((line) => viewportLine(line, 'next'))
      .join('\n')

    return `### ${t.common.loading}\n\n${preview}`
  }

  const currentLine = lines[lineIndex]

  if (!currentLine) {
    return null
  }

  const past = lineIndex > 0 ? lines[lineIndex - 1] : undefined
  const next = lines[lineIndex + 1]

  const parts: string[] = []

  if (past) {
    parts.push(viewportLine(past, 'past'))
  }

  parts.push(viewportLine(currentLine, 'current'))

  if (next) {
    parts.push('', viewportLine(next, 'next'))
  } else if (lineIndex === lines.length - 1) {
    parts.push('', `-# ${t.karaoke.final}`)
  }

  return parts.join('\n')
}

export type KaraokeDetails = {
  t: Translations
  artist: string
  artworkUrl?: string
  bannerUrl?: string
  title: string
  uri?: string
}

function songHeader(
  { t, title, artist, artworkUrl, uri }: KaraokeDetails,
  stop?: Button
) {
  const linked = uri ? `[${title}](${uri})` : title
  const text = new TextDisplay().setContent(
    `### ${linked}\n-# ${artist || t.common.unknown} · ${t.karaoke.label}`
  )

  const accessory = stop ?? (artworkUrl && new Thumbnail().setMedia(artworkUrl))

  return accessory
    ? new Section().addComponents(text).setAccessory(accessory)
    : text
}

export const karaokeContainer = (
  details: KaraokeDetails,
  lines: LyricLine[],
  lineIndex: number
) => {
  const { t } = details
  const stop = new Button()
    .setCustomId('ignore_karaoke-stop')
    .setLabel(t.karaoke.stop)
    .setStyle(ButtonStyle.Secondary)

  const content = lines.length
    ? (viewport(t, lines, lineIndex) ?? '...')
    : t.karaoke.noLyricsAvailable
  if (details.bannerUrl && lines.length) {
    return new Container().addComponents(
      new MediaGallery().addItems(
        new MediaGalleryItem().setMedia(details.bannerUrl)
      ),
      songHeader(details, stop),
      divider(),
      new TextDisplay().setContent(content)
    )
  }

  const card = new Container().addComponents(
    songHeader(details),
    divider(),
    new TextDisplay().setContent(content)
  )

  if (lines.length) {
    card.addComponents(divider(), new ActionRow().addComponents(stop))
  }

  return card
}
