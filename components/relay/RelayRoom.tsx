"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ROUND_TIME_MS } from "@/lib/realtime/contract";
import { useRelay } from "@/lib/realtime/useRelay";
import { createIdentity, loadIdentity, saveIdentity } from "@/lib/relay/identity";
import { getAnonymousUserId } from "@/lib/supabase/browser";
import type { RelayIdentity } from "@/lib/relay/identity";
import { TimerRing } from "@/components/game/TimerRing";

export function RelayRoom({ code }: { code: string }) {
  const { view, mode, error, send } = useRelay(code);
  const [me, setMe] = useState<RelayIdentity | null>(null);
  const [remaining, setRemaining] = useState(ROUND_TIME_MS);
  const [copied, setCopied] = useState(false);
  const joined = useRef(false);
  const revealedFor = useRef<string | null>(null);

  useEffect(() => {
    let identity = loadIdentity();
    if (!identity) {
      identity = createIdentity("Scholar", "Owl");
      saveIdentity(identity);
    }
    setMe(identity);
  }, []);

  useEffect(() => {
    if (!me || joined.current) return;
    joined.current = true;
    if (view.status !== "waiting") return;
    void (async () => {
      const authUserId = await getAnonymousUserId();
      await send({ type: "join", playerId: me.id, name: me.name, avatar: me.avatar, ...(authUserId ? { authUserId } : {}) });
    })();
  }, [me, view.status, send]);

  const round = view.round;
  const isHost = me?.id === view.hostId;
  const myAnswer = round?.answers.find((a) => a.playerId === me?.id);
  const revealed = round?.correctIndex !== undefined;

  useEffect(() => {
    if (!round) { setRemaining(ROUND_TIME_MS); return; }
    const tick = () => setRemaining(Math.max(0, ROUND_TIME_MS - (Date.now() - round.startedAt)));
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [round]);

  // Timeout reveal is a host command; the server still decides correctness and points.
  useEffect(() => {
    if (!round || !isHost || revealed || !me) return;
    if (remaining > 0 || revealedFor.current === round.id) return;
    revealedFor.current = round.id;
    void send({ type: "reveal", playerId: me.id, roundId: round.id });
  }, [remaining, round, isHost, revealed, me, send]);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/multiplayer/${code}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-shelf px-5 py-3 outline outline-1 outline-outline-quiet">
        <div>
          <p className="font-headline text-lg">Verse Relay</p>
          <p className="font-label text-xs uppercase tracking-wider text-outline">
            Room {code} · {mode === "realtime" ? "Realtime" : mode === "polling" ? "Local dev (polling)" : "Connecting"}
          </p>
        </div>
        <div className="flex items-center gap-4 font-label text-sm text-faded">
          {view.status === "playing" && round && (
            <span>Round {round.index + 1} / {round.total}</span>
          )}
          {view.status === "finished" && <span className="text-gold">Match complete</span>}
          {view.status === "playing" && <TimerRing remaining={remaining} total={ROUND_TIME_MS} />}
          <button type="button" onClick={() => void copyInvite()} className="rounded-full bg-wood px-4 py-2 text-xs hover:text-gold">
            {copied ? "Link copied" : "Copy invite link"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="card border-l-2 border-l-rose p-4">
          <p className="font-label text-sm text-rose">{error}</p>
          <Link href="/multiplayer" className="mt-2 inline-block font-label text-xs text-gold hover:underline">
            ← Back to the relay lobby
          </Link>
        </div>
      )}

      {view.status === "waiting" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-4">
            <h2 className="font-headline text-2xl">The room</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((seat) => {
                const player = view.players.find((p) => p.seat === seat);
                return (
                  <div key={seat} className="rounded-lg bg-desk p-4 outline outline-1 outline-outline-quiet">
                    <p className="font-label text-xs uppercase tracking-wider text-outline">Seat {seat}</p>
                    {player ? (
                      <>
                        <p className="mt-2 font-headline text-lg">
                          {player.name} {player.id === view.hostId && <span className="text-gold" title="Host">★</span>}
                        </p>
                        <p className="font-label text-xs text-faded">
                          {player.avatar} · {player.ready ? "Ready" : "Not ready"}
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 font-body text-sm text-outline">Waiting for player…</p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3">
              {me && (
                <button
                  type="button"
                  onClick={() => void send({ type: "ready", playerId: me.id, ready: !view.players.find((p) => p.id === me.id)?.ready })}
                  className="rounded-full bg-sand-container px-5 py-2 font-label text-sm text-parchment"
                >
                  Toggle ready
                </button>
              )}
              {isHost && (
                <button
                  type="button"
                  disabled={view.players.length < 2 || !view.players.every((p) => p.ready)}
                  onClick={() => me && void send({ type: "start", playerId: me.id })}
                  className="rounded-full bg-gold px-5 py-2 font-label text-sm text-ink-on-gold disabled:opacity-40"
                >
                  Start game
                </button>
              )}
            </div>
          </div>
          <aside className="space-y-4">
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Rules</p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Guess the next line before the timer runs out. Speed and accuracy both score. The
                host reveals the answer; scores come from the server.
              </p>
            </div>
            <Link href="/multiplayer" className="block font-label text-xs text-gold hover:underline">← Back to relay lobby</Link>
          </aside>
        </div>
      )}

      {view.status === "playing" && round && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-4">
            <section className="rounded-xl bg-desk px-8 py-8 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Complete the verse</p>
              <div className="mx-auto mt-4 h-px w-16 bg-gold-leaf" aria-hidden="true" />
              <div className="mt-6 space-y-2 font-body text-xl italic leading-relaxed text-parchment">
                {round.lines.map((line, i) => <p key={i}>{line}</p>)}
                <p className={`font-body text-xl italic ${revealed ? "text-gold" : "text-outline"}`}>
                  {revealed ? round.options[round.correctIndex!] : "— — — — —"}
                </p>
              </div>
              <p className="mt-4 font-label text-xs text-outline">
                {revealed ? round.source : "Source work hidden until reveal"}
              </p>
            </section>

            <div className="grid gap-3 sm:grid-cols-2">
              {round.options.map((option, index) => {
                const choosers = round.answers.filter((a) => a.optionIndex === index);
                const isCorrect = revealed && index === round.correctIndex;
                const chosen = choosers.some((a) => a.playerId === me?.id);
                return (
                  <button
                    key={index}
                    type="button"
                    disabled={Boolean(myAnswer) || revealed || !me}
                    onClick={() => me && void send({ type: "answer", playerId: me.id, roundId: round.id, optionIndex: index })}
                    className={`rounded-lg px-4 py-4 text-left font-body text-sm text-parchment outline outline-1 transition-colors disabled:cursor-default ${isCorrect ? "outline-gold bg-gold-leaf/10" : chosen ? "outline-gold-leaf bg-wood" : "outline-outline-quiet bg-desk hover:bg-wood"}`}
                  >
                    <span className="mr-3 font-label text-xs text-gold">{["A", "B", "C", "D"][index]}</span>
                    {option}
                    {choosers.length > 0 && (
                      <span className="mt-2 block font-label text-xs text-faded">
                        {choosers.map((a) => view.players.find((p) => p.id === a.playerId)?.name ?? a.playerId).join(", ")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {revealed && (
              <div className="rounded-lg bg-shelf px-5 py-4 outline outline-1 outline-gold-leaf/40">
                <p className="font-label text-sm text-gold">Answer revealed</p>
                <ul className="mt-2 space-y-1 font-label text-xs text-faded">
                  {(round.deltas ?? []).map((d) => (
                    <li key={d.playerId}>
                      {view.players.find((p) => p.id === d.playerId)?.name ?? d.playerId}: {d.correct ? "+" : ""}{d.points} pts
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isHost && !revealed && (
              <button
                type="button"
                onClick={() => me && void send({ type: "reveal", playerId: me.id, roundId: round.id })}
                className="rounded-full bg-sand-container px-5 py-2 font-label text-sm text-parchment"
              >
                Reveal answer
              </button>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Leaderboard</p>
              <ol className="mt-3 space-y-2">
                {(view.leaderboard.length ? view.leaderboard : view.players.map((p) => ({ playerId: p.id, name: p.name, score: 0, streak: 0 }))).map((row, i) => (
                  <li key={row.playerId} className="flex justify-between font-label text-xs text-faded">
                    <span>{i + 1}. {row.name}</span>
                    <span className="text-parchment">{row.score} · {row.streak}x</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Recent answers</p>
              <ol className="mt-2 space-y-1 font-label text-xs text-faded">
                {round.answers.length === 0 && <li>No answers yet</li>}
                {round.answers.map((a) => (
                  <li key={a.playerId}>{view.players.find((p) => p.id === a.playerId)?.name ?? a.playerId} locked an option</li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      )}

      {view.status === "finished" && (
        <div className="mx-auto max-w-xl rounded-xl bg-desk p-8 text-center outline outline-1 outline-gold-leaf/40">
          <p className="font-label text-xs uppercase tracking-wider text-gold">Match complete</p>
          <h2 className="mt-2 font-headline text-3xl">Final standings</h2>
          <ol className="mt-6 space-y-2 text-left">
            {view.leaderboard.map((row, i) => (
              <li key={row.playerId} className="flex justify-between rounded-lg bg-shelf px-4 py-3 font-label text-sm">
                <span className="text-parchment">{i + 1}. {row.name}</span>
                <span className="text-gold">{row.score} pts</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex justify-center gap-3">
            {isHost && me && (
              <button
                type="button"
                onClick={() => void send({ type: "rematch", playerId: me.id })}
                className="rounded-full bg-gold px-6 py-2 font-label text-sm text-ink-on-gold"
              >
                Rematch
              </button>
            )}
            <Link href="/multiplayer" className="rounded-full bg-sand-container px-6 py-2 font-label text-sm text-parchment">
              Leave
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
