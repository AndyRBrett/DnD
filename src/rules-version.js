// The combat rules this build runs: a fingerprint of the rule files the app
// and dnd-advise share (src/autopilot.js, src/encounter.js, src/dice.js, src/rules.js).
// The host's open tab reports it with its heartbeat and the server with each
// sweep, and the pre-game check compares both with this repo's, so a tab or a
// server on older rules shows "Reload this tab" or "Server update pending"
// instead of a green check. npm test fails when the rule files change and
// this isn't updated: run `node scripts/rules-version.mjs`.
export const RULES = "r-5749e824";
