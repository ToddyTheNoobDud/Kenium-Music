import {
  Command,
  type CommandContext,
  createStringOption,
  Declare,
  LocalesT,
  Options
} from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import {
  getContextLanguage,
  getLanguageChoices,
  getLanguageDisplayName
} from '../../shared/i18n.ts'
import { safeDefer } from '../../shared/interactions.ts'
import { setGuildLang } from '../../storage/guildSettings.ts'

const options = {
  language: createStringOption({
    description: English.options.language,
    locales: { description: 'options.language' },
    required: true,
    choices: getLanguageChoices()
  })
}

class LanguageCommand extends Command {
  public override async run(
    ctx: CommandContext<typeof options>
  ): Promise<void> {
    if (!(await safeDefer(ctx, true))) {
      return
    }

    if (!ctx.guildId) {
      await ctx.editOrReply({
        content: ctx.t.get('en').errors.serverOnly,
        flags: 64
      })

      return
    }

    try {
      const { language } = ctx.options
      const currentLang = getContextLanguage(ctx)
      const currentTranslations = ctx.t.get(currentLang)

      const displayName = getLanguageDisplayName(language)

      if (currentLang === language) {
        await ctx.editOrReply({
          content: currentTranslations.success.settingAlreadySet.replace(
            '{lang}',
            displayName
          ),
          flags: 64
        })

        return
      }

      const success = setGuildLang(ctx.guildId, language)
      const translations = ctx.t.get(language)
      const content = success
        ? translations.success.languageSet.replace('{lang}', displayName)
        : currentTranslations.errors.databaseError

      await ctx.editOrReply({ content, flags: 64 })
    } catch (error) {
      console.error('Error in language command:', error)
      const currentLang = getContextLanguage(ctx)
      const t = ctx.t.get(currentLang)
      await ctx.editOrReply({
        content: t.errors.general,
        flags: 64
      })
    }
  }
}

export default defineCommand(
  LanguageCommand,
  Declare({
    name: 'language',
    description: English.commands.language,
    defaultMemberPermissions: ['Administrator']
  }),
  LocalesT(undefined, 'commands.language'),
  Options(options)
)
