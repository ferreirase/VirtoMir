// UI language (ADR-0047). The English text is the key (gettext style): t('Start') looks it up
// in the active language and falls back to the English text, so an untranslated string is
// never blank. {name} placeholders are filled from vars. i18n.lang is reactive, so a
// language change updates the page in place (no reload).

import { dict as ptBR, nouns as ptBRNouns } from './locales/pt-BR'

export type Lang = 'en' | 'pt-BR'
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'pt-BR', label: 'Português (BR)' },
]

const KEY = 'virtomir.lang'
const DICTS: Record<Lang, Record<string, string>> = { en: {}, 'pt-BR': ptBR }
const NOUNS: Record<Lang, Record<string, string> | undefined> = { en: undefined, 'pt-BR': ptBRNouns }

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'pt-BR') return saved
  } catch {
    /* storage blocked: follow the browser */
  }
  // Only in a browser: Node (tests) also has a navigator, with the machine's locale, and some
  // tests stub window for the router, so look for a document.
  return typeof document !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en'
}

/** Reactive: whatever calls t() in a template or a $derived follows a language change.
 *  A value computed once (a constant list) needs a getter or $derived to follow it too. */
export const i18n = $state({ lang: initial() })

function markDocument() {
  if (typeof document !== 'undefined') document.documentElement.lang = i18n.lang
}
markDocument()

export function setLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l)
  } catch {
    /* not remembered; still switch for this page */
  }
  i18n.lang = l
  markDocument()
}

/** Translate an English UI string; {name} placeholders come from vars. */
export function t(s: string, vars?: Record<string, unknown>): string {
  let out = DICTS[i18n.lang][s] ?? s
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m))
  return out
}

/** The noun that goes after n in the active language, or undefined when it has none for it. */
export function nounAfter(n: number, one: string): string | undefined {
  const forms = NOUNS[i18n.lang]?.[one]?.split('|')
  return forms && pickForm(i18n.lang, n, forms)
}

/** forms: one | more, or one | few | many (Russian). */
export function pickForm(l: string, n: number, forms: string[]): string {
  const rule = new Intl.PluralRules(l).select(n)
  if (rule === 'one') return forms[0]
  return rule === 'few' && forms.length > 2 ? forms[1] : forms[forms.length - 1]
}
