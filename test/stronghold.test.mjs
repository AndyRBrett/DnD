import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanStronghold, strongholdRooms, buildRoom, addToChest, strongholdGift, strongholdLabel, strongholdLines,
  strongholdPost, parseStrongholdUse, sessionStrongholdUses, strongholdUsed, strongholdUseLines, STRONGHOLD_ROOMS, STRONGHOLD_MARK,
  cleanJournal, mergeJournal, journalLines, inventoryRequest, applyInventory, setGold, readInventory, actionPop } from "../src/encounter.js";
import { tableText, declaredPost, storyReady } from "../src/autopilot.js";
import { aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const party = ["Mira", "Oslo"];
const claimed = () => buildRoom(cleanStronghold({ name: "Ravenhold", kind: "keep", chest: 400 }), "claim").stronghold;

test("stronghold: claimed first, rooms cost gold from the chest, each built once", () => {
  const fresh = cleanStronghold({ name: "Ravenhold", kind: "keep", chest: 120 });
  assert.equal(fresh.kind, "keep");
  assert.deepEqual(fresh.built, []);
  assert.equal(strongholdRooms(fresh).filter(room => room.allowed).map(room => room.id).join(), "claim", "only the claim is open at first");
  assert.match(buildRoom(fresh, "claim").error, /costs 200 gp; the chest has 120 gp/);
  assert.match(buildRoom(fresh, "barracks").error, /Claim it first/);
  const hold = claimed();
  assert.equal(hold.chest, 200);
  assert.deepEqual(hold.built, ["claim"]);
  const forge = buildRoom(hold, "forge");
  assert.equal(forge.error, "");
  assert.equal(forge.stronghold.chest, 50);
  assert.match(buildRoom(forge.stronghold, "forge").error, /already built/);
  assert.equal(cleanStronghold({ kind: "tavern" }).name, "The Tavern");
  assert.equal(cleanStronghold({ kind: "castle" }).kind, "keep");
  assert.deepEqual(cleanStronghold({ built: ["barracks"] }).built, [], "nothing stands before the claim");
  assert.equal(cleanStronghold([]), null);
  assert.equal(STRONGHOLD_ROOMS.keep.length, 6);
  assert.equal(STRONGHOLD_ROOMS.tavern.length, 6);
});

test("stronghold: gold goes in from a player's sheet once, through the host's phone", () => {
  assert.deepEqual(inventoryRequest(strongholdGift(50)), { kind: "stronghold", gold: 50 });
  assert.equal(strongholdGift(50), "🏰 gives 50 gp to the stronghold");
  const sheets = [{ name: "Mira", role: "Rogue", moves: setGold("", 80) }];
  const paid = applyInventory(sheets, "Mira", { kind: "stronghold", gold: 50 }, 7);
  assert.equal(readInventory(paid.party[0].moves).gold, 30);
  assert.match(paid.note, /Mira put 50 gp in the stronghold's chest/);
  assert.ok(applyInventory(paid.party, "Mira", { kind: "stronghold", gold: 50 }, 7).skipped, "the same request isn't taken twice");
  assert.match(applyInventory(sheets, "Mira", { kind: "stronghold", gold: 500 }).note, /doesn't have 500 gp/);
  assert.equal(applyInventory(sheets, "Mira", { kind: "stronghold", gold: 500 }, 8).refused, true, "a refused gift is marked refused, so the host doesn't credit the chest");
  const hold = cleanStronghold({ name: "Ravenhold", chest: 10 });
  const after = addToChest(hold, [{ id: 7, gold: 50 }, { id: 9, gold: 25 }]);
  assert.equal(after.chest, 85);
  assert.equal(after.upto, 9);
  assert.equal(addToChest(after, [{ id: 7, gold: 50 }]).chest, 85, "a gift already in the chest isn't counted twice");
  assert.equal(actionPop("Mira", strongholdGift(50)).text, "🏰 Mira puts 50 gp in the stronghold's chest");
});

test("stronghold: a built room's perk is called on once a session and the AI DM delivers it", () => {
  const hold = buildRoom(claimed(), "barracks").stronghold;
  const barracks = strongholdRooms(hold).find(room => room.id === "barracks");
  const text = strongholdPost(barracks);
  assert.ok(text.startsWith(STRONGHOLD_MARK));
  assert.deepEqual(parseStrongholdUse(text), { room: "Barracks", perk: barracks.perk });
  const actions = [{ id: 4, name: "Mira", text, created: 40 }, { id: 5, name: "Oslo", text, created: 50 }];
  assert.deepEqual(sessionStrongholdUses(actions, party).map(use => use.name), ["Mira"]);
  assert.ok(strongholdUsed(actions, "barracks", party));
  const journal = { stronghold: hold };
  assert.match(strongholdUseLines(actions, [], journal, party, 3), /STRONGHOLD CALLED: Mira calls on the stronghold's Barracks/);
  assert.match(strongholdUseLines(actions, [], journal, party, 4), /STRONGHOLD ALREADY USED THIS SESSION: Barracks/);
  assert.equal(strongholdUseLines(actions, [], { stronghold: claimed() }, party, 3), "", "a room that isn't built delivers nothing");
  assert.ok(declaredPost({ text }), "calling on it wakes the AI DM like any move");
  assert.ok(!declaredPost({ text: strongholdGift(5) }), "putting gold in doesn't");
  const room = { party: party.map(name => ({ name })), actions: [{ ...actions[0], created: Date.now() - 600000 }], scenes: [], here: [{ character: 0 }] };
  assert.match(tableText({ room, journal, mark: { after: 3 } }), /STRONGHOLD CALLED: Mira/);
  assert.equal(storyReady({ room, mark: { after: 0 } }).go, true);
  assert.match(aiDmSystem, /STRONGHOLD CALLED/);
});

test("stronghold rides in the journal: kept, read by the AI DM, shown on the TV", () => {
  const journal = cleanJournal({ quests: [], npcs: [], stronghold: buildRoom(claimed(), "library").stronghold });
  assert.equal(journal.stronghold.name, "Ravenhold");
  assert.equal(cleanJournal({ quests: [], npcs: [] }).stronghold, undefined);
  assert.ok(mergeJournal(journal, { quests: [{ title: "Find the key" }] }).journal.stronghold, "a DM turn's merge keeps it");
  assert.match(journalLines(journal), /STRONGHOLD \(the party's own keep, Ravenhold; the players build it with gold, never you\): built: Claim the keep .*Library/);
  assert.match(strongholdLines(journal), /Next: Barracks for 150 gp\. Chest: 0 gp\./);
  assert.equal(strongholdLabel(journal.stronghold), "🏰 Ravenhold · 2 of 6 rooms · 0 gp in the chest");
  assert.equal(strongholdLabel(cleanStronghold({ name: "The Gilded Goose", kind: "tavern", chest: 40 })), "🍺 The Gilded Goose · not claimed yet · 40 gp in the chest");
});

test("stronghold: migration 0048 keeps it hosted with the other keys, the phone and TV show it, and the copies match", async () => {
  const sql = await read("supabase/migrations/0048_dnd_journal_stronghold.sql");
  assert.match(sql, /p_data \? 'stronghold' and jsonb_typeof\(p_data -> 'stronghold'\) not in \('object', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('stronghold', p_data -> 'stronghold'\)/);
  for (const key of ["nemesis", "clocks", "factions", "places"]) assert.match(sql, new RegExp("jsonb_build_object\\('" + key + "', p_data -> '" + key + "'\\)"));
  assert.match(sql, /dnd_host_room\(p_code\)/);
  assert.match(await read("src/worker.js"), /data\.stronghold \? \{ stronghold: data\.stronghold \}/);
  const html = await read("src/index.html");
  for (const id of ["board-stronghold", "journal-stronghold-box", "journal-stronghold", "journal-stronghold-give", "journal-stronghold-form"]) assert.match(html, new RegExp('id="' + id + '"'));
  const app = await read("src/app.js");
  assert.match(app, /function drawStronghold\(\)/);
  assert.match(app, /function drawBoardStronghold\(\)/);
  assert.match(app, /addToChest\(journal\.stronghold, gifts\)/, "the host's phone puts gifts in the chest");
  assert.match(app, /result\.party && !result\.refused && request\.kind === "stronghold"/, "a refused gift (not enough gold) never reaches the chest");
  assert.ok(app.indexOf("await backend.saveJournal(room, next);") < app.indexOf("if (changed) await backend.saveParty(room, party);"), "the chest is saved before the sheets");
  for (const name of ["advice.js", "autopilot.js", "encounter.js", "rules-version.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});
