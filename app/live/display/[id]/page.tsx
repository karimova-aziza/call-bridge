"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { captionAudiencePath, captionLanguages } from "@/lib/captions";
import { useCaptionFeed } from "../../use-caption-feed";

export default function ProjectorDisplay() {
  const { id } = useParams<{ id: string }>();
  const { captions, error } = useCaptionFeed(id);
  const audiencePath = captionAudiencePath(id);
  const [qr, setQr] = useState<{ path: string; src: string } | null>(null);

  useEffect(() => {
    let active = true;
    const url = new URL(audiencePath, window.location.origin).href;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 4, width: 360 })
      .then((src) => {
        if (active) setQr({ path: audiencePath, src });
      })
      .catch(() => {
        // The text link still opens the audience view if QR generation fails.
      });
    return () => { active = false; };
  }, [audiencePath]);

  return (
    <main className="caption-display">
      <header className="caption-share">
        <a href={audiencePath} target="_blank" rel="noopener noreferrer">
          {qr?.path === audiencePath && (
            <Image src={qr.src} width={168} height={168} unoptimized alt="" />
          )}
          <span>Scan for captions on your phone</span>
        </a>
      </header>
      {error && <p role="status">Could not refresh captions. Retrying…</p>}
      <div className="caption-columns">
        {captionLanguages.map(({ lang, name, waiting }) => (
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
