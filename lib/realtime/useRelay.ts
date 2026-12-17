"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { hasPublicSupabaseConfig, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { emptyRelayView, relayReducer } from "./reducer";
import type { RelayCommand, RelayEvent } from "./contract";

export type TransportMode = "connecting" | "realtime" | "polling";

/**
 * ADR-0017: subscribe to private Realtime channel with Replay when Supabase is
 * configured; otherwise poll the authoritative Route Handler so the UI works locally.
 */
export function useRelay(code: string) {
  const [view, dispatch] = useReducer(relayReducer, code, emptyRelayView);
  const [mode, setMode] = useState<TransportMode>("connecting");
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((events: unknown[]) => {
    for (const event of events) dispatch(event);
  }, []);

  const send = useCallback(
    async (command: RelayCommand): Promise<string | null> => {
      try {
        const response = await fetch(`/api/rooms/${code}/actions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command),
        });
        const data = await response.json();
        if (!response.ok) {
          setError(data.error ?? "Command rejected");
          return data.error ?? "Command rejected";
        }
        setError(null);
        apply(data.events ?? []);
        return null;
      } catch {
        setError("Network error");
        return "Network error";
      }
    },
    [code, apply],
  );

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    async function initialLoad() {
      try {
        const response = await fetch(`/api/rooms/${code}`);
        if (!response.ok) {
          if (!cancelled) setError("Room not found");
          return;
        }
        const data = await response.json();
        if (!cancelled) apply(data.events ?? []);
      } catch {
        if (!cancelled) setError("Could not load room");
      }
    }
    void initialLoad();

    if (hasPublicSupabaseConfig()) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      void (async () => {
        try {
          const { data } = await supabase.auth.getSession();
          if (!data.session) await supabase.auth.signInAnonymously();
          await supabase.realtime.setAuth();
          const channel = supabase.channel(`room:${code}`, {
            config: {
              private: true,
              broadcast: {
                ack: true,
                replay: { since: Date.now() - 3_600_000, limit: 100 },
              },
            },
          });
          channel.on("broadcast", { event: "*" }, (message) => {
            if (!cancelled) apply([(message as { payload?: unknown }).payload]);
          });
          channel.subscribe();
          cleanup = () => { void supabase.removeChannel(channel); };
          if (!cancelled) setMode("realtime");
        } catch {
          if (!cancelled) { setMode("polling"); setError("Realtime unavailable; using polling"); }
        }
      })();
    } else {
      const id = window.setInterval(async () => {
        try {
          const response = await fetch(`/api/rooms/${code}`);
          if (!response.ok) return;
          const data = await response.json();
          if (!cancelled) apply(data.events ?? []);
        } catch {
          /* transient poll failure; next tick retries */
        }
      }, 600);
      cleanup = () => window.clearInterval(id);
      setMode("polling");
    }

    return () => { cancelled = true; cleanup(); };
  }, [code, apply]);

  return { view, mode, error, send };
}
