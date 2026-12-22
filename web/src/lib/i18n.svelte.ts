// UI language (ADR-0047). The English text is the key (gettext style): t('Start') looks it up
// in the active language and falls back to the English text, so an untranslated string is
// never blank. {name} placeholders are filled from vars. i18n.lang is reactive, so a
// language change updates the page in place.

import { pt } from './locales/pt'

export type Lang = 'en' | 'pt'
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'pt', label: 'Português (BR)' },
]

const KEY = 'virtomir.lang'
const DICTS: Record<Lang, Record<string, string>> = { en: {}, pt }

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'pt') return saved
  } catch {
    /* storage blocked: follow the browser */
  }
  // Only in a browser: Node (tests) also has a navigator, with the machine's locale, and some
  // tests stub window for the router, so look for a document.
  return typeof document !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

/** Reactive: whatever calls t() in a template or a $derived follows a language change.
 *  A value computed once (a constant list) needs a getter or $derived to follow it too. */
export const i18n = $state({ lang: initial() })

function markDocument() {
  if (typeof document !== 'undefined') document.documentElement.lang = i18n.lang === 'pt' ? 'pt-BR' : i18n.lang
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
