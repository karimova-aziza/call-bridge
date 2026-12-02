"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Wordmark } from "./components/wordmark";
import { useRouter, useSearchParams } from "next/navigation";
import { LANGS, LANG_CODES, type LangCode } from "@/lib/langs";
import { UI } from "@/lib/ui";
import { SavedVocabulary } from "./components/saved-vocabulary";

function makeCode() {
  // No vowels, no 0/O/1/I — codes get read aloud over the phone.
  const alphabet = "BCDFGHJKLMNPQRSTVWXYZ23456789";
  return Array.from(
    { length: 4 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join("");
}

function Home() {
  const router = useRouter();
  const [lang, setLang] = useState<LangCode>("en");
  const [name, setName] = useState("");
  const search = useSearchParams();
  const candidate = search.get("code")?.trim().toUpperCase() ?? "";
  const invitedCode = /^[A-Z0-9]{4}$/.test(candidate) ? candidate : "";
  const [enteredCode, setCode] = useState<string | null>(null);
  const code = enteredCode ?? invitedCode;
  const [topic, setTopic] = useState("");

  const t = UI[lang];

  // Only the person who STARTS a call sets its topic. Joiners just enter a code.
  const go = (roomCode: string, withTopic = false) => {
    const topicPart =
      withTopic && topic.trim() ? `&topic=${encodeURIComponent(topic.trim())}` : "";
    router.push(
      `/room/${roomCode}?name=${encodeURIComponent(name.trim())}&lang=${lang}${topicPart}`,
    );
  };

  return (
    <main className={`entry${invitedCode ? " entry--invite" : ""}`} lang={lang}>
      <header className="entry-header">
        <Wordmark />
        {!invitedCode && (
          <nav className="entry-modes" aria-label={t.appName}>
            <span className="entry-mode" aria-current="page">{t.conversationMode}</span>
            <Link className="entry-mode" href="/live">{t.liveMode}</Link>
          </nav>
        )}
      </header>

      <div className="entry-layout">
        <section className="home-hero">
          <h1 className="home-tagline">{t.tagline}</h1>
          <p className="home-sub">{t.sub}</p>
          {!invitedCode && (
            <Image className="home-illustration" src="/conversation-illustration.webp"
              width={420} height={164} alt="" unoptimized />
          )}
        </section>

        <div className="entry-actions">
          <div className="card">
            <h2 className="card-title">{invitedCode ? t.joinInvitation : t.newCall}</h2>
            <div className="field-group">
              <div className="field-wrap">
                <label className="field-label" htmlFor="lang">
                  {t.yourLanguage}
                </label>
                <select
                  id="lang"
                  className="field-select"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LangCode)}
                >
                  {LANG_CODES.map((c) => (
                    <option key={c} value={c}>
                      {LANGS[c].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-wrap">
                <label className="field-label" htmlFor="name">
                  {t.yourName}
                </label>
                <input
                  id="name"
                  className="field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>

              {!invitedCode && (
                <>
                  <div className="field-wrap">
                    <label className="field-label" htmlFor="topic">
                      {t.topicLabel}
                    </label>
                    <input
                      id="topic"
                      className="field-input"
                      value={topic}
                      maxLength={80}
                      placeholder={t.topicPlaceholder}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                    <div className="topic-chips">
                      {t.topics.map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={`topic-chip${topic === p ? " topic-chip--on" : ""}`}
                          aria-pressed={topic === p}
                          onClick={() => setTopic(topic === p ? "" : p)}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    className="btn-primary"
                    disabled={!name.trim()}
                    onClick={() => go(makeCode(), true)}
                  >
                    {t.start}
                  </button>
                </>
              )}
            </div>
          </div>

          {!invitedCode && <div className="divider-row">{t.haveCode}</div>}

          <div className="card">
            <div className="code-row">
              <input
                className="code-input"
                value={code}
                maxLength={4}
                placeholder={t.codePlaceholder}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                aria-label={t.codeLabel}
              />
              <button
                className="btn-join"
                disabled={!name.trim() || !/^[A-Z0-9]{4}$/.test(code.trim())}
                onClick={() => go(code.trim())}
              >
                {t.join}
              </button>
            </div>
          </div>
          {!invitedCode && <SavedVocabulary key={lang} lang={lang} />}
        </div>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
