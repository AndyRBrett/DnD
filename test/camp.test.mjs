// Camp between sessions: the evenings a character spends, what lands on the
// sheet, what the AI DM reads, and that a table that never camps is untouched.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { campScene, parseCampScene, campPost, parseCampPost, campShown, campDeed, campNow, campExtra, campGold, campGoods, campPrice, campRumors, campBreakScene, campLines, trainedSkills, trainingUse, trainingSpender, rumorGrade,
  CAMP_GOODS, CAMP_BUY_MAX, CAMP_ASKS, SKILLS, inventoryRequest, applyInventory, readInventory, addItem, setGold, sessionStats, boardMoment, actionPop } from "../src/encounter.js";
import { dmMadePost, declaredPost, storyReady, tableText } from "../src/autopilot.js";
import { creditsRoll } from "../src/gamenight.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const names = ["The White Wizard", "Mira", "Roan"];
const scenes = [{ id: 40, text: campScene("The Old Mill"), created: 1000 }];
const post = (id, name, text) => ({ id, name, text, created: 1000 + id });

test("camp opens with a scene and each evening reads back from its post", () => {
  assert.equal(campScene("the old mill."), "🏕️ Camp: the old mill. Two evenings by the fire: spend them on your phone.");
  assert.deepEqual(parseCampScene(campScene("The Old Mill")), { place: "The Old Mill" });
  assert.equal(parseCampScene(campScene("")).place, "by the roadside");
  assert.equal(parseCampScene("🏕️ The party takes a short rest (about an hour). Short-rest abilities are back; spend Hit Dice on your Sheet to heal."), null, "a rest isn't a camp");
  assert.deepEqual(parseCampPost(campPost("rest", 40, { temp: 5 })), { act: "rest", camp: "40", temp: 5 });
  assert.deepEqual(parseCampPost(campPost("train", 40, { skill: "Sleight of Hand" })), { act: "train", camp: "40", skill: "Sleight of Hand" });
  assert.deepEqual(parseCampPost(campPost("shop", 40, { items: ["Rope", "Potion of Healing", "A Dragon"] })), { act: "shop", camp: "40", items: ["Rope", "Potion of Healing"], gold: 51 });
  const rumor = parseCampPost(campPost("rumor", 40, { topic: "The Drowned Bell (again · twice)", skill: "Persuasion", total: 17 }));
  assert.deepEqual(rumor, { act: "rumor", camp: "40", topic: "The Drowned Bell again twice", skill: "Persuasion", total: 17, grade: "solid" });
  assert.deepEqual([rumorGrade(15), rumorGrade(14), rumorGrade(10), rumorGrade(9), rumorGrade(-1)], ["solid", "half", "half", "shaky", "shaky"]);
  assert.equal(parseCampPost("🏕️ At camp: sleeps deep"), null, "no camp, no evening");
  assert.equal(parseCampPost("🏕️ takes a short rest"), null);
  assert.equal(campShown(campPost("train", 40, { skill: "Stealth" })), "🏕️ At camp: trains Stealth");
  assert.equal(campDeed(campPost("rest", 40, { temp: 5 })), "sleeps deep");
  assert.equal(campDeed(campPost("rumor", 40, { topic: "The Drowned Bell", skill: "Persuasion", total: 17 })), "chases a rumor about The Drowned Bell: a solid lead");
  for (const ask of CAMP_ASKS) assert.ok(SKILLS.some(([skill]) => skill === ask.skill), ask.skill);
});

test("two evenings a hero count, for this camp only, until it breaks", () => {
  const actions = [
    post(1, "Mira", campPost("rest", 12, { temp: 3 })),
    post(3, "Mira", campPost("train", 40, { skill: "Stealth" })),
    post(2, "Mira", campPost("rest", 40, { temp: 3 })),
    post(4, "Mira", campPost("shop", 40, { items: ["Rope"] })),
    post(5, "white wizard", campPost("rumor", 40, { topic: "Vex", skill: "Persuasion", total: 9 })),
    post(6, "A stranger", campPost("rest", 40)), post(7, "Mira", "waves at the fire")
  ];
  const now = campNow(scenes, actions, names);
  assert.equal(now.open, true);
  assert.equal(now.place, "The Old Mill");
  assert.deepEqual(now.heroes.map(hero => [hero.name, hero.evenings.map(evening => evening.act), hero.left]), [["The White Wizard", ["rumor"], 1], ["Mira", ["rest", "train"], 0], ["Roan", [], 2]]);
  assert.deepEqual(actions.map(action => campExtra(actions, action)), [false, false, false, true, false, false, false]);
  const broke = [...scenes, { id: 41, text: campBreakScene(now), created: 2000 }];
  assert.equal(broke[1].text, "🌅 Camp breaks at The Old Mill. White Wizard chased a rumor about Vex. Mira slept deep and trained Stealth. Roan kept watch by the fire.");
  assert.equal(campNow(broke, actions, names).open, false);
  assert.equal(campNow([...broke, { id: 50, text: campScene("The Pass") }], actions, names).heroes.every(hero => hero.left === 2), true, "the next camp starts fresh");
  assert.equal(campNow([{ id: 1, text: "You walk on." }], actions, names), null);
});

