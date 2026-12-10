// Tavern games: the DM opens a game, each phone plays once, the TV shows the
// pot and every score, and last call pays the winner through inventory lines
// the host's phone applies once. No Claude call, no database change.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tavernScene, parseTavernScene, tavernStake, tavernEntry, parseTavernEntry, tavernShown, tavernNow, tavernSettle, cupHand, judgeClaim, bluffDc, TAVERN_STAKE_MAX } from "../src/gamenight.js";
import { inventoryRequest, applyInventory, actionPop, readInventory, wagerRepeat } from "../src/encounter.js";
import { dmMadePost, declaredPost, storyReady } from "../src/autopilot.js";

const names = ["Mira", "The Oslo", "Bram"];
const post = (id, name, text) => ({ id, name, text, created: 1000 + id });

test("a game's update names the game and the stake, and reads back", () => {
  assert.equal(tavernScene("arm", 10), "🍺 Tavern game: Arm wrestling, 10 gp a head. Play on your phone.");
  assert.equal(tavernScene("liar", 0), "🍺 Tavern game: Liar's dice, for bragging rights. Play on your phone.");
  assert.equal(parseTavernScene(tavernScene("drink", 25)).game.key, "drink");
  assert.equal(parseTavernScene(tavernScene("drink", 25)).stake, 25);
  assert.equal(parseTavernScene(tavernScene("liar", 0)).stake, 0);
  assert.equal(parseTavernScene("🍺 Tavern game: Darts, 5 gp a head. Play on your phone."), null);
  assert.equal(tavernStake(500), TAVERN_STAKE_MAX);
  assert.equal(tavernStake(-3), 0);
  assert.equal(tavernStake("7.4"), 7);
});

test("entries read back with their score, and the story hides the game tag", () => {
  const arm = tavernEntry("arm", 41, { total: 18, natural: 13 });
  assert.equal(arm, "🍺 Arm wrestling: 18 (d20: 13) · game 41");
  assert.deepEqual({ ...parseTavernEntry(arm), game: parseTavernEntry(arm).game.key }, { game: "arm", score: 18, total: 18, natural: 13, round: "41" });
  assert.equal(tavernShown(arm), "🍺 Arm wrestling: 18 (d20: 13)");
  const liar = tavernEntry("liar", 41, { total: 15, natural: 11, claim: 4, face: 6, caught: false });
  assert.equal(liar, "🍺 Liar's dice: claims four 6s, believed: 4 (Deception 15, d20: 11) · game 41");
  assert.equal(parseTavernEntry(liar).score, 4);
  const caught = tavernEntry("liar", 41, { total: 7, natural: 3, claim: 1, face: 2, caught: true });
  assert.equal(caught, "🍺 Liar's dice: claims one 2, caught bluffing: 0 (Deception 7, d20: 3) · game 41");
  assert.equal(parseTavernEntry(caught).score, 0);
  assert.equal(parseTavernEntry(caught).caught, true);
  assert.equal(tavernShown("I raise my tankard."), "I raise my tankard.");
});

test("liar's dice: the best hand, and a bluff has to beat a harder DC the bigger it is", () => {
  assert.deepEqual(cupHand([3, 5, 5, 2, 3]), { face: 5, count: 2 });
  assert.deepEqual(cupHand([1, 2, 3, 4, 6]), { face: 6, count: 1 });
  assert.deepEqual(cupHand([4, 4, 4, 4, 4]), { face: 4, count: 5 });
  assert.equal(bluffDc(1), 13);
  assert.equal(bluffDc(3), 19);
  assert.deepEqual(judgeClaim(2, 2, 1, 1), { score: 2, caught: false, over: 0 }, "an honest claim always stands");
  assert.deepEqual(judgeClaim(3, 2, 13, 9), { score: 3, caught: false, over: 1 });
  assert.deepEqual(judgeClaim(3, 2, 12, 9), { score: 0, caught: true, over: 1 });
  assert.equal(judgeClaim(5, 1, 3, 20).caught, false, "a natural 20 sells anything");
  assert.equal(judgeClaim(3, 2, 30, 1).caught, true, "a natural 1 never sells a bluff");
  assert.equal(judgeClaim(9, 5, 0, 5).score, 5, "a claim is at most five");
});

