"use client";

import { useState } from "react";
import type { LangCode } from "@/lib/langs";
import type { Term } from "@/lib/store";
import type { UI } from "@/lib/ui";

export function ReviewCards({
  terms,
  t,
  title = t.reviewTitle,
}: {
  terms: Term[];
  t: (typeof UI)[LangCode];
  title?: string;
}) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [score, setScore] = useState(0);

  const done = i >= terms.length;
  const card = terms[Math.min(i, terms.length - 1)];
  const front = card.original || card.word;
  const hasMeaning = card.word.toLowerCase() !== front.toLowerCase();

  const mark = (ok: boolean) => {
    if (ok) setScore((n) => n + 1);
    setFlipped(false);
    setI((n) => n + 1);
  };
  const restart = () => {
    setI(0);
    setFlipped(false);
    setScore(0);
  };

  return (
    <section className="review" aria-label={title}>
      <div className="review-head">
        <span>{title}</span>
        <span className="review-count">
          {done ? terms.length : i + 1} / {terms.length}
        </span>
      </div>

      {!done ? (
        <>
          <button
            className={`flash${flipped ? " flash--back" : ""}`}
            onClick={() => setFlipped((f) => !f)}
          >
            {!flipped ? (
              <>
                <span className="flash-term">{front}</span>
                <span className="flash-hint">{t.tapReveal}</span>
              </>
            ) : (
              <>
                <span className="flash-small">{front}</span>
                {hasMeaning && <span className="flash-meaning">{card.word}</span>}
                <span className="flash-explain">{card.explanation}</span>
              </>
            )}
          </button>

          {flipped ? (
            <div className="flash-actions">
              <button className="flash-no" onClick={() => mark(false)}>
                {t.notYet}
              </button>
              <button className="flash-yes" onClick={() => mark(true)}>
                {t.knew}
              </button>
            </div>
          ) : (
            <p className="review-hint">{t.reviewHint}</p>
          )}
        </>
      ) : (
        <div className="review-done">
          <div className="review-score">
            {t.reviewScore
              .replace("{n}", String(score))
              .replace("{total}", String(terms.length))}
          </div>
          <button className="btn-again" onClick={restart}>
            {t.reviewAgain}
          </button>
        </div>
      )}
    </section>
  );
}
