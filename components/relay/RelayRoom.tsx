"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRelay } from "@/lib/realtime/useRelay";
import { MAX_PLAYERS } from "@/lib/realtime/contract";
import type { BotLevel } from "@/lib/realtime/contract";
import { createIdentity, loadIdentity, saveIdentity } from "@/lib/relay/identity";
import { useFocusMode } from "@/lib/relay/useFocusMode";
import { getAnonymousUserId } from "@/lib/supabase/browser";
import type { RelayIdentity } from "@/lib/relay/identity";
import { FocusToggle } from "./FocusToggle";

const CARD_LETTERS = ["A", "B", "C", "D", "E"];

const BOT_PERSONALITIES: Record<BotLevel, string> = {
  gentle: "A gentle guesser — mostly harmless.",
  scholar: "A steady scholar of verses.",
  formidable: "Formidable. Watch the cards.",
};

export function RelayRoom({ code }: { code: string }) {
  const { view, mode, error, send } = useRelay(code);
  const { focus, setFocus } = useFocusMode();
  const [me, setMe] = useState<RelayIdentity | null>(null);
  const [copied, setCopied] = useState(false);
  const [botLevel, setBotLevel] = useState<BotLevel>("scholar");
  const joined = useRef(false);

  // Leaving the table should never leave the page scroll locked behind focus.
  useEffect(() => {
    if (view.status !== "playing") setFocus(false);
  }, [view.status, setFocus]);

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
  const isMyTurn = Boolean(me && round?.playerId === me.id);
  const turnPlayer = round ? view.players.find((player) => player.id === round.playerId) : undefined;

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
            <span>
              Line {round.index} / {round.total} · {turnPlayer?.name ?? "…"}&apos;s turn
            </span>
          )}
          {view.status === "finished" && <span className="text-gold">Match complete</span>}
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
                          {player.botLevel ? ` · ${player.botLevel} bot` : ""}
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
                <>
                  <label className="flex items-center gap-2 font-label text-xs text-faded">
                    Bot difficulty
                    <select
                      value={botLevel}
                      onChange={(event) => setBotLevel(event.target.value as BotLevel)}
                      className="rounded-full bg-wood px-3 py-2 font-label text-xs text-parchment outline outline-1 outline-outline-quiet"
                    >
                      <option value="gentle">Gentle</option>
                      <option value="scholar">Scholar</option>
                      <option value="formidable">Formidable</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={view.players.length >= MAX_PLAYERS}
                    onClick={() => me && void send({ type: "addBot", playerId: me.id, difficulty: botLevel })}
                    className="rounded-full bg-wood px-5 py-2 font-label text-sm text-faded hover:text-gold disabled:opacity-40"
                  >
                    Seat a bot scholar
                  </button>
                </>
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
                Players take turns choosing the next line from five cards. A correct card fits a
                verse; a miss passes the turn and the line stays open for the others. When everyone
                misses, the line is revealed and the poem moves on. Most fitted verses wins.
              </p>
            </div>
            <Link href="/multiplayer" className="block font-label text-xs text-gold hover:underline">← Back to relay lobby</Link>
          </aside>
        </div>
      )}

      {view.status === "playing" && round && (
        <div
          className={`grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] ${
            focus
              ? "fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-ink p-4 pb-8 md:static md:z-auto md:overflow-visible md:bg-transparent md:p-0"
              : ""
          }`}
        >
          <div className="space-y-4">
            <section className={`rounded-xl bg-desk px-4 py-5 outline outline-1 outline-outline-quiet sm:px-8 sm:py-8 ${focus ? "sticky top-0 z-10" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-label text-xs uppercase tracking-wider text-gold">Complete the verse</p>
                <FocusToggle focus={focus} onToggle={() => setFocus((value) => !value)} />
              </div>
              <p
                className={`mt-2 inline-block rounded-full px-3 py-1 font-label text-[11px] ${
                  isMyTurn ? "bg-green-container text-green" : "bg-wood text-faded"
                }`}
              >
                {isMyTurn
                  ? "Your turn"
                  : turnPlayer?.botLevel
                    ? `${turnPlayer.name} is thinking…`
                    : `${turnPlayer?.name ?? "Someone"}'s turn`}
              </p>
              {turnPlayer?.botLevel && !isMyTurn && (
                <p className="mt-1 font-label text-[11px] text-outline">
                  {BOT_PERSONALITIES[turnPlayer.botLevel]}
                </p>
              )}
              {view.lastAttempt && (
                <span
                  className={`ml-2 font-label text-[11px] ${
                    view.lastAttempt.correct ? "text-green" : "text-rose"
                  }`}
                >
                  {view.players.find((player) => player.id === view.lastAttempt!.playerId)?.name ??
                    "Player"}{" "}
                  {view.lastAttempt.correct ? "✓" : "✗"}
                </span>
              )}
              <div className="mx-auto mt-4 h-px w-16 bg-gold-leaf" aria-hidden="true" />
              <div
                className={`mt-6 space-y-2 font-body italic leading-relaxed text-parchment ${
                  focus ? "text-2xl" : "text-xl"
                }`}
              >
                {round.lines.map((line, i) => <p key={i}>{line}</p>)}
                <p className={`font-body italic ${revealed ? "text-gold" : "text-outline"}`}>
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
                    disabled={Boolean(myAnswer) || revealed || !me || !isMyTurn}
                    onClick={() => me && void send({ type: "answer", playerId: me.id, roundId: round.id, optionIndex: index })}
                    className={`rounded-lg px-4 py-4 text-left font-body text-parchment outline outline-1 transition-colors disabled:cursor-default ${focus ? "text-base" : "text-sm"} ${isCorrect ? "outline-green bg-green-container" : chosen ? "outline-gold-leaf bg-wood" : "outline-outline-quiet bg-desk hover:bg-wood"}`}
                  >
                    <span className="mr-3 font-label text-xs text-gold">{CARD_LETTERS[index]}</span>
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
                      {view.players.find((p) => p.id === d.playerId)?.name ?? d.playerId}:{" "}
                      {d.correct ? "fitted the verse" : "missed"}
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

          <aside className={focus ? "hidden" : "space-y-4"}>
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Leaderboard</p>
              <ol className="mt-3 space-y-2">
                {(view.leaderboard.length ? view.leaderboard : view.players.map((p) => ({ playerId: p.id, name: p.name, score: 0, streak: 0 }))).map((row, i) => (
                  <li key={row.playerId} className="flex justify-between font-label text-xs text-faded">
                    <span>{i + 1}. {row.name}</span>
                    <span className="text-parchment">{row.score} verses</span>
                  </li>
                ))}
              </ol>
            </div>
            {view.lastReveal && (
              <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
                <p className="font-label text-xs uppercase tracking-wider text-gold">Last revealed</p>
                <ul className="mt-2 space-y-1 font-label text-xs text-faded">
                  {view.lastReveal.deltas.length === 0 && <li>The host revealed the line.</li>}
                  {view.lastReveal.deltas.map((delta) => (
                    <li key={delta.playerId}>
                      {view.players.find((p) => p.id === delta.playerId)?.name ?? delta.playerId}:{" "}
                      {delta.correct ? "fitted a verse" : "missed"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
                <span className="text-gold">{row.score} verses</span>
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
