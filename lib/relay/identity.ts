"use client";

const KEY = "scholars-library:relay-player:v1";

export interface RelayIdentity {
  id: string;
  name: string;
  avatar: string;
}

export const AVATARS = ["Owl", "Quill", "Lamp", "Globe", "Laurel", "Bust"];

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `p-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function loadIdentity(): RelayIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (typeof value?.id === "string" && typeof value?.name === "string") return value as RelayIdentity;
    return null;
  } catch {
    return null;
  }
}

export function saveIdentity(identity: RelayIdentity): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(identity));
}

export function createIdentity(name: string, avatar: string): RelayIdentity {
  return { id: randomId(), name: name.trim().slice(0, 24) || "Scholar", avatar };
}
