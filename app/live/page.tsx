"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Session = { id: string; key: string };
const segmentMs = 6000;

export default function LiveCaptions() {
  const [session, setSession] = useState<Session | null>(null);
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [upload, setUpload] = useState<{
    file: File;
    phase: "processing" | "published" | "empty" | "failed" | "invalid";
    message?: string;
  } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const mounted = useRef(false);
  const queue = useRef(Promise.resolve());
  const queued = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop.current?.();
    };
  }, []);

  const create = async () => {
    try {
      const key = crypto.randomUUID();
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
      const id = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      setSession({ id, key });
    } catch {
      setError("Open Call Bridge over HTTPS to create a caption session.");
    }
  };

  const send = (file: Blob, name: string, reportError: (message: string) => void = setError, reportResult?: (published: boolean) => void) => {
    if (!mounted.current || !session || !file.size) return;
    if (queued.current >= 3) {
      reportError("Translation fell behind. The audio could not be queued.");
      return;
    }
    queued.current += 1;
    setPending(queued.current);
    queue.current = queue.current.then(async () => {
      try {
        const form = new FormData();
        form.append("audio", file, name);
        const response = await fetch(`/api/captions/${session.id}`, {
          method: "POST",
          headers: { "x-presenter-key": session.key },
          body: form,
          signal: AbortSignal.timeout(60000),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          reportError(response.status === 413 ? "Choose an audio clip under 4 MB." :
            result?.error ?? "Could not publish captions.");
          return;
        }
        reportResult?.(response.status !== 204);
      } catch {
        reportError("Could not reach the caption server. Try again.");
      } finally {
        queued.current -= 1;
        setPending(queued.current);
      }
    });
  };

  const uploadAudio = (file: File) => {
    if (!file.size || file.size > 4_000_000) {
      setUpload({ file, phase: "invalid", message: file.size ?
        "This file is too large. Choose an audio clip under 4 MB." :
        "This file is empty. Choose another audio clip." });
      return;
    }
    setUpload({ file, phase: "processing" });
    send(file, file.name,
      (message) => setUpload({ file, phase: "failed", message }),
      (published) => setUpload({ file, phase: published ? "published" : "empty" }),
    );
  };

  const start = async () => {
    if (starting || recording) return;
    setStarting(true);
    setError("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mic = stream;
      let active = true;
      let timer: ReturnType<typeof setTimeout>;
      let recorder: MediaRecorder;

      stop.current = () => {
        active = false;
        clearTimeout(timer);
        if (recorder?.state === "recording") recorder.stop();
        mic.getTracks().forEach((track) => track.stop());
        stop.current = null;
        setRecording(false);
      };

      const recordSegment = () => {
        try {
          recorder = new MediaRecorder(mic);
          const parts: Blob[] = [];
          recorder.ondataavailable = ({ data }) => parts.push(data);
          recorder.onstop = () => {
            const type = parts[0]?.type ?? recorder.mimeType;
            const extension = type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : "webm";
            send(new Blob(parts, { type }), `speech.${extension}`);
            if (active) recordSegment();
          };
          recorder.onerror = () => {
            setError("The browser stopped recording audio.");
            stop.current?.();
          };
          recorder.start();
          timer = setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, segmentMs);
        } catch {
          setError("The browser could not record this audio input.");
          stop.current?.();
        }
      };

      mic.getAudioTracks().forEach((track) => track.addEventListener("ended", () => {
        if (!active) return;
        setError("The audio input was disconnected.");
        stop.current?.();
      }));
      setRecording(true);
      recordSegment();
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setError("Could not access a microphone. Check your browser permissions and audio input.");
    } finally {
      setStarting(false);
    }
  };

  const displayPath = session ? `/live/display/${session.id}` : "";
  return (
    <main className="home">
      <Link href="/">← Conversation</Link>
      <h1>Live Captions</h1>
      <p>English audio → Uzbek and Russian captions</p>
      <section className="card live-controls">
        {!session ? (
          <button type="button" className="btn-primary" onClick={create}>Create caption session</button>
        ) : (
          <>
            <a href={displayPath} target="_blank" rel="noopener noreferrer">Open projector display ↗</a>
            <button type="button" className="topic-chip" onClick={async () => {
              try {
                await navigator.clipboard.writeText(new URL(displayPath, window.location.origin).href);
                setCopied(true);
              } catch {
                setError("Open the projector display and copy its address from the browser.");
              }
            }}>{copied ? "Link copied" : "Copy projector link"}</button>
            <p>Audio is sent to Groq for transcription and translation. Anyone with the display link can read the captions.</p>
            <button type="button" className="btn-primary" disabled={starting || upload?.phase === "processing"} onClick={recording ? () => stop.current?.() : start}>
              {recording ? "Stop microphone" : starting ? "Starting microphone…" : "Start microphone"}
            </button>
            <label>
              Choose an English audio clip under 4 MB to upload automatically
              <input type="file" accept="audio/*,.webm,.mp4"
                disabled={recording || starting || upload?.phase === "processing"}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) uploadAudio(file);
                }} />
            </label>
            {upload && (
              <div role="status" className="upload-status">
                <strong>{upload.file.name}</strong>
                <p>{upload.message ?? {
                  processing: "Uploading and processing audio…",
                  published: "Captions published. Check the projector display.",
                  empty: "No speech was detected in this clip.",
                  failed: "The upload failed.",
                  invalid: "Choose another audio clip.",
                }[upload.phase]}</p>
              </div>
            )}
            {upload?.phase === "failed" && (
              <button type="button" className="topic-chip" disabled={recording || starting}
                onClick={() => uploadAudio(upload.file)}>Retry upload</button>
            )}
            <p role="status">{recording ? "Microphone on" : "Microphone off"}{pending > 0 && ` · Processing ${pending}`}</p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}
