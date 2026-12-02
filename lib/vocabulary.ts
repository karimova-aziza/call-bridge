import type { LangCode } from "./langs";
import type { Term } from "./store";

const storageKey = (lang: LangCode) => `call-bridge:vocabulary:${lang}`;

export function vocabularyKey(term: Term) {
  return (term.original?.trim() || term.word.trim()).normalize("NFC").toLowerCase();
}

export function readVocabulary(lang: LangCode): Term[] {
  const raw = localStorage.getItem(storageKey(lang));
  if (!raw) return [];

  const terms: unknown = JSON.parse(raw);
  if (!Array.isArray(terms)) return [];
  return terms.filter((term): term is Term =>
    !!term && typeof term.word === "string" && typeof term.explanation === "string" &&
    (term.original === undefined || typeof term.original === "string"),
  );
}

export function saveVocabulary(lang: LangCode, terms: Term[]) {
  const saved = new Map(readVocabulary(lang).map((term) => [vocabularyKey(term), term]));
  for (const { original, word, explanation } of terms) {
    saved.set(vocabularyKey({ original, word, explanation }), { original, word, explanation });
  }
  localStorage.setItem(storageKey(lang), JSON.stringify([...saved.values()]));
}

export function clearVocabulary(lang: LangCode) {
  localStorage.removeItem(storageKey(lang));
}
