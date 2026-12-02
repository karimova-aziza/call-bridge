"use client";

import { useState } from "react";
import type { LangCode } from "@/lib/langs";
import type { Term } from "@/lib/store";
import { UI } from "@/lib/ui";
import { clearVocabulary, readVocabulary } from "@/lib/vocabulary";
import { ReviewCards } from "./review-cards";

export function SavedVocabulary({ lang }: { lang: LangCode }) {
  const t = UI[lang];
  const [terms, setTerms] = useState<Term[] | null>(null);
  const [error, setError] = useState(false);

  const open = () => {
    try {
      setTerms(readVocabulary(lang));
      setError(false);
    } catch {
      setError(true);
    }
  };

  const clear = () => {
    if (!window.confirm(t.confirmClearVocabulary)) return;
    try {
      clearVocabulary(lang);
      setTerms([]);
      setError(false);
    } catch {
      setError(true);
    }
  };

  return (
    <section className="card">
      <button type="button" className="btn-again" onClick={terms ? () => setTerms(null) : open} aria-expanded={terms !== null}>
        {terms ? t.closeVocabulary : t.savedVocabulary}
      </button>
      {error && <p role="status">{t.vocabularyError}</p>}
      {terms && (terms.length ? (
        <>
          <ReviewCards terms={terms} t={t} title={t.savedVocabulary} />
          <button type="button" className="btn-again" onClick={clear}>{t.clearVocabulary}</button>
        </>
      ) : <p>{t.emptyVocabulary}</p>)}
    </section>
  );
}
