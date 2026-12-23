import { inspect } from 'node:util'
import { Logger, LogLevels } from 'seyfert'

const colors = process.stdout.isTTY && !process.env.NO_COLOR
const muted = '166;151;154'
const cream = '250;230;209'
const rose = '243;163;179'
const levels = {
  [LogLevels.Debug]: muted,
  [LogLevels.Info]: cream,
  [LogLevels.Warn]: '255;194;105',
  [LogLevels.Error]: '255;119;126',
  [LogLevels.Fatal]: '255;119;126'
}

function tint(rgb: string, text: string) {
  return colors ? `\x1b[38;2;${rgb}m${text}\x1b[0m` : text
}

export function setupLogging() {
  const aqua = new Logger({ name: 'AquaLink', logLevel: LogLevels.Info })
  Logger.customize((logger, level, args) => {
    const time = new Date().toTimeString().slice(0, 8)
    const ram = (process.memoryUsage.rss() / 1024 ** 2).toFixed(1).padStart(6)
    const source = logger.name.replace(/^\[|\]$/g, '').padEnd(8)
    const label = LogLevels[level].toUpperCase().padEnd(5)
    const prefix = [
      tint(muted, `${time}  ${ram} MiB`),
      tint(levels[level], label),
      tint(logger === aqua ? rose : cream, source),
      tint(muted, '│')
    ].join('  ')

    // AquaLink sends structured fields before the message.
    if (logger === aqua && typeof args[0] === 'object' && args.length === 2) {
      return [
        prefix,
        args[1],
        tint(muted, inspect(args[0], { breakLength: Infinity }))
      ]
    }

    return [prefix, ...args]
  })

  return aqua
}
