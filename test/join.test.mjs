import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { freeName, arrivalSteer, heroes } from "../src/campaign.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("joining mid-game: a taken name gets the next free numeral", () => {
  const party = [{ name: "Brakka" }, { name: "brakka II" }];
  assert.equal(freeName("Brakka", party), "Brakka III");
  assert.equal(freeName("Wren", party), "Wren");
  assert.equal(freeName("Wren", []), "Wren");
});

test("joining mid-game: the AI DM is told to bring the newcomer in without playing them, inside the prompt cap", () => {
  const steer = arrivalSteer([{ name: "Wren", role: "Halfling rogue · Level 10 · AC 16", backstory: "Used to deal cards at the casino." }]);
  assert.match(steer, /Wren \(Halfling rogue\): Used to deal cards at the casino\./);
  assert.match(steer, /narrate their arrival/);
  assert.match(steer, /Never decide what they say or do\./);
  const fight = arrivalSteer([{ name: "Wren" }], "", true);
  assert.match(fight, /join the fight now/);
  assert.match(fight, /roll initiative/);
  const long = "x".repeat(2000);
  const both = arrivalSteer(heroes.slice(0, 3).map(({ name, role }) => ({ name, role, backstory: long })), long);
  assert.ok(both.length <= 600, "fits the edge function's 600-character prompt cap");
  assert.match(arrivalSteer([{ name: "Wren" }], "the guard grows suspicious"), / Also: the guard grows suspicious$/, "the host's own steer still goes");
  assert.equal(arrivalSteer([], "just this"), "just this", "no newcomers leaves the steer alone");
});

test("joining mid-game: the AI DM card offers it, and every add path can bring the newcomer in", async () => {
  const html = await read("src/index.html");
  const card = html.slice(html.indexOf('id="ai-dm-body"'), html.indexOf('id="ai-dm-follow"'));
  for (const id of ["ai-dm-join", "join-ready", "join-concept", "join-go", "join-add", "join-arrive"]) assert.ok(card.includes('id="' + id + '"'), id + " sits in the AI DM card");
  const app = await read("src/app.js");
  assert.ok(app.includes('characterDraft = await backend.dmAsk(room, "character"'), "the editor's character tool still works");
  assert.ok(app.includes('joinDraft = await backend.dmAsk(room, "character"'), "the card builds through the same host-only tool");
  assert.ok(app.includes("if (joining.length) steer = arrivalSteer(joining, steer, Boolean(state?.combat));"), "the next DM turn narrates the arrival");
  assert.ok(app.includes('aiDmTurn($("ai-dm-steer").value.trim(), "➕ "'), "the arrival turn keeps the host's typed steer");
  assert.equal((app.match(/welcomeNewcomer\(/g) ?? []).length, 3, "defined once, called by the roster add and addToTable");
});