test("the game in play: first entry per character counts, only this game, only the party", () => {
  const scenes = [{ id: 40, text: tavernScene("arm", 10) }, { id: 41, text: tavernScene("drink", 10) }];
  const actions = [
    post(1, "Mira", tavernEntry("drink", 41, { total: 12, natural: 10 })),
    post(2, "Mira", tavernEntry("drink", 41, { total: 20, natural: 18 })),
    post(3, "The Oslo", tavernEntry("drink", 41, { total: 16, natural: 14 })),
    post(4, "Bram", tavernEntry("arm", 41, { total: 19, natural: 17 })),
    post(5, "Bram", tavernEntry("drink", 40, { total: 19, natural: 17 })),
    post(6, "Stranger", tavernEntry("drink", 41, { total: 25, natural: 20 }))
  ];
  const now = tavernNow(scenes, actions, names);
  assert.equal(now.game.key, "drink");
  assert.equal(now.open, true);
  assert.deepEqual(now.entries.map(entry => [entry.name, entry.score]), [["The Oslo", 16], ["Mira", 12]]);
  assert.equal(now.pot, 20);
  assert.deepEqual(now.leaders, ["The Oslo"]);
  const closed = tavernNow([...scenes, { id: 42, text: tavernSettle(now).scene }], actions, names);
  assert.equal(closed.open, false);
  assert.equal(tavernNow([{ id: 1, text: "The door creaks." }], actions, names), null);
});

test("last call: the winner takes the pot, ties split it, and losers pay their stake", () => {
  const scenes = [{ id: 50, text: tavernScene("arm", 10) }];
  const one = tavernNow(scenes, [post(1, "Mira", tavernEntry("arm", 50, { total: 14, natural: 12 })),
    post(2, "The Oslo", tavernEntry("arm", 50, { total: 19, natural: 15 })), post(3, "Bram", tavernEntry("arm", 50, { total: 8, natural: 5 }))], names);
  const won = tavernSettle(one);
  assert.equal(won.scene, "🍺 Last call: Oslo wins arm wrestling (19) and the 30 gp pot!");
  assert.deepEqual(won.posts, [
    { name: "The Oslo", text: "🍺 wins 20 gp at arm wrestling · game 50" },
    { name: "Mira", text: "🍺 loses 10 gp at arm wrestling · game 50" },
    { name: "Bram", text: "🍺 loses 10 gp at arm wrestling · game 50" }
  ]);
  const tie = tavernSettle(tavernNow(scenes, [post(1, "Mira", tavernEntry("arm", 50, { total: 19, natural: 12 })),
    post(2, "The Oslo", tavernEntry("arm", 50, { total: 19, natural: 15 })), post(3, "Bram", tavernEntry("arm", 50, { total: 8, natural: 5 }))], names));
  assert.equal(tie.scene, "🍺 Last call: Mira and Oslo tie at arm wrestling (19) and split the 30 gp pot!");
  assert.deepEqual(tie.posts, [{ name: "Mira", text: "🍺 wins 5 gp at arm wrestling · game 50" }, { name: "The Oslo", text: "🍺 wins 5 gp at arm wrestling · game 50" }, { name: "Bram", text: "🍺 loses 10 gp at arm wrestling · game 50" }]);
  const alone = tavernSettle(tavernNow(scenes, [post(1, "Mira", tavernEntry("arm", 50, { total: 19, natural: 12 }))], names));
  assert.equal(alone.posts.length, 0);
  assert.match(alone.scene, /not enough players/);
  const free = tavernSettle(tavernNow([{ id: 60, text: tavernScene("liar", 0) }], [post(1, "Mira", tavernEntry("liar", 60, { total: 15, natural: 11, claim: 3, face: 6 })),
    post(2, "Bram", tavernEntry("liar", 60, { total: 4, natural: 2, claim: 4, face: 2, caught: true }))], names));
  assert.equal(free.scene, "🍺 Last call: Mira wins liar's dice (3)!");
  assert.deepEqual(free.posts, []);
});

