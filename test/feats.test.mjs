// 🏅 Feats of legend: one-night feats read from tonight's posts, unlocked
// live on the TV's hero card once each, and listed in the host's stats.
import test from "node:test";
import assert from "node:assert/strict";
import { actionPop, hitHandledText, parseHitReport } from "../src/encounter.js";
import { readFile } from "node:fs/promises";
import { withFeatRound, inspireShown, stripFeatRound, FEATS, FEAT_ART, PARTY, everyoneIn, earnedFeats, featKeys, newFeats, featShow, featLine } from "../src/gamenight.js";

const names = ["Mira", "The Brute", "Ash"];
const post = (name, text) => ({ name, text });
const ids = (list, hero) => list.filter(feat => feat.hero === hero).map(feat => feat.id);

test("two natural 20s in a row is a Lucky Streak; apart they aren't", () => {
  assert.deepEqual(ids(earnedFeats([post("Mira", "🎲 Attack roll: 25 (d20: 20 + 5)"), post("Mira", "🎲 Perception: 24 (d20: 20 + 4)")], names), "Mira"), ["lucky"]);
  assert.deepEqual(ids(earnedFeats([post("Mira", "🎲 Attack roll: 25 (d20: 20 + 5)"), post("Mira", "🎲 Perception: 9 (d20: 5 + 4)"), post("Mira", "🎲 Stealth: 24 (d20: 20 + 4)")], names), "Mira"), []);
});
test("another hero's roll in between doesn't break a streak", () => {
  const night = [post("Mira", "🎲 Attack roll: 25 (d20: 20 + 5)"), post("Ash", "🎲 Attack roll: 9 (d20: 4 + 5)"), post("Mira", "🎲 Attack roll: 25 (d20: 20 + 5)")];
  assert.deepEqual(ids(earnedFeats(night, names), "Mira"), ["lucky"]);
});
test("three natural 20s is Hot Dice; two natural 1s in a row is Snake Eyes", () => {
  const twenty = "🎲 Check: 21 (d20: 20 + 1)", one = "🎲 Check: 2 (d20: 1 + 1)", mid = "🎲 Check: 11 (d20: 10 + 1)";
  assert.deepEqual(ids(earnedFeats([post("Ash", twenty), post("Ash", mid), post("Ash", twenty), post("Ash", mid), post("Ash", twenty)], names), "Ash"), ["hotdice"]);
  assert.deepEqual(ids(earnedFeats([post("Ash", one), post("Ash", one)], names), "Ash"), ["snake"]);
});
test("damage feats: Overkill at 30 in one hit, Centurion at 100 in a night", () => {
  assert.deepEqual(ids(earnedFeats([post("The Brute", "🎯 hit Ogre for 30 damage")], names), "The Brute"), ["overkill"]);
  assert.deepEqual(ids(earnedFeats([post("The Brute", "🎯 hit Ogre for 29 damage")], names), "The Brute"), []);
  const hits = Array.from({ length: 5 }, () => post("The Brute", "🎯 hit Ogre for 20 damage"));
  assert.deepEqual(ids(earnedFeats(hits, names), "The Brute"), ["centurion"]);
});
test("Hat Trick counts knockouts the DM applied, not every hit", () => {
  const ko = post("Ash", "🎯 hit Goblin for 7 damage · ✓ DM applied 💀");
  assert.deepEqual(ids(earnedFeats([ko, ko, post("Ash", "🎯 hit Goblin for 7 damage · ✓ DM applied 🩸"), post("Ash", "🎯 hit Goblin for 7 damage")], names), "Ash"), []);
  assert.deepEqual(ids(earnedFeats([ko, ko, ko], names), "Ash"), ["hattrick"]);
  assert.deepEqual(ids(earnedFeats([ko, ko, post("Ash", "🎯 hit Goblin for 7 damage · ✓ DM dismissed 💀")], names), "Ash"), [], "a dismissed hit isn't a knockout");
});
test("healing allies for 30 is Field Medic", () => {
  assert.deepEqual(ids(earnedFeats([post("Mira", "💚 heals Ash for 18 HP (Cure Wounds)"), post("Mira", "💚 heals Ash for 12 HP (Healing Word)")], names), "Mira"), ["medic"]);
});
test("death saves: stable is Defied Death; a natural 20 is Back from the Brink; then a knockout is Phoenix", () => {
  assert.deepEqual(ids(earnedFeats([post("Ash", "💀 death save 14: succeeds — stable")], names), "Ash"), ["defied"]);
  const knockoutFirst = [post("Ash", "🎯 hit Goblin for 7 damage · ✓ DM applied 💀"), post("Ash", "💀 death save 20: natural 20 — back up with 1 HP!")];
  assert.deepEqual(ids(earnedFeats(knockoutFirst, names), "Ash"), ["brink"], "a knockout before the comeback isn't a Phoenix");
  assert.deepEqual(ids(earnedFeats([...knockoutFirst, post("Ash", "🎯 hit Orc for 9 damage · ✓ DM applied 💀")], names), "Ash"), ["brink", "phoenix"]);
});
test("only the party earns feats, in party order then feat order", () => {
  const night = [post("Ogre", "🎯 hit Ash for 40 damage"), post("Ash", "🎯 hit Ogre for 31 damage"), post("Mira", "🎲 A: 21 (d20: 20 + 1)"), post("Mira", "🎲 B: 21 (d20: 20 + 1)"), post("Mira", "🎯 hit Ogre for 30 damage")];
  const feats = earnedFeats(night, names);
  assert.deepEqual(feats.map(feat => feat.hero + ":" + feat.id), ["Mira:lucky", "Mira:overkill", "Ash:overkill"]);
  assert.deepEqual(featKeys(feats), ["Mira|lucky", "Mira|overkill", "Ash|overkill"]);
  assert.deepEqual(earnedFeats(night, []), []);
  assert.deepEqual(earnedFeats(null, names), []);
});
test("feats count across the whole night, not just the room's latest posts", () => {
  // The room read keeps only the latest posts; the TV accumulates them. Two
  // reads' worth of hits, joined, make a Centurion neither read makes alone.
  const early = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, name: "The Brute", text: "🎯 hit Ogre for 20 damage" }));
  const late = [{ id: 5, name: "The Brute", text: "🎯 hit Ogre for 20 damage" }];
  assert.deepEqual(ids(earnedFeats(late, names), "The Brute"), []);
  assert.deepEqual(ids(earnedFeats([...early, ...late], names), "The Brute"), ["centurion"]);
});
test("the TV shows a new feat once, two at a time at most, the rest on the next read", () => {
  const feats = earnedFeats([post("Mira", "💀 death save 14: succeeds — stable"), post("Ash", "🎯 hit Ogre for 31 damage"), post("The Brute", "🎯 hit Ogre for 32 damage")], names);
  const seen = new Set();
  assert.equal(newFeats(seen, feats).length, 2);
  assert.deepEqual(newFeats(seen, feats).map(feat => feat.hero), ["Ash"]);
  assert.deepEqual(newFeats(seen, feats), [], "never twice");
});
test("feat card and stats line", () => {
  const [feat] = earnedFeats([post("The Brute", "🎯 hit Ogre for 33 damage")], names);
  const show = featShow({ name: "The Brute" }, feat);
  assert.equal(show.kicker, "Feat unlocked!");
  assert.equal(show.variant, "feat");
  assert.equal(show.initials, "💥");
  assert.equal(show.role, "Overkill");
  assert.deepEqual(show.lines, ["One hit for 30 or more damage"]);
  assert.equal(show.say, "Brute earns Overkill!");
  assert.equal(featLine(feat), "💥 Brute: Overkill");
  assert.equal(featShow({ name: "Ash" }, { id: "nope" }), null);
  assert.equal(new Set(FEATS.map(f => f.id)).size, FEATS.length, "feat ids are unique");
});
test("app wiring: the TV plays feats on the hero card and the host's stats list them", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/style.css", import.meta.url), "utf8");
  const feats = app.slice(app.indexOf("function boardFeats("), app.indexOf("function drawBoard("));
  assert.match(app, /\n  boardFeats\(first\);\n/, "the TV reads feats on every board read");
  assert.match(feats, /backend\.sessionLog\(room\)/, "the TV backfills the night from the session log when it opens");
  assert.match(feats, /if \(id && !log\.has\(id\)\) log\.set\(id, action\);/, "the backfill never overwrites a newer copy of a post");
  assert.match(feats, /board\.feats = new Set\(featKeys\(featLogFeats\(baseline\)\)\);/, "what was earned before the TV opened is noted, not replayed");
  assert.match(feats, /board\.featLog\.set\(String\(action\.id\), action\)/, "posts accumulate by id past the room's window");
  assert.match(feats, /if \(!board\.feats\) return;/, "nothing plays before the backfill is in");
  assert.match(feats, /for \(const feat of newFeats\(board\.feats, featLogFeats\(board\.featLog\)\)\)/);
  assert.match(app, /classList\.toggle\("is-feat", item\.variant === "feat"\)/);
  assert.match(app, /feats\.className = "stats-feats";/);
  assert.match(css, /\.board-hero\.is-feat \.hero-emblem\{[^}]*animation:feat-spin/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.board-hero\.is-feat \.hero-emblem\{animation:none\}/);
});
test("Dot's medallions: one plain SVG per feat, shown on the TV card and in the host's stats, with the unlock sting", async () => {
  const { existsSync } = await import("node:fs");
  for (const feat of FEATS.filter(f => FEAT_ART.has(f.id))) {
    const svg = await readFile(new URL("../src/art/feats/" + feat.id + ".svg", import.meta.url), "utf8");
    assert.match(svg, /^<svg [^>]*viewBox="0 0 512 512"/, feat.id);
    assert.ok(!/<script|href|on[a-z]+=|<foreignObject|<image/i.test(svg), feat.id + " medallion is plain shapes");
  }
  assert.ok(existsSync(new URL("../src/art/feats/unlock.mp3", import.meta.url)));
  const [feat] = earnedFeats([post("The Brute", "🎯 hit Ogre for 33 damage")], names);
  assert.equal(featShow({ name: "The Brute" }, feat).medal, "overkill");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.match(show, /medal\.src = "art\/feats\/" \+ encodeURIComponent\(item\.medal\) \+ "\.svg";/);
  assert.match(show, /medal\.alt = "";/, "decorative: the feat's name is text below");
  assert.match(show, /medal\.onerror = \(\) => \{ if \(board\.show === item\) \{ \$\("board-hero"\)\.classList\.remove\("is-crest"\); emblem\.textContent = item\.initials; \} \};/, "falls back to the emoji");
  assert.match(show, /!\(item\.medal && playSting\("art\/feats\/unlock\.mp3", item, 0\.8\)\)\) boom\(\);/, "the sting only with sound on and unlocked, else the usual boom");
  assert.match(app, /medal\.className = "stats-medal";\n    medal\.alt = "";\n    medal\.setAttribute\("aria-hidden", "true"\);/);
  const build = await readFile(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  assert.match(build, /binary\("art\/feats", "\.svg"\)/);
  assert.match(build, /binary\("art\/feats", "\.mp3"\)/);
});

