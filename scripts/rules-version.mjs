// Updates src/rules-version.js (and dnd-advise's copy) to the fingerprint of
// the combat rule files the app and dnd-advise share. npm test fails until
// it's run after those files change.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

export const RULE_FILES = ["src/autopilot.js", "src/encounter.js", "src/dice.js", "src/rules.js"];
const root = new URL("../", import.meta.url);

export async function rulesFingerprint() {
  const hash = createHash("sha256");
  for (const name of RULE_FILES) hash.update(name + "\n" + await readFile(new URL(name, root), "utf8") + "\n");
  return "r-" + hash.digest("hex").slice(0, 8);
}

export function rulesFile(version) {
  return `// The combat rules this build runs: a fingerprint of the rule files the app
// and dnd-advise share (${RULE_FILES.join(", ")}).
// The host's open tab reports it with its heartbeat and the server with each
// sweep, and the pre-game check compares both with this repo's, so a tab or a
// server on older rules shows "Reload this tab" or "Server update pending"
// instead of a green check. npm test fails when the rule files change and
// this isn't updated: run \`node scripts/rules-version.mjs\`.
export const RULES = "${version}";
`;
}

if (import.meta.url === "file://" + process.argv[1]) {
  const text = rulesFile(await rulesFingerprint());
  await writeFile(new URL("src/rules-version.js", root), text);
  await writeFile(new URL("supabase/functions/dnd-advise/rules-version.js", root), text);
  console.log(text.match(/"(r-[0-9a-f]{8})"/)[1]);
}
