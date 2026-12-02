"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Caption } from "@/lib/captions";

const columns = [
  { lang: "uz", name: "Oʻzbekcha", waiting: "Nutqni kutmoqdamiz…" },
  { lang: "ru", name: "Русский", waiting: "Ожидаем начала речи…" },
] as const;

export default function ProjectorDisplay() {
  const { id } = useParams<{ id: string }>();
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const response = await fetch(`/api/captions/${id}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Caption display unavailable.");
        const data = await response.json() as { captions: Caption[] };
        setCaptions(data.captions);
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 1200);
      }
    };
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id]);

  return (
    <main className="caption-display">
      {error && <p role="status">Could not refresh captions. Retrying…</p>}
      <div className="caption-columns">
        {columns.map(({ lang, name, waiting }) => (
          <section key={lang} lang={lang}>
            <h1>{name}</h1>
            {captions.length ? captions.map((caption) => (
              <p key={caption.id}>{caption[lang]}</p>
            )) : <p>{waiting}</p>}
          </section>
        ))}
      </div>
    </main>
  );
}