test("winnings go on the sheet once; a loss takes what's left", () => {
  assert.deepEqual(inventoryRequest("🍺 wins 20 gp at arm wrestling"), { kind: "wager", gold: 20, game: "arm wrestling" });
  assert.deepEqual(inventoryRequest("🍺 loses 10 gp at liar's dice"), { kind: "wager", gold: -10, game: "liar's dice" });
  assert.equal(inventoryRequest(tavernEntry("arm", 1, { total: 5, natural: 5 })), null, "an entry moves no gold");
  const party = [{ name: "Mira", role: "Rogue", moves: "any | 💰 Gold — 15 gp" }, { name: "Bram", role: "Fighter", moves: "any | 💰 Gold — 4 gp" }];
  const up = applyInventory(party, "Mira", inventoryRequest("🍺 wins 20 gp at arm wrestling"), 7);
  assert.equal(readInventory(up.party[0].moves).gold, 35);
  assert.match(up.note, /Mira won 20 gp at arm wrestling/);
  assert.equal(applyInventory(up.party, "Mira", inventoryRequest("🍺 wins 20 gp at arm wrestling"), 7).skipped, true);
  const down = applyInventory(party, "Bram", inventoryRequest("🍺 loses 10 gp at arm wrestling"), 8);
  assert.equal(readInventory(down.party[1].moves).gold, 0);
  assert.match(down.note, /Bram lost 4 gp/);
  assert.deepEqual(actionPop("Mira", "🍺 wins 20 gp at arm wrestling"), { text: "🍺 Mira wins 20 gp at arm wrestling!", tone: "gold" });
});

test("a game's gold is paid once, even when two screens call last call", () => {
  const line = "🍺 wins 20 gp at arm wrestling · game 50";
  assert.deepEqual(inventoryRequest(line), { kind: "wager", gold: 20, game: "arm wrestling", round: "50" });
  assert.equal(tavernShown(line), "🍺 wins 20 gp at arm wrestling", "the story hides the game tag");
  assert.deepEqual(actionPop("Mira", line), { text: "🍺 Mira wins 20 gp at arm wrestling!", tone: "gold" });
  const actions = [post(7, "Mira", line), post(8, "Bram", "🍺 loses 10 gp at arm wrestling · game 50"), post(9, "Mira", line), post(10, "Mira", "🍺 wins 20 gp at arm wrestling · game 61")];
  assert.equal(wagerRepeat(actions, actions[0]), false);
  assert.equal(wagerRepeat(actions, actions[1]), false);
  assert.equal(wagerRepeat(actions, actions[2]), true, "the second screen's line");
  assert.equal(wagerRepeat(actions, actions[3]), false, "a new game pays again");
  assert.equal(wagerRepeat([post(1, "Mira", "🍺 wins 20 gp at arm wrestling"), post(2, "Mira", "🍺 wins 20 gp at arm wrestling")], post(2, "Mira", "🍺 wins 20 gp at arm wrestling")), false, "an untagged line isn't matched");
});

test("the AI DM doesn't take a turn for a tavern game", () => {
  for (const text of [tavernEntry("arm", 1, { total: 5, natural: 5 }), "🍺 wins 20 gp at arm wrestling"]) {
    assert.ok(dmMadePost({ text }));
    assert.equal(declaredPost({ text }), false);
  }
  const room = { party: [{ name: "Mira" }], actions: [post(9, "Mira", tavernEntry("arm", 1, { total: 5, natural: 5 }))], scenes: [] };
  assert.equal(storyReady({ room, mark: { after: 0 }, now: 1000 + 9 + 600000 }).go, false);
  room.actions.push(post(10, "Mira", "I raise my tankard to the room."));
  assert.equal(storyReady({ room, mark: { after: 0 }, now: 1000 + 10 + 600000 }).go, true, "a real post still wakes it");
});

test("the host's phone, the player's phone and the TV are wired up", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  for (const id of ["tavern", "tavern-form", "tavern-game", "tavern-stake", "tavern-live", "tavern-now", "tavern-close", "tavern-status", "tavern-play",
    "board-tavern", "board-tavern-game", "board-tavern-pot", "board-tavern-scores", "board-tavern-hint"]) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.match(app, /drawTavern\(\)/);
  assert.match(app, /drawTavernBoard\(\)/);
  assert.match(app, /inspireShown\(tavernShown\(action\.text\)\)/, "the story hides the game tag");
  assert.match(app, /Last call first, so a second press here can't pay twice/);
  assert.match(app, /await tavernLoad\(\);\s+const \{ scenes, actions \} = tavernLists\(\);/, "last call settles from the whole session");
  assert.match(app, /wagerRepeat\(actions, action\)/, "a repeated payout is recorded but changes nothing");
  assert.match(app, /dnd-tavern-cup:/, "the cup is kept on the phone so a reload can't shake again");
});
