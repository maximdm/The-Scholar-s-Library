"use client";

import { useState } from "react";

/** Copies a one-line result to the clipboard; a leading "/" path is made absolute. */
export function ShareResultButton({ text, path }: { text: string; path?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      const absolute = path
        ? text + " " + (path.startsWith("/") ? window.location.origin + path : path)
        : text;
      await navigator.clipboard.writeText(absolute);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={copy} className="btn-ghost">
        {copied ? "Copied ✓" : "Copy result"}
      </button>
      <span aria-live="polite" className="font-label text-xs text-outline">
        {copied ? "Ready to paste anywhere" : ""}
      </span>
    </span>
  );
}
