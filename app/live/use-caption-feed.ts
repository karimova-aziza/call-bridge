"use client";

import { useEffect, useState } from "react";
import type { Caption } from "@/lib/captions";

export function useCaptionFeed(id: string) {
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

  return { captions, error };
}
