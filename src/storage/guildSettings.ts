import { isValidLang } from '../shared/languages.ts'
import { getDatabase, settingsCache } from './collections.ts'

export interface GuildSettings {
  guildId: string
  twentyFourSevenEnabled: boolean
  voiceChannelId: string | null
  textChannelId: string | null
  lang: string | null
  last247DisableReason?: string | null
}

class DatabaseError extends Error {
  override cause?: unknown

  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'DatabaseError'
    this.cause = cause
  }
}

class ValidationError extends Error {
  field: string | null = null
  value: unknown = null
  constructor(message: string, field?: string, value?: unknown) {
    super(message)
    this.name = 'ValidationError'
    this.field = field || null
    this.value = value
  }
}

const GUILD_ID_RE = /^\d{17,20}$/
const isValidGuildId = (guildId: string) => GUILD_ID_RE.test(guildId)

const createDefaultSettings = (guildId: string): GuildSettings => ({
  guildId,
  twentyFourSevenEnabled: false,
  voiceChannelId: null,
  textChannelId: null,
  lang: 'en'
})

export const getGuildSettings = (guildId: string) => {
  if (!isValidGuildId(guildId)) {
    throw new ValidationError('Invalid guild ID format', 'guildId', guildId)
  }

  const cached = settingsCache.get(guildId)

  if (cached) {
    return { ...cached }
  }

  try {
    type Row = Omit<GuildSettings, 'twentyFourSevenEnabled'> & {
      enabled247: number
    }
    const row = getDatabase()
      .db.query<Row>(`
      SELECT guildId, enabled247, voiceChannelId, textChannelId,
             language AS lang, disableReason AS last247DisableReason
      FROM guild_settings WHERE guildId = ?
    `)
      .get(guildId)
    const settings = createDefaultSettings(guildId)

    if (row) {
      const { enabled247, ...fields } = row
      Object.assign(settings, fields, {
        twentyFourSevenEnabled: Boolean(enabled247)
      })
    }

    settingsCache.set(guildId, { ...settings })

    return { ...settings }
  } catch (error) {
    throw new DatabaseError('Failed to retrieve guild settings', error)
  }
}

export const updateGuildSettingsSync = (
  guildId: string,
  updates: Partial<GuildSettings>
) => {
  if (!isValidGuildId(guildId)) {
    throw new ValidationError('Invalid guild ID format', 'guildId', guildId)
  }

  try {
    const next = { ...getGuildSettings(guildId), ...updates, guildId }
    getDatabase()
      .db.query(`
      INSERT INTO guild_settings
        (guildId, enabled247, voiceChannelId, textChannelId, language, disableReason)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(guildId) DO UPDATE SET
        enabled247 = excluded.enabled247, voiceChannelId = excluded.voiceChannelId,
        textChannelId = excluded.textChannelId, language = excluded.language,
        disableReason = excluded.disableReason
    `)
      .run(
        guildId,
        Number(next.twentyFourSevenEnabled),
        next.voiceChannelId,
        next.textChannelId,
        next.lang,
        next.last247DisableReason ?? null
      )
    settingsCache.set(guildId, { ...next })

    return { ...next }
  } catch (error) {
    throw new DatabaseError('Failed to update guild settings', error)
  }
}

export const isTwentyFourSevenEnabled = (guildId: string): boolean => {
  try {
    return getGuildSettings(guildId).twentyFourSevenEnabled
  } catch (error) {
    console.error('[db_helper] Failed to check 24/7 for', guildId, error)

    return false
  }
}

export const get247ChannelIds = (guildId: string) => {
  try {
    const settings = getGuildSettings(guildId)

    return settings.twentyFourSevenEnabled && settings.voiceChannelId
      ? {
          voiceChannelId: settings.voiceChannelId,
          textChannelId: settings.textChannelId || null
        }
      : null
  } catch (error) {
    console.error('[db_helper] Unexpected error:', error)

    return null
  }
}

export const getGuildLang = (guildId: string): string => {
  try {
    const lang = String(getGuildSettings(guildId).lang || 'en')

    return isValidLang(lang) ? lang : 'en'
  } catch (error) {
    console.error('[db_helper] Failed to get language for', guildId, error)

    return 'en'
  }
}

export const setGuildLang = (guildId: string, lang: string): boolean => {
  if (!isValidGuildId(guildId)) {
    throw new ValidationError('Invalid guild ID format', 'guildId', guildId)
  }

  if (!isValidLang(lang)) {
    throw new ValidationError('Invalid language code', 'lang', lang)
  }

  try {
    updateGuildSettingsSync(guildId, { lang })

    return true
  } catch (error) {
    console.error('[db_helper] Failed to set language for', guildId, error)

    return false
  }
}

export const purgeInvalidSettings = async () => {
  try {
    return getDatabase()
      .db.query(`
      DELETE FROM guild_settings WHERE length(guildId) NOT BETWEEN 17 AND 20
        OR guildId GLOB '*[^0-9]*'
    `)
      .run().changes
  } catch (err) {
    console.error('[DatabaseHelper] Failed to purge invalid settings:', err)
  }

  return 0
}

export const getAll247Settings = () => {
  try {
    return getDatabase()
      .db.query<{
        guildId: string
        voiceChannelId: string
        textChannelId: string | null
      }>(`
      SELECT guildId, voiceChannelId, NULLIF(textChannelId, '') AS textChannelId
      FROM guild_settings WHERE enabled247 = 1 AND voiceChannelId IS NOT NULL
        AND voiceChannelId != ''
    `)
      .all()
  } catch (error) {
    console.error('[db_helper] Failed to get all 24/7 settings:', error)

    return []
  }
}
