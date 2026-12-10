// Dot's "make reconnects self-explanatory": a phone back at the table (a
// reload, the connection back, back from another app) is told whose turn it
// is and what the table waits on, without any old prompt asked again.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { rightNow } from "../src/gamenight.js";

test("right now says whose turn it is and what the table waits on", () => {
  assert.equal(rightNow({ fight: true, round: 3, turn: { name: "Mira", kind: "pc" }, me: "Mira",
    owed: [{ who: "The Rogue", label: "Dexterity save" }, { who: "Mira", label: "Perception check" }] }),
    "Round 3: your turn. Waiting on Rogue's Dexterity save and your Perception check.");
  assert.equal(rightNow({ fight: true, round: 2, turn: { name: "Goblin boss", kind: "enemy" }, me: "Roan" }), "Round 2: Goblin boss acts.");
  assert.equal(rightNow({ fight: true, round: 1, turn: { name: "Roan", kind: "pc" }, me: "Mira" }), "Round 1: Roan's turn.");
  assert.equal(rightNow({ fight: true, unrolled: ["Roan", "Mira"], me: "Mira" }), "A fight is starting: waiting on initiative from Roan and you.");
  assert.equal(rightNow({ fight: true }), "A fight is starting: waiting for the DM to begin round 1.");
  assert.equal(rightNow({ me: "Roan" }), "No fight on, and nothing's waiting on you.");
  assert.equal(rightNow({}), "No fight on, and no rolls are waiting.");
  assert.equal(rightNow({ owed: [{ who: "Roan", label: "Stealth check" }], me: "Mira" }), "Waiting on Roan's Stealth check.");
  const many = ["A", "B", "C", "D", "E"].map(who => ({ who, label: "Wisdom save" }));
  assert.match(rightNow({ owed: many }), /^Waiting on A's Wisdom save, B's Wisdom save and C's Wisdom save and 2 more\.$/);
  assert.equal(rightNow({ ended: true, fight: true, turn: { name: "Mira" } }), "");
});

test("the app says it once per rejoin and asks nothing again", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(html, /<p id="catch-up-now"[^>]*role="status"[^>]*hidden><\/p>/);
  // Every way back in marks a rejoin: a stalled or failed refresh, and a minute away.
  assert.equal(app.match(/"RECONNECTING"; \$\("connection"\)\.classList\.remove\("is-role"\);( |\n\s*)rejoining = true;/g)?.length, 2);
  assert.match(app, /Date\.now\(\) - hiddenSince >= REJOIN_AWAY\) rejoining = true/);
  assert.match(app, /let rejoining = true;/, "a reload is a rejoin");
  // The first fresh snapshot afterwards says where things stand, once.
  assert.match(app, /applyRoom\(fresh\);\n\s+cacheRoom\(fresh\);[\s\S]{0,200}if \(rejoining\) \{ rejoining = false; showRightNow\(\); \}/);
  // Words only: the line is built from the snapshot, never a roll tray, chime or post.
  const show = app.slice(app.indexOf("function tableRightNow()"), app.indexOf("// One refresh at a time"));
  assert.doesNotMatch(show, /alertMe|SOUNDS|postAction|openTray|\.click\(\)|backend\./);
  assert.match(show, /statusPop\("👋 Welcome back\. " \+ line, "status", false, 8000\)/);
  // A turn that began before this phone (re)loaded doesn't chime again.
  assert.match(app, /if \(previous && !previousCached\) alertMe\("turn"\);/);
  assert.match(app, /combatChanged\(previous, previousCached\)/);
});
