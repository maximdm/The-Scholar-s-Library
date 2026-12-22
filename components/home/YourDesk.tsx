"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { implementedScenarios } from "@/lib/campaign/registry";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import { exportProgressBackup, parseProgressBackup } from "@/lib/progress/backup";

interface DeskItem {
  id: string;
  title: string;
  stars: number;
  lastPlayedAt: string;
}

function downloadBackup(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "scholars-library-progress.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * One strip instead of three home sections: the continue card, the recent
 * scenarios and the progress insurance (backup export/import) share a desk.
 */
export function YourDesk() {
  const [items, setItems] = useState<DeskItem[] | null>(null);
  const [backupNote, setBackupNote] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const progress = loadProgress();
    const desk: DeskItem[] = [];
    for (const scenario of implementedScenarios) {
      const record = progress?.scenarios[scenario.id];
      if (!record) continue;
      desk.push({
        id: scenario.id,
        title: scenario.title,
        stars: record.stars,
        lastPlayedAt: record.lastPlayedAt,
      });
    }
    desk.sort((a, b) => (b.lastPlayedAt > a.lastPlayedAt ? 1 : -1));
    setItems(desk);
  }, []);

  function exportBackup() {
    const progress = loadProgress();
    if (!progress) {
      setBackupNote("Nothing to back up yet.");
      return;
    }
    downloadBackup(exportProgressBackup(progress));
    setBackupNote("Backup downloaded.");
  }

  function importBackup(file: File) {
    void file.text().then((text) => {
      const record = parseProgressBackup(text);
      if (!record) {
        setBackupNote("That file is not a valid progress backup.");
        return;
      }
      saveProgress(record);
      setBackupNote("Progress restored. Reloading…");
      window.setTimeout(() => window.location.reload(), 600);
    });
  }

  const current = items?.[0];
  const recent = items?.slice(1, 5) ?? [];

  return (
    <section aria-labelledby="your-desk" className="card animate-fade-up p-5 delay-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="your-desk" className="font-label text-[11px] uppercase tracking-wider text-gold">
          Your desk
        </h2>
        <p className="font-label text-[11px] text-outline">Saved in this browser</p>
      </div>

      {items === null ? (
        <div className="mt-3 h-12 animate-pulse rounded-lg bg-wood/60" aria-hidden="true" />
      ) : current ? (
        <div className="mt-3 space-y-3">
          <Link
            href={`/campaign/${current.id}`}
            className="group flex items-center gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
          >
            <div className="min-w-0 flex-1">
              <p className="font-label text-[11px] uppercase tracking-wider text-outline">Continue</p>
              <p className="truncate font-headline text-xl text-parchment group-hover:text-gold">
                {current.title}
              </p>
              <div className="mt-2 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-wood">
                <div
                  className="h-full rounded-full bg-gold"
                  style={{ width: `${(current.stars / 3) * 100}%` }}
                />
              </div>
            </div>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold font-label text-lg text-ink-on-gold"
            >
              ▸
            </span>
          </Link>

          {recent.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Recently played">
              {recent.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/campaign/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-wood px-3 py-1.5 font-label text-xs text-faded hover:text-gold"
                  >
                    {item.title}
                    <span className="tracking-widest text-gold" aria-label={`${item.stars} of 3 stars`}>
                      {"★".repeat(item.stars)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="mt-3 font-body text-sm text-faded">
          No rounds played yet — the desk clears as you start.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-outline-quiet/50 pt-3">
        <button type="button" onClick={exportBackup} className="btn-ghost">
          Back up progress
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-ghost"
        >
          Restore backup
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) importBackup(file);
            event.target.value = "";
          }}
        />
        <span aria-live="polite" className="font-label text-xs text-outline">
          {backupNote}
        </span>
        <Link href="/cabinet" className="btn-ghost ml-auto">
          Open the cabinet
        </Link>
      </div>
    </section>
  );
}
