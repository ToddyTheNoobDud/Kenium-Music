import type { Client, CommandContext } from 'seyfert'
import { getGuildLang } from '../storage/guildSettings.ts'
import { AVAILABLE_LANGUAGES, isValidLang } from './languages.ts'

export type Translations = ReturnType<CommandContext['t']['get']>

export const languageConfig = {
  default: 'en',
  aliases: {
    en: ['en-US', 'en-GB'],
    br: ['pt-BR'],
    es: ['es-ES', 'es-419']
  }
} satisfies Parameters<Client['setServices']>[0]['langs']

export const getContextLanguage = (ctx: { guildId?: string | null }): string =>
  ctx.guildId ? getGuildLang(ctx.guildId) : 'en'

export const getContextTranslations = (ctx: CommandContext): Translations => {
  const lang = getContextLanguage(ctx)

  try {
    return ctx.t.get(lang)
  } catch {
    return ctx.t.get('en')
  }
}

export const getLanguageDisplayName = (lang: string): string =>
  isValidLang(lang) ? AVAILABLE_LANGUAGES[lang] : lang

export const getLanguageChoices = () =>
  Object.entries(AVAILABLE_LANGUAGES).map(([value, name]) => ({ name, value }))
