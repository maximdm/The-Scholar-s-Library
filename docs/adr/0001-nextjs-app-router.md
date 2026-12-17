# ADR-0001: Use Next.js App Router with TypeScript

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The game needs a public landing page, a campaign hub with mission routes, and real-time
multiplayer rooms joined by code or link. It also needs a small amount of server-side work:
creating/validating a room, reading Supabase data with a service credential, and optionally
rendering leaderboards. Content is largely static and should be fast to load. We want one
framework for both the marketing surface and the game surface rather than two apps.

## Considered Options

- **Next.js App Router + TypeScript** — file-based routes, Server Components for static content
  and data reads, Route Handlers/server actions for room lifecycle, first-class Vercel deploy.
- **Vite + React SPA** — simpler dev loop and smaller mental model, but every route and data read
  happens in the browser; room creation and secret handling need a separate service anyway.
- **Plain React + custom Node server** — maximum control, but we would rebuild routing, bundling,
  and deployment concerns ourselves.

## Decision

Use **Next.js (App Router) with TypeScript** for the entire web application.

## Consequences

**Good**

- One codebase covers landing, campaign, mission, lobby, and live round.
- Static content (quotes, era copy) can be rendered on the server and cached.
- Route Handlers give a natural place for room create/join validation and Supabase server clients.
- TypeScript catches schema and prop mistakes across the content and game layers.

**Bad**

- Larger framework surface than a Vite SPA; Server/Client Component boundaries must be respected.
- Supabase browser subscriptions live in Client Components, so realtime code cannot be a Server
  Component — this needs an explicit pattern (see ADR-0003).

## Implementation notes

- Keep `lib/game/` and `lib/content/` framework-agnostic pure TypeScript.
- Mark only interactive shells (`"use client"`) for timer, answer input, and Realtime channels.
- Use route segments matching `SITE.md`: `campaign/[mission]`, `multiplayer/[room]`.

## Related decisions

- ADR-0002 (Vitest), ADR-0003 (Supabase Realtime), ADR-0006 (pure game engine).
