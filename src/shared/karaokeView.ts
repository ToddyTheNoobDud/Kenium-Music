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
  reason: 'stopped' | 'finished' | 'error' | 'changed'
) =>
  new Container().setColor(ERROR_COLOR).addComponents(
    new TextDisplay().setContent('## KARAOKE STAGE'),
    divider(),
    new TextDisplay().setContent(
      {
        stopped: 'Session stopped by a user.',
        finished: 'Track finished. Stage lights down.',
        error: 'The karaoke display has been closed.',
        changed: 'Track changed. Karaoke closed to avoid stale lyrics.'
      }[reason]
    )
  )

const viewportLine = (line: LyricLine, kind: 'past' | 'current' | 'next') => {
  const t = cleanLyricText(line.line) || '...'

  return kind === 'current' ? `## ${t}` : `-# ${t}`
}

function viewport(lines: LyricLine[], lineIndex: number) {
  if (lineIndex < 0) {
    const preview = lines
      .slice(0, 2)
      .map((line) => viewportLine(line, 'next'))
      .join('\n')

    return `### Mic check\n-# First line coming up\n\n${preview}`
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
    parts.push('', '-# UP NEXT', viewportLine(next, 'next'))
  } else if (lineIndex === lines.length - 1) {
    parts.push('', '-# FINAL LINE  •  bring it home')
  }

  return parts.join('\n')
}

export const karaokeContainer = (
  details: { artist: string; artworkUrl?: string; title: string; uri?: string },
  lines: LyricLine[],
  lineIndex: number
) => {
  const stop = new Button()
    .setCustomId('ignore_karaoke-stop')
    .setLabel('Stop')
    .setStyle(ButtonStyle.Secondary)

  const linked = details.uri
    ? `[${details.title}](${details.uri})`
    : details.title
  const headerText = `## KARAOKE\n**${linked}**\n-# ${details.artist || 'Unknown artist'}  •  synchronized lyrics`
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
        new TextDisplay().setContent(
          'No time-synced lyrics available for this track.'
        )
      )
  }

  const content = viewport(lines, lineIndex)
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
