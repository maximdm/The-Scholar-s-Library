"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reads the article aloud with the browser's speech synthesis, in the spirit
 * of the Collage Desk's oracle voice. Progressive enhancement: renders nothing
 * where speech synthesis is unavailable.
 */
export function ArticleListen() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSupported("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined");
    return () => {
      window.speechSynthesis?.cancel();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  function stop() {
    window.speechSynthesis.cancel();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setSpeaking(false);
  }

  function listen() {
    if (speaking) {
      stop();
      return;
    }
    const article = document.querySelector(".prose-library");
    const text = article?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 12000));
    utterance.rate = 0.95;
    utterance.onend = () => {
      setSpeaking(false);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
    // Some engines stall on long utterances; poll so the button never lies.
    timerRef.current = window.setInterval(() => {
      if (!window.speechSynthesis.speaking) {
        setSpeaking(false);
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
      }
    }, 1000);
  }

  if (!supported) return null;

  return (
    <div className="card p-4">
      <p className="font-label text-[11px] uppercase tracking-wider text-gold">Listen</p>
      <button
        type="button"
        onClick={listen}
        aria-pressed={speaking}
        className="mt-2 rounded-full bg-wood px-3 py-1.5 font-label text-xs text-faded transition-colors hover:text-gold"
      >
        {speaking ? "Stop reading" : "Read this article aloud"}
      </button>
      <p className="mt-2 font-label text-[11px] text-outline">Uses your device&apos;s voice.</p>
    </div>
  );
}
