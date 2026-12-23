import {
  ActionRow,
  Button,
  ButtonStyle,
  type CommandContext,
  Container,
  Section,
  Separator,
  Spacing,
  TextDisplay,
  Thumbnail
} from 'seyfert'

import type { Translations } from '../shared/i18n.ts'

const ACCENT_COLOR = '#100e09'
const ERROR_COLOR = '#e74c3c'
export type LyricLine = {
  line: string
  timestamp?: number
  range?: { start: number; end?: number }
}

const divider = () => new Separator().setDivider(true).setSpacing(Spacing.Small)
export const cleanLyricText = (text: string) => text.replace(/\s+/g, ' ').trim()
export const errorContainer = (
  msg: string,
  lang: string,
  ctx: CommandContext
) =>
  new Container()
    .setColor(ERROR_COLOR)
    .addComponents(
      new TextDisplay().setContent(`## [X] ${ctx.t.get(lang).karaoke.error}`),
      divider(),
      new TextDisplay().setContent(msg)
    )

export const endedContainer = (
  reason: 'stopped' | 'finished' | 'error' | 'changed',
  t: Translations
) =>
  new Container()
    .setColor(ERROR_COLOR)
    .addComponents(
      new TextDisplay().setContent(`## ${t.karaoke.sessionEnded}`),
      divider(),
      new TextDisplay().setContent(t.karaoke[reason])
    )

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
    parts.push(viewportLine(past, 'past'), '')
  }

  parts.push(viewportLine(currentLine, 'current'))

  if (next) {
    parts.push('', `-# ${t.common.next}`, viewportLine(next, 'next'))
  } else if (lineIndex === lines.length - 1) {
    parts.push('', `-# ${t.karaoke.final}`)
  }

  return parts.join('\n')
}

export type KaraokeDetails = {
  t: Translations
  artist: string
  artworkUrl?: string
  title: string
  uri?: string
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

  const linked = details.uri
    ? `[${details.title}](${details.uri})`
    : details.title
  const headerText = `## KARAOKE\n**${linked}**\n-# ${details.artist || t.common.unknown}  •  ${t.lyrics.syncedLyrics}`
  const header = details.artworkUrl
    ? new Section()
        .addComponents(new TextDisplay().setContent(headerText))
        .setAccessory(new Thumbnail().setMedia(details.artworkUrl))
    : new TextDisplay().setContent(headerText)

  if (!lines.length) {
    return new Container()
      .setColor(ACCENT_COLOR)
      .addComponents(
        header,
        divider(),
        new TextDisplay().setContent(t.karaoke.noLyricsAvailable)
      )
  }

  const content = viewport(t, lines, lineIndex)

  if (content === null) {
    return new Container()
      .setColor(ACCENT_COLOR)
      .addComponents(new TextDisplay().setContent('...'))
  }

  return new Container()
    .setColor(ACCENT_COLOR)
    .addComponents(
      header,
      divider(),
      new TextDisplay().setContent(content),
      divider(),
      new ActionRow().addComponents(stop)
    )
}
