"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { LANGS, isLang, type LangCode } from "@/lib/langs";
import { UI } from "@/lib/ui";

type Term = { word: string; explanation: string; original?: string };
type Prep = { title: string; terms: Term[] };

type Msg = {
  id: string;
  speaker: string;
  sourceLang: LangCode;
  original: string;
  translations: Partial<Record<LangCode, string>>;
  terms?: Partial<Record<LangCode, Term[]>>;
};

type Person = { name: string; lang: LangCode };

function pickMime() {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  for (const o of options) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(o))
      return o;
  }
  return "";
}

function speak(text: string, lang: LangCode) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (!match) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = match;
  u.lang = match.lang;
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

/* Reads an English term aloud, slowly, so a parent can hear what it sounds like. */
function sayEnglish(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

/*
 * Flashcards built from the terms flagged during the call.
 *
 * Front: the term as the parent actually HEARD it (e.g. the English word) —
 * that is what she needs to recognise next time without a translation.
 * Back: the same word in her language, plus the plain explanation.
 * She then says whether she knew it. That self-check is the first, rough
 * measure of vocabulary recognition for the capstone.
 */
function ReviewCards({ terms, t }: { terms: Term[]; t: (typeof UI)[LangCode] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Record<string, boolean>>({});

  const done = i >= terms.length;
  const card = terms[Math.min(i, terms.length - 1)];
  const front = card.original || card.word;
  const hasMeaning = card.word.toLowerCase() !== front.toLowerCase();
  const score = Object.values(known).filter(Boolean).length;

  const mark = (ok: boolean) => {
    setKnown((k) => ({ ...k, [card.word]: ok }));
    setFlipped(false);
    setI((n) => n + 1);
  };
  const restart = () => {
    setI(0);
    setFlipped(false);
    setKnown({});
  };

  return (
    <section className="review" aria-label={t.reviewTitle}>
      <div className="review-head">
        <span>{t.reviewTitle}</span>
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

function Room() {
  const params = useParams<{ code: string }>();
  const search = useSearchParams();
  const code = (params.code ?? "").toUpperCase();
  const rawLang = search.get("lang") ?? "en";
  const lang: LangCode = isLang(rawLang) ? rawLang : "en";
  const name = search.get("name") || "Guest";
  const topicParam = (search.get("topic") ?? "").slice(0, 80);
  const t = UI[lang];

  const [messages, setMessages] = useState<Msg[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [whoSpeaking, setWhoSpeaking] = useState<string | null>(null);
  const [callState, setCallState] = useState<"idle" | "live" | "busy">("idle");
  const [error, setError] = useState("");
  const [recap, setRecap] = useState("");
  const [ending, setEnding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<"copied" | "showLink" | null>(null);
  const [prep, setPrep] = useState<Prep | null>(null);
  const [prepOpen, setPrepOpen] = useState(true);

  // Which term chip is currently expanded — tracks by message id + word
  const [expandedTerm, setExpandedTerm] = useState<{
    msgId: string;
    word: string;
    explanation: string;
    original?: string;
  } | null>(null);

  // Every term flagged for ME during this call, de-duplicated, in the order heard.
  const reviewTerms = useMemo(() => {
    const seen = new Set<string>();
    const out: Term[] = [];
    for (const m of messages) {
      for (const term of m.terms?.[lang] ?? []) {
        const key = (term.original || term.word).trim().toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(term);
        }
      }
    }
    return out;
  }, [messages, lang]);

  // The person who started the call tells the room what it is about.
  useEffect(() => {
    if (!topicParam) return;
    fetch("/api/topic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, topic: topicParam }),
    }).catch(() => {});
  }, [code, topicParam]);

  // Once people start talking, fold the prep card away to give the chat room.
  const hasMessages = messages.length > 0;
  useEffect(() => {
    if (hasMessages) setPrepOpen(false);
  }, [hasMessages]);

  const prepLoaded = useRef(false);
  const prepTries = useRef(0);
  const prepLastTry = useRef(0);
  const recapRef = useRef<HTMLElement>(null);
  const cursor = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<BlobPart[]>([]);
  const feedEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, name, lang }),
    }).catch(() => {});
  }, [code, name, lang]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const res = await fetch(`/api/room/${code}?since=${cursor.current}`);
        if (!res.ok || !alive) return;
        const data = await res.json();
        setPeople(data.participants ?? []);
        setWhoSpeaking(data.speaking ?? null);

        if (
          data.hasTopic &&
          !prepLoaded.current &&
          prepTries.current < 3 &&
          Date.now() - prepLastTry.current > 6000
        ) {
          prepTries.current += 1;
          prepLastTry.current = Date.now();
          fetch("/api/prep", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, lang }),
          })
            .then((r) => r.json())
            .then((d) => {
              if (d.prep) {
                prepLoaded.current = true;
                setPrep(d.prep);
              }
            })
            .catch(() => {});
        }
        if (data.messages?.length) {
          cursor.current = data.next;
          setMessages((prev) => [...prev, ...data.messages]);
          for (const m of data.messages as Msg[]) {
            if (m.sourceLang === lang) continue;
            speak(m.translations[lang] ?? m.original, lang);
          }
        }
      } catch { /* transient */ }
    };
    tick();
    const id = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(id); };
  }, [code, lang]);

  useEffect(() => {
    feedEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, whoSpeaking]);

  useEffect(() => {
    if (recap) recapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [recap]);

  const broadcastSpeaking = useCallback((active: boolean) => {
    fetch("/api/speaking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, name: active ? name : null }),
    }).catch(() => {});
  }, [code, name]);

  const send = useCallback(async (blob: Blob) => {
    const form = new FormData();
    form.append("audio", blob, "clip.webm");
    form.append("code", code);
    form.append("name", name);
    form.append("lang", lang);
    try {
      const res = await fetch("/api/speak", { method: "POST", body: form });
      const data = await res.json();
      if (data.error) setError(data.error);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setCallState("idle");
    }
  }, [code, name, lang]);

  const startRecording = useCallback(async () => {
    if (callState !== "idle") return;
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks.current, { type: mime || "audio/webm" });
        if (blob.size > 2000) send(blob);
        else setCallState("idle");
      };
      rec.start();
      recorder.current = rec;
      setCallState("live");
      broadcastSpeaking(true);
    } catch {
      setError(t.micDenied);
    }
  }, [callState, send, t.micDenied, broadcastSpeaking]);

  const stopRecording = useCallback(() => {
    broadcastSpeaking(false);
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
      setCallState("busy");
    }
  }, [broadcastSpeaking]);

  const invitePath = `/?code=${encodeURIComponent(code)}`;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(new URL(invitePath, window.location.origin).href);
      setInviteStatus("copied");
    } catch {
      setInviteStatus("showLink");
    }
  };

  const finish = async () => {
    setEnding(true);
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, lang }),
      });
      const data = await res.json();
      setRecap(data.summary ?? data.error ?? "");
    } finally {
      setEnding(false);
    }
  };

  const btnLabel =
    callState === "live" ? t.speaking :
    callState === "busy" ? t.sending :
    t.hold;

  const otherSpeaking = whoSpeaking && whoSpeaking !== name ? whoSpeaking : null;

  return (
    <div className="room">
      <header className="roombar">
        <div>
          <div className="room-code-label">{t.codeLabel}</div>
          <strong className="room-code">{code}</strong>
          <button type="button" className="topic-chip invite-button" onClick={copyInvite}>
            {t.copyInvite}
          </button>
          {inviteStatus === "copied" && <span role="status">{t.inviteCopied}</span>}
          {inviteStatus === "showLink" && (
            <input
              className="field-input"
              aria-label={t.inviteLink}
              value={new URL(invitePath, window.location.origin).href}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </div>
        <div className="who">
          {people.map((p) => (
            <span key={p.name} className={`tag tag-${p.lang}`}>
              {p.name}
            </span>
          ))}
        </div>
      </header>

      {error && <div className="notice">{error}</div>}

      <div className="feed">
        {prep && (
          <section className="prep">
            <button
              className="prep-head"
              onClick={() => setPrepOpen((o) => !o)}
              aria-expanded={prepOpen}
            >
              <span className="prep-label">{t.prepLabel}</span>
              <span className="prep-title">{prep.title}</span>
              <span className="prep-chevron" aria-hidden>
                {prepOpen ? "−" : "+"}
              </span>
            </button>

            {prepOpen && (
              <>
                <ul className="prep-list">
                  {prep.terms.map((term) => {
                    const english = term.original ?? term.word;
                    return (
                      <li key={english} className="prep-item">
                        <div className="prep-row">
                          <span className="prep-term">{english}</span>
                          <button
                            className="prep-listen"
                            onClick={() => sayEnglish(english)}
                            aria-label={`${t.listen}: ${english}`}
                            title={t.listen}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                              <path d="M2 6v4h2.5L8 13V3L4.5 6H2z" fill="currentColor" />
                              <path
                                d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12 3.5a6 6 0 0 1 0 9"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>
                        {term.word.toLowerCase() !== english.toLowerCase() && (
                          <div className="prep-word">{term.word}</div>
                        )}
                        <div className="prep-explain">{term.explanation}</div>
                      </li>
                    );
                  })}
                </ul>
                <p className="prep-note">{t.prepNote}</p>
              </>
            )}
          </section>
        )}

        {!messages.length && (
          <p className="empty">
            {people.length < 2 ? t.waiting : t.nobodyYet}
          </p>
        )}

        {messages.map((m) => {
          const mine = m.speaker === name;
          const shown = mine
            ? m.original
            : (m.translations[lang] ?? m.original);
          const showOriginal = !mine && m.original !== shown;
          const myTerms = m.terms?.[lang] ?? [];

          return (
            <div key={m.id} className="bubble-group">
              {/* Main bubble */}
              <div
                className={`bubble ${
                  mine
                    ? "bubble--mine"
                    : `bubble--theirs bubble--${m.sourceLang}`
                }`}
              >
                {!mine && (
                  <div className="bubble-speaker">
                    {m.speaker} · {LANGS[m.sourceLang].label}
                  </div>
                )}
                <div className="bubble-text">{shown}</div>
                {showOriginal && (
                  <div className="bubble-original">{m.original}</div>
                )}
              </div>

              {/* Vocabulary chips — only shown when there are terms for this user's language */}
              {myTerms.length > 0 && (
                <div className={`terms ${mine ? "terms--mine" : ""}`}>
                  {myTerms.map((term) => {
                    const isOpen =
                      expandedTerm?.msgId === m.id &&
                      expandedTerm?.word === term.word;
                    return (
                      <button
                        key={term.word}
                        className={`term-chip${isOpen ? " term-chip--open" : ""}`}
                        onClick={() =>
                          setExpandedTerm(
                            isOpen
                              ? null
                              : {
                                  msgId: m.id,
                                  word: term.word,
                                  explanation: term.explanation,
                                  original: term.original,
                                },
                          )
                        }
                      >
                        {term.word}
                      </button>
                    );
                  })}

                  {/* Expanded explanation card */}
                  {expandedTerm?.msgId === m.id && (
                    <div className="term-card">
                      <strong>{expandedTerm.word}</strong>
                      {expandedTerm.original &&
                      expandedTerm.original.toLowerCase() !==
                        expandedTerm.word.toLowerCase()
                        ? ` (${expandedTerm.original})`
                        : ""}{" "}
                      — {expandedTerm.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {otherSpeaking && (
          <div className="speaking-pill">
            <span className="speaking-dot" />
            <span>{otherSpeaking} {t.speakingSuffix}</span>
            <span className="speaking-anim">···</span>
          </div>
        )}

        {recap && (
          <section className="letter" ref={recapRef}>
            <div className="letter-head">{t.recapTitle}</div>
            <div className="recap">{recap}</div>
            <div className="letter-foot">
              <span>{t.recapFor}</span>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(recap);
                  setCopied(true);
                }}
              >
                {copied ? t.recapCopied : t.copyRecap}
              </button>
            </div>
          </section>
        )}

        {recap && reviewTerms.length > 0 && (
          <ReviewCards terms={reviewTerms} t={t} />
        )}

        <div ref={feedEnd} />
      </div>

      {recap ? (
        <div className="talkbar talkbar--ended">
          <button
            className="btn-back"
            onClick={() => {
              setRecap("");
              setCopied(false);
            }}
          >
            {t.backToCall}
          </button>
        </div>
      ) : (
      <div className="talkbar">
        <button
          className="talk"
          data-state={callState}
          disabled={callState === "busy"}
          onPointerDown={startRecording}
          onPointerUp={stopRecording}
          onPointerLeave={stopRecording}
          onPointerCancel={stopRecording}
          onContextMenu={(e) => e.preventDefault()}
        >
          {btnLabel}
        </button>
        <div className="endline">
          <button onClick={finish} disabled={ending || !messages.length}>
            {ending ? t.recapWorking : t.endCall}
          </button>
        </div>
      </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Room />
    </Suspense>
  );
}
