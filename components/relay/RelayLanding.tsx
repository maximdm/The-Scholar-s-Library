"use client";

import { useState } from "react";
import Link from "next/link";
import { AVATARS, createIdentity, loadIdentity, saveIdentity } from "@/lib/relay/identity";
import { getAnonymousUserId } from "@/lib/supabase/browser";

export function RelayLanding() {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("Owl");
  const [code, setCode] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function identity() {
    const existing = loadIdentity();
    if (existing && !name.trim()) return existing;
    const next = createIdentity(name, avatar);
    saveIdentity(next);
    return next;
  }

  async function createRoom() {
    setBusy(true);
    setError(null);
    try {
      const me = identity();
      const authUserId = await getAnonymousUserId();
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: me.id, name: me.name, avatar: me.avatar, authUserId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create room");
      setCreated(data.code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create room");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-6">
        <div className="rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet">
          <h2 className="font-headline text-2xl">Verses</h2>
          <p className="mt-2 font-body text-sm text-faded">
            Practise alone: whole poems from the Relay shelf, five cards per line, and a comedic
            mashup to save at the end. No timer.
          </p>
          <Link
            href="/multiplayer/verses"
            className="mt-4 inline-block rounded-full bg-gold px-6 py-2 font-label text-sm text-ink-on-gold"
          >
            Open verses
          </Link>
        </div>

        <div className="rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet">
          <h2 className="font-headline text-2xl">Your scholar</h2>
          <label className="mt-4 block font-label text-xs uppercase tracking-wider text-faded" htmlFor="relay-name">
            Display name
          </label>
          <input
            id="relay-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Scholar"
            className="mt-2 w-full rounded-lg bg-ink-deep px-4 py-2 font-body text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
          />
          <p className="mt-4 font-label text-xs uppercase tracking-wider text-faded">Avatar</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAvatar(a)}
                aria-pressed={avatar === a}
                className={`rounded-full px-3 py-1 font-label text-xs ${avatar === a ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet">
          <h2 className="font-headline text-2xl">Create a room</h2>
          <p className="mt-2 font-body text-sm text-faded">Four seats. Eight rounds. Guess the next line.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void createRoom()}
            className="mt-4 rounded-full bg-gold px-6 py-2 font-label text-sm text-ink-on-gold disabled:opacity-50"
          >
            Create room
          </button>
          {created && (
            <div className="mt-4 rounded-lg bg-ink-deep p-4 outline outline-1 outline-gold-leaf/40">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Room code</p>
              <p className="mt-1 font-headline text-3xl tracking-widest">{created}</p>
              <Link href={`/multiplayer/${created}`} className="mt-3 inline-block font-label text-xs text-gold hover:underline">
                Enter the room →
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet">
          <h2 className="font-headline text-2xl">Join by code</h2>
          <label className="mt-4 block font-label text-xs uppercase tracking-wider text-faded" htmlFor="relay-code">
            Six-character code
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="relay-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="K7M9Q2"
              className="w-40 rounded-lg bg-ink-deep px-4 py-2 font-label uppercase tracking-widest text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
            />
            {code.length === 6 ? (
              <Link href={`/multiplayer/${code}`} className="rounded-full bg-gold px-5 py-2 font-label text-sm text-ink-on-gold">
                Join
              </Link>
            ) : (
              <button type="button" disabled className="rounded-full bg-wood px-5 py-2 font-label text-sm text-outline">
                Join
              </button>
            )}
          </div>
        </div>

        {error && <p className="font-label text-sm text-rose">{error}</p>}
      </div>

      <aside className="rounded-xl bg-desk p-5 outline outline-1 outline-outline-quiet">
        <p className="font-label text-xs uppercase tracking-wider text-gold">Verse Relay</p>
        <p className="mt-3 font-body text-sm leading-relaxed text-faded">
          A passage appears with its final line blanked. Pick the right line before the timer runs
          out. Speed and accuracy both score, and the host reveals the answer.
        </p>
        <p className="mt-4 font-label text-xs text-outline">
          No timer or score is trusted from the browser — the server decides every point.
        </p>
      </aside>
    </div>
  );
}
