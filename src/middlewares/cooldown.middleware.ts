import type { CooldownResult } from '@slipher/cooldown'
import { type AnyContext, createMiddleware, Formatter } from 'seyfert'
import { getContextLanguage } from '../shared/i18n.ts'

export const cooldownMiddleware = createMiddleware<
  CooldownResult | undefined,
  AnyContext
>(async ({ context, next, stop }) => {
  const result = await context.cooldown.consume()

  if (!result || result.allowed) {
    return next(result)
  }

  const t = context.t.get(getContextLanguage(context))
  await context.write({
    content: t.errors.cooldown.replace(
      '{time}',
      Formatter.timestamp(result.retryAfter)
    ),
    flags: 64
  })
  stop()
})
