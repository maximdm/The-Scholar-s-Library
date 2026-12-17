import fs from "node:fs";
import path from "node:path";

/** ADR-0011: third-party notices must ship with the build. */
const root = process.cwd();
const src = path.join(root, "docs", "THIRD_PARTY_NOTICES.md");
const dest = path.join(root, "public", "THIRD_PARTY_NOTICES.md");

fs.mkdirSync(path.dirname(dest), { recursive: true });
const body = fs.readFileSync(src, "utf8");
fs.writeFileSync(
  dest,
  `<!-- Generated from docs/THIRD_PARTY_NOTICES.md by scripts/sync-notices.mjs. Do not edit. -->\n\n${body}`,
  "utf8",
);
console.log(`Synced third-party notices to public/ (${body.length} chars)`);