test("training and the trader land on the sheet once, at the trader's own prices", () => {
  let party = [{ name: "Mira", role: "Rogue 3", moves: setGold("attack | Dagger", 60) }];
  const apply = (id, text) => { const result = applyInventory(party, "Mira", inventoryRequest(text), id); if (result.party) party = result.party; return result; };
  assert.equal(apply(1, campPost("train", 40, { skill: "Stealth" })).note, "Mira trained Stealth.");
  assert.deepEqual(trainedSkills(party[0].moves), ["Stealth"]);
  assert.ok(apply(2, campPost("train", 40, { skill: "Stealth" })).refused, "one die a skill at a time");
  assert.equal(apply(3, "🏕️ At camp: buys Potion of Healing, Rope for 1 gp · camp 40").note, "Mira bought Potion of Healing and Rope for 51 gp.", "a made-up price changes nothing");
  assert.equal(readInventory(party[0].moves).gold, 9);
  assert.match(readInventory(party[0].moves).items.find(item => item.name === "Potion of Healing").detail, /2d4\+2/);
  assert.ok(apply(3, campPost("shop", 40, { items: ["Rope"] })).skipped, "the same post never pays twice");
  assert.ok(apply(4, campPost("shop", 40, { items: ["Antitoxin"] })).refused, "not enough gold");
  assert.ok(apply(5, "🏕️ At camp: buys Vorpal Sword for 1 gp · camp 40").refused, "only what's on the cart");
  assert.equal(readInventory(party[0].moves).gold, 9);
  assert.equal(apply(6, "🎒 uses Training die: Stealth").note, "Mira used Training die: Stealth.");
  assert.deepEqual(trainedSkills(party[0].moves), []);
  assert.equal(inventoryRequest(campPost("rest", 40, { temp: 3 })), null, "sleep changes no sheet");
  assert.equal(inventoryRequest(campPost("rumor", 40, { topic: "Vex", skill: "Perception", total: 12 })), null);
  assert.deepEqual(applyInventory(party, "Mira", { kind: "camp", act: "shop", items: [] }, 9).party[0].moves, setGold(party[0].moves, 9, 9), "a third evening is recorded and changes nothing");
});

test("the trader's cart and the gold left to spend", () => {
  for (let camp = 0; camp < 40; camp++) {
    const goods = campGoods(camp);
    assert.equal(goods.length, 6);
    assert.equal(new Set(goods.map(good => good.name)).size, 6, "camp " + camp);
    assert.equal(goods[0].name, "Potion of Healing");
  }
  assert.equal(campPrice(["Rope", "Lantern"]), 6);
  assert.ok(CAMP_GOODS.every(good => good.detail && !/[,·()]/.test(good.name) && addItem("", good.name, good.detail).length < 260));
  const bought = [{ id: 9, act: "shop", items: ["Potion of Healing"] }];
  assert.equal(campGold(setGold("", 60), bought), 10, "not off the sheet yet");
  assert.equal(campGold(setGold("", 10, 9), bought), 10, "off the sheet now");
  assert.ok(campPost("shop", 40, { items: CAMP_GOODS.map(good => good.name) }).split(", ").length <= CAMP_BUY_MAX);
});

test("rumors come from the journal, and there is always something to ask about", () => {
  assert.deepEqual(campRumors(null), ["the road ahead"]);
  const topics = campRumors({ quests: [{ id: "a", title: "The Drowned Bell", done: false }, { id: "b", title: "Old news", done: true }], npcs: [], nemesis: { name: "Vex", title: "", line: "" }, places: [{ id: "p", name: "Greyhaven", kind: "town", shown: true }, { id: "h", name: "Secret Vault", kind: "dungeon", shown: false }] });
  assert.ok(topics.includes("The Drowned Bell") && topics.includes("Greyhaven"));
  assert.ok(!topics.includes("Old news") && !topics.includes("Secret Vault"), "nothing finished or hidden");
});