test("Everyone In: every hero at the table lands a hit or a heal in one round", () => {
  const stamp = (text, round = 1, cutoff = null) => withFeatRound(text, { fightEnd: cutoff, combat: { round, turn: "pc:Mira", enemies: [{ id: "ogre-x" }] } });
  const hit = (name, round = 1, cutoff = null) => post(name, stamp("🎯 hit Ogre for 5 damage — Longsword", round, cutoff) + " · ✓ DM applied");
  const heal = (name, who = "Mira") => post(name, stamp("💚 heals " + who + " for 7 HP (Cure Wounds)"));
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), heal("Ash")], names), true);
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), hit("Mira"), hit("Ash")], names), true, "Extra Attack or reactions don't start a round");
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), hit("Ash", 2)], names), false, "rounds cannot mix");
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), hit("Ash", 1, 42)], names), false, "fights cannot mix");
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), heal("Ash", "Ash")], names), false, "self-healing is not ally healing");
  const pending = post("Ash", stamp("🎯 hit Ogre for 5 damage"));
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), pending], names), false, "unapplied hit");
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), post("Ash", "🎯 hit Ogre for 5 damage · ✓ DM applied")], names), false, "round unknown");
  assert.equal(parseHitReport(hitHandledText(pending.text)).amount, 5, "manual and autopilot use the same hit parser");
  assert.doesNotMatch(inspireShown(hitHandledText(pending.text)), /feat/);
  // A dismissed hit or a zero isn't a contribution; misses and chatter don't break the round.
  assert.equal(everyoneIn([hit("Mira"), post("The Brute", "🎯 hit Ogre for 9 damage — Axe · ✓ DM dismissed"), hit("Ash")], names), false);
  assert.equal(everyoneIn([hit("Mira"), post("Ash", "❌ missed Ogre"), hit("The Brute"), hit("Ash")], names), true);
  // Only heroes at the table count; a table of one never earns it.
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute")], names), false, "two at a table of three isn't the whole party");
  const four = [...names, "Dot"];
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), hit("Ash")], four), true, "Dot hasn't posted tonight: the three at the table count");
  // Dot sitting down later can't take back a feat the TV already called.
  assert.equal(everyoneIn([hit("Mira"), hit("The Brute"), hit("Ash"), post("Dot", "Hello")], four), true, "a later arrival keeps the earned feat");
  // But a hero already at the table has to be part of the round.
  assert.equal(everyoneIn([post("Dot", "Hello"), hit("Mira"), hit("The Brute"), hit("Ash")], four), false, "Dot was at the table and sat it out");
  assert.equal(everyoneIn([hit("Mira"), hit("Ash")], ["Mira", "Ash"]), true, "a party of two");
  assert.equal(everyoneIn([hit("Mira"), hit("Mira")], names), false);
  const feats = earnedFeats([hit("Mira"), hit("The Brute"), heal("Ash")], names);
  assert.deepEqual(feats.filter(f => f.id === "everyone").map(f => f.hero), [PARTY], "one party feat, not one per hero");
  assert.equal(featKeys(feats).filter(k => k.endsWith("|everyone")).length, 1);
  const show = featShow(undefined, feats.find(f => f.id === "everyone"));
  assert.equal(show.name, "The whole party");
  assert.equal(show.role, "Everyone In");
  assert.equal(show.medal, null, "no medallion yet: the emoji shows");
  assert.match(show.say, /^Everyone's in!/);
  assert.equal(featLine(feats.find(f => f.id === "everyone")), "🙌 Whole party: Everyone In");
});

test("tracked ally heals still pop on other players' phones without feat metadata", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const src = app.slice(app.indexOf("function popActions("), app.indexOf("const lootQueue"));
  const pops = [];
  const run = new Function("myIndex", "partyName", "lootFound", "lootReveal", "actionPop", "stripFeatRound", "statusPop",
    "let actionsSeen = null;\n" + src + "\nreturn popActions;"
  )(() => 0, () => "Mira", () => null, () => {}, actionPop, stripFeatRound, (line, tone) => pops.push({ line, tone }));
  run({ actions: [] }, false);
  const text = withFeatRound("💚 heals Mira for 7 HP (Cure Wounds)", {
    fightEnd: null, combat: { round: 2, turn: "pc:Ash", enemies: [{ id: "ogre-x" }] }
  });
  assert.match(text, /feat/);
  run({ actions: [{ id: 1, name: "Ash", text }] }, false);
  assert.deepEqual(pops, [{ line: "💚 Ash heals Mira for 7 HP (Cure Wounds)", tone: "up" }]);
});
