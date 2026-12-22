"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { getOrCreateProgress, saveProgress } from "@/lib/progress/storage";
import type { ProgressRecord } from "@/lib/progress/types";
import { mergeProgress } from "@/lib/progress/merge";
import { parseProgressRecordValue } from "@/lib/progress/backup";

type Status = "unavailable" | "signed-out" | "checking" | "signed-in" | "error";

/**
 * Optional email magic-link sync (ADR-0016 rule 5). Signing in merges the
 * guest record into the account record cloud-side by construction: the local
 * record is adopted under the account owner, merged with whatever is stored,
 * written back, and only then kept locally.
 */
export function AccountSync() {
  const [status, setStatus] = useState<Status>("checking");
  const [email, setEmail] = useState("");
  const [signedInAs, setSignedInAs] = useState("");
  const [message, setMessage] = useState("");

  async function sync(accessToken: string, userId: string, label: string) {
    const headers = { Authorization: `Bearer ${accessToken}` };
    const remoteResponse = await fetch("/api/progress", { headers }).catch(() => null);
    if (!remoteResponse?.ok) throw new Error("Could not reach sync.");
    const remoteBody = (await remoteResponse.json().catch(() => null)) as { record?: unknown } | null;
    const remote = parseProgressRecordValue(remoteBody?.record);

    const local = getOrCreateProgress();
    let merged: ProgressRecord;
    if (remote && local.owner.kind === "guest") {
      merged = mergeProgress(local, remote);
    } else if (remote && local.owner.kind === "account") {
      merged = local.updatedAt >= remote.updatedAt ? { ...local, owner: remote.owner } : remote;
    } else if (remote) {
      merged = remote;
    } else {
      merged =
        local.owner.kind === "account"
          ? local
          : { ...local, owner: { kind: "account", userId } as const };
    }

    const put = await fetch("/api/progress", {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(merged),
    }).catch(() => null);
    if (!put?.ok) throw new Error("Could not store synced progress.");

    saveProgress(merged);
    setSignedInAs(label);
    setStatus("signed-in");
    setMessage("Synced. This cabinet now follows you across devices.");
  }

  useEffect(() => {
    const client = getBrowserSupabase();
    if (!client) {
      setStatus("unavailable");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await client.auth.getSession();
        const session = data.session;
        if (cancelled) return;
        if (!session) {
          setStatus("signed-out");
          return;
        }
        await sync(session.access_token, session.user.id, session.user.email ?? "your account");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Sync is configured, but this session could not be synced right now.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // sync reads fresh local state on every run; it is not a changing dep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    const client = getBrowserSupabase();
    if (!client || !email.trim()) return;
    setMessage("Sending a sign-in link…");
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/cabinet` },
    });
    setMessage(error ? "Could not send the link. Check the address and try again." : "Check your inbox for the sign-in link.");
  }

  async function signOut() {
    const client = getBrowserSupabase();
    await client?.auth.signOut();
    window.location.reload();
  }

  return (
    <section aria-labelledby="account-sync" className="card space-y-3 p-5">
      <h2 id="account-sync" className="font-headline text-xl">Sync across devices</h2>
      {status === "unavailable" && (
        <p className="font-body text-sm text-faded">
          Cloud sync is not configured on this deployment. Your progress is still safe in this
          browser — use “Back up progress” on the home page to carry it anywhere.
        </p>
      )}
      {status === "checking" && <p className="font-body text-sm text-faded">Checking your session…</p>}
      {(status === "signed-out" || status === "error") && (
        <>
          <p className="font-body text-sm text-faded">
            Optional: sign in with a magic link and this cabinet, your stars and your streak
            follow you between devices. No password, no ads — and the backup file on your desk
            keeps working either way.
          </p>
          <form onSubmit={signIn} className="flex flex-wrap gap-2">
            <label htmlFor="sync-email" className="sr-only">Email address</label>
            <input
              id="sync-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.org"
              className="w-full max-w-xs rounded-full bg-ink-deep px-4 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
            />
            <button type="submit" className="btn-secondary px-5 py-2 text-xs">
              Email me a sign-in link
            </button>
          </form>
        </>
      )}
      {status === "signed-in" && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-body text-sm text-faded">
            Signed in as <span className="text-parchment">{signedInAs}</span>
          </p>
          <button type="button" onClick={signOut} className="btn-ghost">
            Sign out
          </button>
        </div>
      )}
      <p aria-live="polite" className="font-label text-xs text-outline">
        {message}
      </p>
    </section>
  );
}