test("the AI DM takes no turn for an evening, stays by the fire, then opens on the camp", () => {
  const evening = post(9, "Mira", campPost("rumor", 40, { topic: "Vex", skill: "Persuasion", total: 17 }));
  assert.equal(dmMadePost(evening), true);
  assert.equal(declaredPost(evening), false);
  assert.equal(dmMadePost(post(10, "Mira", "🏕️ takes a short rest")), false, "an ordinary rest is as before");
  const party = names.map(name => ({ name, role: "", moves: "" }));
  const room = { party, scenes, actions: [evening], hp: {}, here: [] };
  assert.equal(storyReady({ room, mark: { after: 0 }, now: 9e12 }).go, false);
  assert.match(tableText({ room }), /CAMP: the party is camped at The Old Mill .*no fight/);
  const now = campNow(scenes, [evening], names);
  const broken = { ...room, scenes: [...scenes, { id: 41, text: campBreakScene(now), created: 5000 }] };
  assert.match(tableText({ room: broken }), /CAMP JUST BROKE.*Mira: chased a rumor about Vex/s);
  assert.match(tableText({ room: broken }), /CAMP RUMOR for Mira about Vex, SOLID/);
  assert.match(campLines([...broken.scenes, { id: 42, text: "🎬 Chapter: Dawn" }], [evening], names), /CAMP JUST BROKE/, "a title card isn't the story yet");
  assert.equal(campLines([...broken.scenes, { id: 42, text: "Frost on the tents." }], [evening], names), "", "told once");
  assert.doesNotMatch(tableText({ room: { ...room, scenes: [{ id: 1, text: "You walk on.", created: 1 }], actions: [] } }), /CAMP/);
});

test("evenings read well on the TV, in pop-ups and in the credits, and score nothing", () => {
  const text = campPost("train", 40, { skill: "Stealth" });
  assert.deepEqual(boardMoment("Mira", text), { kind: "status", who: "Mira", text: "trains Stealth" });
  assert.equal(actionPop("Mira", text).text, "🏕️ Mira trains Stealth");
  assert.deepEqual(sessionStats([{ name: "Mira", text: campPost("rumor", 40, { topic: "Vex", skill: "Persuasion", total: 20 }) }], ["Mira"]).rows[0].rolls, 0);
  assert.doesNotMatch(JSON.stringify(creditsRoll({ party: [{ name: "Mira", role: "Rogue" }], actions: [{ name: "Mira", text }], scenes })), /camp 40/);
});

test("the screens: the DM's tool, the phone card, the TV's fire and the dice tray", async () => {
  const [app, html, css] = await Promise.all([read("src/app.js"), read("src/index.html"), read("src/style.css")]);
  for (const id of ["camp", "camp-form", "camp-place", "camp-keep", "camp-live", "camp-break", "camp-play", "board-camp", "board-camp-heroes", "dice-training"]) assert.equal(html.split('id="' + id + '"').length, 2, id);
  assert.ok(app.includes("const dmMadePost = action => /^(🎲 DM asks|🎒 found |🎬 |⭐ |📜 |🌀 Twist: |🍺 |🏕️ At camp: |🔮 calls )/u.test(String(action.text));"));
  assert.match(app, /const open = Boolean\(now\?\.open\) && !state\.combat;\n  \$\("board-camp"\)\.hidden = !open;/, "a fight takes the TV back");
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.camp-flame,\.camp-glow,\.camp-sparks circle\{animation:none\}/);
  const flow = app.slice(app.indexOf('$("camp-break").onclick'), app.indexOf("// What this player is picking"));
  assert.ok(flow.indexOf("campBreakScene(now)") < flow.indexOf('aiDmTurn("", '), "the AI DM opens after the scene is up");
});

test("two devices: one training die gives one d4, and a third evening gives no rest", async () => {
  const use = trainingUse("Stealth", "ab12");
  assert.deepEqual(inventoryRequest(use), { kind: "use", item: "Training die: Stealth" });
  assert.equal(campShown(use), "🎒 uses Training die: Stealth");
  assert.equal(actionPop("Mira", use).text, "🎒 Mira uses Training die: Stealth");
  assert.deepEqual(inventoryRequest("🎒 uses Rope"), { kind: "use", item: "Rope" });
  const actions = [post(4, "Mira", trainingUse("Stealth", "old1")), post(9, "Mira", trainingUse("Stealth", "bb22")), post(8, "Mira", use), post(7, "Roan", trainingUse("Stealth", "cc33"))];
  assert.equal(trainingSpender(actions, "Mira", "Stealth", 5).tag, "ab12", "the first after the die was on the sheet");
  assert.equal(trainingSpender(actions, "Mira", "Arcana", 5), null);
  const app = await read("src/app.js");
  const spend = app.slice(app.indexOf("async function campSpend("), app.indexOf("function drawCamp() {"));
  assert.ok(spend.indexOf("afterPost(") < spend.indexOf("after?.(index)"), "the rest waits for the table to count the evening");
  assert.match(spend, /if \(counted === "yes"\) \{ after\?\.\(index\);/);
  const die = app.slice(app.indexOf('$("dice-training").onclick'), app.indexOf("// ── The DM's line for a natural 20"));
  assert.ok(die.indexOf("spender?.tag !== tag") < die.indexOf('roll("1d4")'));
});
