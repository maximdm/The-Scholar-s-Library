# Dependency notes

**Status (2026-12-16): `npm audit` reports 0 vulnerabilities.** 90 tests pass, typecheck and the
production build are clean, and all 13 UI routes return 200.

## What the original warning was

`npm install` reported 7 vulnerabilities (2 moderate, 3 high, 2 critical) plus blocked install
scripts for `esbuild`. `npm audit --json` showed they came from five packages:

| Package | Severity | Scope | Resolution |
| --- | --- | --- | --- |
| `vitest` / `@vitest/mocker` | moderate | **dev only** | `vitest` 3.2.7 → `5.1.2` |
| `tinypool` (via vitest) | critical | **dev only** | fixed by vitest 5.1.2 |
| `next-mdx-remote` | high | production | `5.0.0` → `6.0.0` (RCE in RSC of untrusted MDX) |
| `next` + its nested `postcss` | moderate / high | production | `15.5.31` → `16.5.2` |
| `zod` | high | production | `3.24.x` → `4.6.7` |

Four of the seven were dev-tooling only (Vitest's test runner), so they never shipped. The three
production ones — MDX rendering, Next's bundled PostCSS, and Zod validation — were worth fixing.

## Upgrade notes

- **Zod 4** requires `z.record(keySchema, valueSchema)`; `lib/progress/types.ts` was updated from
  the one-argument Zod 3 form. No other API changes were needed.
- **Next 16** uses Turbopack for builds and reconfigured `tsconfig.json` (`jsx: react-jsx`,
  `.next/dev/types` in `include`). Our App Router code already used Promise-based `params`, so no
  route changes were needed.
- **`next-mdx-remote` 6** is the RCE-hardened release. It restricts JS-expression attributes in
  MDX, so `<SeeAlso slugs={[...]} />` had to become `<SeeAlso slugs="a, b, c" />` in all six
  articles. `SeeAlso` now accepts a comma-separated string (and still tolerates an array). **Do
  not reintroduce `={...}` attributes in MDX content** — they silently render with undefined props
  under v6.
- `@supabase/supabase-js` is pinned exactly at `2.120.1` (Supabase skill: pin package versions),
  needed for `httpSend` + `persist`/Replay. `next`, `next-mdx-remote`, `vitest` and `zod` are also
  pinned so a future install cannot silently downgrade into an advisory range.

## Install-script warnings

npm 12 blocks install scripts not covered by `allowScripts`. `package.json` now declares:

```json
"allowScripts": {
  "esbuild@0.28.2": true,
  "esbuild@0.25.12": true
}
```

esbuild's postinstall only verifies/installs its platform binary; the optional
`@esbuild/win32-x64` package was already present, which is why builds worked before approval.
The blocked-scripts warning is gone.

The remaining line — `npm warn install-scripts .npmrc allow-scripts setting is being ignored because
package.json declares its own allowScripts field` — is npm reporting config precedence (a
user/global `.npmrc` setting vs the project's `allowScripts` field). There is no project `.npmrc`;
this is harmless and does not affect install or build.

## Policy

- Re-run `npm audit --omit=dev` when adding production dependencies; do not accept caret ranges on
  Supabase packages.
- Verify with `npm test && npm run typecheck && npm run build` after any dependency change.
- Prefer fixing the root package over `npm audit fix --force`, which would have forced major
  upgrades blindly and broken the Zod/MDX call sites.
