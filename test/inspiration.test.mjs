// Inspiration votes: the DM opens a vote, phones vote for someone else, the
// most votes earn Inspiration (ties all earn it), using it is a post, and the
// votes feed tonight's Fan Favorite award. No Claude call, no database change.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { voteScene, voteBallot, parseBallot, ballots, voteNow, voteResultScene, inspirationWinners, inspirationHeld, useInspiration, parseAwards } from "../src/gamenight.js";
import { sessionStats } from "../src/encounter.js";
import { dmMadePost } from "../src/autopilot.js";

const names = ["Mira", "The Oslo", "Bram"];
const scenes = [{ id: 40, text: "The bridge collapses behind you.", created: 100 }, { id: 41, text: voteScene(""), created: 200 }];
const post = (id, name, text, created = 200 + id) => ({ id, name, text, created });

test("a ballot names who it's for and which vote", () => {
  assert.equal(voteScene("Best line of the night?"), "⭐ Inspiration vote: Best line of the night? Vote on your phone.");
  assert.equal(voteBallot("The Oslo", 41), "⭐ Vote: The Oslo · vote 41");
  assert.deepEqual(parseBallot("⭐ Vote: The Oslo · vote 41"), { name: "The Oslo", round: "41" });
  assert.equal(parseBallot("⭐ Uses Inspiration for advantage."), null);
});

test("the newest ballot per voter counts, never for yourself or someone not at the table", () => {
  const actions = [post(1, "Mira", voteBallot("Oslo", 41)), post(2, "Mira", voteBallot("Bram", 41)), post(3, "Bram", voteBallot("Bram", 41)),
    post(4, "The Oslo", voteBallot("Ghost", 41)), post(5, "The Oslo", voteBallot("Bram", 40))];
  assert.deepEqual([...ballots(actions, 41, names)], [["Mira", "Bram"]]);
});

test("the vote in play tallies, finds the leaders and closes on a result", () => {
  const actions = [post(1, "Mira", voteBallot("Bram", 41)), post(2, "The Oslo", voteBallot("Bram", 41)), post(3, "Bram", voteBallot("Mira", 41))];
  const now = voteNow(scenes, actions, names);
  assert.equal(now.open, true);
  assert.equal(now.question, "who had the best moment?");
  assert.equal(now.votes.size, 3);
  assert.deepEqual(now.leaders, ["Bram"]);
  assert.equal(now.top, 2);
  const result = voteResultScene(now.leaders, now.top);
  assert.equal(result, "⭐ Inspiration: Bram earns Inspiration (2 votes): advantage on one roll of their choice.");
  assert.equal(voteNow([...scenes, { id: 42, text: result, created: 300 }], actions, names).open, false);
  assert.equal(voteNow(scenes.slice(0, 1), actions, names), null);
});

test("ties all earn it, and no votes earns nobody", () => {
  const tie = voteResultScene(["Mira", "The Oslo"], 1);
  assert.equal(tie, "⭐ Inspiration: Tie! Mira and Oslo each earn Inspiration (1 vote each): advantage on one roll of their choice.");
  assert.deepEqual(inspirationWinners(tie, names), ["Mira", "The Oslo"]);
  assert.deepEqual(inspirationWinners(voteResultScene([], 0), names), []);
  assert.deepEqual(inspirationWinners("Bram earns a sword.", names), []);
});

test("Inspiration is held from the win until it's used, and doesn't stack", () => {
  const won = [...scenes, { id: 42, text: voteResultScene(["Bram"], 2), created: 300 }];
  assert.equal(inspirationHeld(won, [], "Bram", names), true);
  assert.equal(inspirationHeld(won, [], "Mira", names), false);
  const used = [post(9, "Bram", useInspiration("Stealth"), 400)];
  assert.equal(useInspiration("Stealth"), "⭐ Uses Inspiration for advantage on Stealth.");
  assert.equal(inspirationHeld(won, used, "Bram", names), false);
  const again = [...won, { id: 43, text: voteResultScene(["Bram"], 1), created: 500 }];
  assert.equal(inspirationHeld(again, used, "Bram", names), true);
});

test("votes make tonight's Fan Favorite award", () => {
  const { awards } = sessionStats([post(1, "Mira", voteBallot("Bram", 41)), post(2, "The Oslo", voteBallot("Mira", 41)), post(3, "The Oslo", voteBallot("Bram", 41)),
    post(4, "Bram", voteBallot("Bram", 41)), post(5, "Mira", voteBallot("Bram", 50))], names);
  const fan = awards.find(award => award.title === "⭐ Fan Favorite");
  assert.equal(fan.text, "⭐ Fan Favorite: Bram (3 Inspiration votes)");
  assert.deepEqual(parseAwards("🏆 Tonight's awards\n" + fan.text)[0], { icon: "⭐", title: "Fan Favorite", name: "Bram", why: "3 Inspiration votes" });
});

test("the AI DM doesn't answer ballots or Inspiration posts", () => {
  assert.equal(dmMadePost({ text: voteBallot("Bram", 41) }), true);
  assert.equal(dmMadePost({ text: useInspiration() }), true);
  assert.equal(dmMadePost({ text: "I leap across the gap" }), false);
});

test("the server's autopilot copy matches", async () => {
  for (const file of ["autopilot.js", "encounter.js"]) {
    assert.equal(await readFile("src/" + file, "utf8"), await readFile("supabase/functions/dnd-advise/" + file, "utf8"), file);
  }
});
