"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { captionLanguages } from "@/lib/captions";
import { useCaptionFeed } from "../../use-caption-feed";

const labels = {
  uz: { title: "Jonli subtitrlar", language: "Subtitr tili", retry: "Aloqa uzildi. Qayta ulanmoqda…" },
  ru: { title: "Субтитры в прямом эфире", language: "Язык субтитров", retry: "Связь потеряна. Переподключение…" },
};

export default function AudienceCaptions() {
  const { id } = useParams<{ id: string }>();
  const [selected, setSelected] = useState<(typeof captionLanguages)[number]>(captionLanguages[0]);
  const { captions, error } = useCaptionFeed(id);
  const t = labels[selected.lang];

  return (
    <main className="caption-display caption-audience" lang={selected.lang}>
      <h1>{t.title}</h1>
      <div className="caption-language-picker" role="group" aria-label={t.language}>
        {captionLanguages.map((language) => (
          <button key={language.lang} type="button" lang={language.lang}
            aria-pressed={selected.lang === language.lang} onClick={() => setSelected(language)}>
            {language.name}
          </button>
        ))}
      </div>
      {error && <p role="status">{t.retry}</p>}
      <section className="caption-audience-feed" aria-live="polite">
        {captions.length ? captions.map((caption) => (
          <p key={caption.id}>{caption[selected.lang]}</p>
        )) : <p>{selected.waiting}</p>}
      </section>
    </main>
  );
}
