import type { Command, SubCommand } from 'seyfert'

// Node strips types but leaves decorator syntax intact. Apply class
// decorators bottom-up, including replacements returned by Seyfert.
export function defineCommand<T extends new () => Command | SubCommand>(
  command: T,
  ...decorators: (ClassDecorator | ((target: T) => T))[]
): T {
  return decorators.reduceRight<T>(
    (target, decorate) => decorate(target) ?? target,
    command
  )
}
