"use client";

import Link from "next/link";
import Image from "next/image";
import { Wordmark } from "../components/wordmark";
import { captionAudiencePath, captionContextCount } from "@/lib/captions";
import { useEffect, useRef, useState } from "react";

type Session = { id: string; key: string };

export default function LiveCaptions() {
  const [session, setSession] = useState<Session | null>(null);
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [upload, setUpload] = useState<{
    file: File;
    phase: "processing" | "published" | "empty" | "failed" | "invalid";
    message?: string;
  } | null>(null);
  const stop = useRef<((flush?: boolean) => void) | null>(null);
  const mounted = useRef(false);
  const queue = useRef(Promise.resolve());
  const queued = useRef(0);
  const recentTranscripts = useRef<string[]>([]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop.current?.(false);
    };
  }, []);

  const create = async () => {
    try {
      const key = crypto.randomUUID();
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
      const id = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      recentTranscripts.current = [];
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
        for (const transcript of recentTranscripts.current) {
          form.append("context", transcript);
        }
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
        if (response.status === 204) {
          reportResult?.(false);
          return;
        }
        const { transcript } = await response.json();
        if (typeof transcript === "string" && transcript) {
          recentTranscripts.current = [...recentTranscripts.current, transcript].slice(-captionContextCount);
        }
        reportResult?.(true);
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
    if (starting || stopping || recording) return;
    setStarting(true);
    setError("");
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      await context.resume();
      await context.audioWorklet.addModule("/caption-recorder.js");
      if (!mounted.current) {
        await context.close();
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        await context.close();
        return;
      }

      const audio = context;
      const mic = stream;
      const source = audio.createMediaStreamSource(mic);
      const recorder = new AudioWorkletNode(audio, "caption-recorder", {
        channelCount: 1,
        channelCountMode: "explicit",
      });
      let flushTimeout: ReturnType<typeof setTimeout> | undefined;
      let flushing = false;
      const close = () => {
        clearTimeout(flushTimeout);
        source.disconnect();
        recorder.disconnect();
        recorder.port.close();
        mic.getTracks().forEach((track) => track.stop());
        void audio.close();
        stop.current = null;
        if (mounted.current) {
          setRecording(false);
          setStopping(false);
        }
      };
      stop.current = (flush = true) => {
        if (!flush) {
          close();
          return;
        }
        if (flushing) return;
        flushing = true;
        setStopping(true);
        mic.getTracks().forEach((track) => track.stop());
        recorder.port.postMessage("stop");
        flushTimeout = setTimeout(close, 1000);
      };
      recorder.port.onmessage = ({ data }) => {
        if (data === "stopped") close();
        else if (data instanceof ArrayBuffer) send(new Blob([data], { type: "audio/wav" }), "speech.wav");
      };
      recorder.onprocessorerror = () => {
        setError("The browser stopped recording audio.");
        close();
      };
      mic.getAudioTracks().forEach((track) => track.addEventListener("ended", () => {
        setError("The audio input was disconnected.");
        stop.current?.();
      }));
      source.connect(recorder).connect(audio.destination);
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") void context.close();
      if (mounted.current) {
        setError("Could not start live audio. Check your microphone permissions and audio input.");
      }
    } finally {
      if (mounted.current) setStarting(false);
    }
  };

  const displayPath = session ? `/live/display/${session.id}` : "";
  return (
    <main className="entry">
      <header className="entry-header">
        <Wordmark />
        <nav className="entry-modes" aria-label="Call Bridge">
          <Link className="entry-mode" href="/">Conversation</Link>
          <span className="entry-mode" aria-current="page">Live Captions</span>
        </nav>
      </header>
      <div className="entry-layout">
        <section className="home-hero">
          <h1 className="home-tagline">Live Captions</h1>
          <p className="home-sub">English audio → Uzbek and Russian captions</p>
          <Image
            className="home-illustration"
            src="/live-captions-illustration.webp"
            width={420}
            height={164}
            alt=""
            unoptimized
          />
        </section>
        <section className="card live-controls">
          {!session ? (
            <button type="button" className="btn-primary" onClick={create}>Create caption session</button>
          ) : (
            <>
              <div className="live-display-links">
                <a href={displayPath} target="_blank" rel="noopener noreferrer">Open projector display ↗</a>
                <a href={captionAudiencePath(session.id)} target="_blank" rel="noopener noreferrer">Open phone captions ↗</a>
                <button type="button" className="topic-chip" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(new URL(displayPath, window.location.origin).href);
                    setCopied(true);
                  } catch {
                    setError("Open the projector display and copy its address from the browser.");
                  }
                }}>{copied ? "Link copied" : "Copy projector link"}</button>
              </div>
              <p>Audio is sent to Groq for transcription and translation. Anyone with the display link can read the captions.</p>
              <button type="button" className="btn-primary" disabled={starting || stopping || upload?.phase === "processing"} onClick={recording ? () => stop.current?.() : start}>
                {stopping ? "Stopping microphone…" : recording ? "Stop microphone" : starting ? "Starting microphone…" : "Start microphone"}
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
              <p role="status">{recording ? "Microphone on · Captions update as you speak" : "Microphone off"}{pending > 0 && ` · Processing ${pending}`}</p>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
    </main>
  );
}
