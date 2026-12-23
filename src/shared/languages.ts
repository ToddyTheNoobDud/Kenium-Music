export const AVAILABLE_LANGUAGES = Object.freeze({
  en: 'English',
  br: 'Português (Brasil)',
  es: 'Español (ES)',
  hi: 'Hindi (IN)',
  fr: 'French (FR)',
  ar: 'Arabic (AR)',
  bn: 'Bengali (BD)',
  ru: 'Russian (RU)',
  ja: 'Japanese (JP)',
  tr: 'Turkish (TR)',
  th: 'Thai (TH)'
})

export function isValidLang(
  lang: string
): lang is keyof typeof AVAILABLE_LANGUAGES {
  return Object.hasOwn(AVAILABLE_LANGUAGES, lang)
}
