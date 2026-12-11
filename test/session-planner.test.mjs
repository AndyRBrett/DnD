// Muse's DM session planner: prep between game nights on the DM's phone.
// NPCs to feature, fights ready to load into the encounter, and notes; it
// posts nothing, players never see it, and it makes no Claude call.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanPlan, planEmpty, fightLabel, planBlock, withPlan, PLAN_START, PLAN_END } from "../src/gamenight.js";

test("a plan keeps its NPCs, fights and notes tidy", () => {
  const plan = cleanPlan({ npcs: ["Vela", "Vela", "  Brann  ", ""], fights: [{ title: " Bridge ambush ", enemy: "Bandit", count: "4" }, { enemy: "" }, { enemy: "Ogre", count: 99, custom: true }], notes: "The bell is a trap." });
  assert.deepEqual(plan.npcs, ["Vela", "Brann"]);
  assert.deepEqual(plan.fights, [{ title: "Bridge ambush", enemy: "Bandit", custom: false, count: 4 }, { title: "", enemy: "Ogre", custom: true, count: 30 }]);
  assert.equal(fightLabel(plan.fights[0]), "Bridge ambush: 4 × Bandit");
  assert.equal(fightLabel(plan.fights[1]), "30 × Ogre");
  assert.equal(planEmpty(cleanPlan(null)), true);
  assert.equal(planEmpty(plan), false);
  assert.equal(cleanPlan({ notes: "x".repeat(5000) }).notes.length, 3000);
});

test("the plan goes into the AI DM's notes once, above the DM's own", () => {
  const plan = cleanPlan({ npcs: ["Vela"], fights: [{ enemy: "Bandit", count: 2 }], notes: "Ring the bell at midnight." });
  const block = planBlock(plan, [{ name: "Vela", where: "Thornwick Keep", note: "gruff" }]);
  assert.equal(block, PLAN_START + "\nNPCs to feature: Vela (Thornwick Keep: gruff)\nFights ready: 2 × Bandit\nNotes: Ring the bell at midnight.\n" + PLAN_END);
  const once = withPlan("The villain is the mayor.", block);
  assert.equal(withPlan(once, block), once, "a second time replaces the first");
  assert.ok(once.endsWith("The villain is the mayor."));
  assert.equal(withPlan(once, ""), "The villain is the mayor.");
  // The DM's own notes are never cut to fit (Codex review): the plan is, or there's no room.
  assert.equal(withPlan("y".repeat(2990), block), null);
  const long = planBlock(cleanPlan({ notes: "z ".repeat(1500) }), []);
  const fitted = withPlan("My own notes.", long);
  assert.ok(fitted.length <= 3000);
  assert.ok(fitted.endsWith("My own notes."));
  assert.ok(fitted.includes("…\n" + PLAN_END));
  assert.equal(withPlan(fitted, block), block + "\n\nMy own notes.", "a later, shorter plan replaces the cut one");
  assert.equal(planBlock(cleanPlan({}), []), "");
});

test("the planner is the DM's alone, posts nothing and makes no Claude call", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const dm = html.slice(html.indexOf("<!-- DM -->"));
  assert.ok(dm.indexOf('<section id="planner"') > 0 && dm.indexOf('<section id="planner"') < dm.indexOf('<section id="encounter"'));
  const nav = html.slice(html.indexOf('<nav id="dm-jump"'), html.indexOf("</nav>", html.indexOf('<nav id="dm-jump"')));
  assert.match(nav, /data-jump="encounter">Encounter<\/button>\n\s+<button type="button" class="chip" data-jump="planner">Plan<\/button>/);
  assert.match(app, /\$\("planner"\)\.hidden = !isHost \|\| boardMode;/);
  const code = app.slice(app.indexOf("const PLAN_KEY = "), app.indexOf("// One tap: the stock (or saved) stat block"));
  assert.doesNotMatch(code, /backend\.|dmAsk|postScene|postAction|saveJournal/);
  // A saved fight loads the same way Quick add does: HP rolled, initiative if a fight is on.
  assert.match(code, /joinFight\(createEnemies\(known, fight\.count, undefined, enemies\)\)/);
  assert.match(code, /saveEncounter\(\);\n\s+drawEncounter\(\);/);
  // The AI DM button only where Claude DMs, and it saves through the notes' own path.
  assert.match(code, /\$\("plan-to-ai"\)\.hidden = \$\("ai-dm"\)\.hidden \|\| planEmpty\(plan\);/);
  assert.match(code, /\$\("ai-dm-notes"\)\.dispatchEvent\(new Event\("input"\)\);/);
  assert.match(code, /if \(next === null\) \{ \$\("plan-status"\)\.textContent = "The AI DM's notes are full\./);
  // A chip or Remove keeps notes typed in the last 400 ms (Codex review).
  assert.match(code, /const savePlan = plan => \{ clearTimeout\(planNotesTimer\); storage\.set\(PLAN_KEY, JSON\.stringify\(cleanPlan\(\{ \.\.\.plan, notes: \$\("plan-notes"\)\.value \}\)\)\); drawPlanner\(\); \};/);
});
