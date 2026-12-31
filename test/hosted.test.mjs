// Guards for the hosted (GitHub Pages + Supabase) build. The Supabase side is
// exercised against the live project when migrations are applied; these keep
// the repo's copies consistent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("the edge function ships the same Claude prompt as the local server", async () => {
  assert.equal(await read("supabase/functions/dnd-advise/advice.js"), await read("src/advice.js"),
    "copy src/advice.js to supabase/functions/dnd-advise/advice.js and redeploy dnd-advise");
});

test("the natural voice ships the same NPC cast as the app", async () => {
  assert.equal(await read("supabase/functions/dnd-voice/cast.js"), await read("src/cast.js"),
    "copy src/cast.js to supabase/functions/dnd-voice/cast.js and redeploy dnd-voice");
  const edge = await read("supabase/functions/dnd-voice/index.ts");
  assert.match(edge, /import \{ castInstructions \} from "\.\/cast\.js";/);
  // Still one clip of the stored update: the cast only adds to the instructions.
  assert.match(edge, /input: text, instructions: \[INSTRUCTIONS, castInstructions\(text\)\]/);
});

test("the site build contains every browser module the page imports", async () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { cwd: new URL("..", import.meta.url) });
  const files = new Set(await readdir(new URL("../site", import.meta.url)));
  const sources = ["index.html", "app.js", "backend.js", "scene-options.js"];
  for (const name of sources) {
    const text = await read("src/" + name);
    for (const [, ref] of text.matchAll(/(?:from |src=|href=)"\.?\/?([\w-]+\.(?:js|css))"/g)) {
      assert.ok(files.has(ref), name + " references " + ref + ", missing from site/");
    }
  }
});

test("browser paths are relative so the app works under /DnD/ on GitHub Pages", async () => {
  for (const name of ["index.html", "app.js", "backend.js"]) {
    const text = await read("src/" + name);
    assert.doesNotMatch(text, /(?:src|href)="\/(?!\/)/, name);
    assert.doesNotMatch(text, /from "\/(?!\/)/, name);
    assert.doesNotMatch(text, /location\.href = "\//, name);
  }
});

test("hosted config points at Supabase; the local build turns it off", async () => {
  assert.match(await read("src/config.js"), /supabase\.co/);
  const { default: worker } = await import("../dist/server/index.js");
  const response = await worker.fetch(new Request("http://localhost/config.js"), {});
  assert.match(await response.text(), /SUPABASE = null/);
});

test("no D&D database function is executable without signing in", async () => {
  const sql = await read("supabase/migrations/0001_dnd_tables.sql");
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\banon\b/i);
  assert.match(sql, /revoke all on public\.dnd_rooms, public\.dnd_scenes, public\.dnd_ai_usage, public\.dnd_advice from anon, authenticated/);
});

test("the site build versions every asset and module import so phones never run stale code", async () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { cwd: new URL("..", import.meta.url) });
  const site = name => readFile(new URL("../site/" + name, import.meta.url), "utf8");
  const version = (await site("version.txt")).trim();
  assert.ok(version.length >= 7);
  const html = await site("index.html");
  assert.match(html, new RegExp('src="app\\.js\\?v=' + version + '"'));
  assert.match(html, new RegExp('href="style\\.css\\?v=' + version + '"'));
  for (const name of ["app.js", "backend.js"]) {
    for (const [, specifier] of (await site(name)).matchAll(/from "([^"]+)"/g)) {
      assert.ok(specifier.endsWith("?v=" + version), name + " imports " + specifier + " without the version");
    }
  }
});

test("every full sheet has a quick-rolls strip", async () => {
  const { sheets } = await import("../src/campaign.js");
  for (const [name, sheet] of Object.entries(sheets)) assert.ok(sheet.rolls?.length >= 5, name);
});

test("the site ships its fonts with their license", async () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { cwd: new URL("..", import.meta.url) });
  const fonts = new Set(await readdir(new URL("../site/fonts", import.meta.url)));
  const css = await read("src/style.css");
  for (const [, file] of css.matchAll(/url\('fonts\/([\w-]+\.woff2)'\)/g)) assert.ok(fonts.has(file), file);
  assert.ok(fonts.has("OFL.txt"));
});

test("every tab panel and tab button pair up", async () => {
  const html = await read("src/index.html");
  const panels = [...html.matchAll(/data-panel="(\w+)"/g)].map(match => match[1]);
  const tabs = [...html.matchAll(/data-tab="(\w+)"/g)].map(match => match[1]);
  assert.deepEqual(panels.sort(), tabs.sort());
});

test("the site can be added to the home screen: manifest, icons, service worker", async () => {
  execFileSync(process.execPath, ["scripts/build-site.mjs"], { cwd: new URL("..", import.meta.url) });
  const site = name => readFile(new URL("../site/" + name, import.meta.url), "utf8");
  const manifest = JSON.parse(await site("manifest.json"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  const icons = new Set(await readdir(new URL("../site/icons", import.meta.url)));
  for (const icon of manifest.icons) assert.ok(icons.has(icon.src.replace("icons/", "")), icon.src);
  assert.ok(manifest.icons.some(icon => icon.sizes === "512x512" && icon.purpose === "maskable"));
  const html = await site("index.html");
  assert.match(html, /rel="manifest" href="manifest.json"/);
  for (const [, file] of html.matchAll(/href="icons\/([\w-]+\.png)"/g)) assert.ok(icons.has(file), file);
  const sw = await site("sw.js");
  const version = (await site("version.txt")).trim();
  assert.ok(sw.includes('const VERSION = "' + version + '"'), "sw.js is stamped with the release");
  assert.match(sw, /\/api\//, "the live table is never cached");
  // Every file the page loads is precached at the exact URL it asks for.
  const shell = JSON.parse(sw.match(/^const SHELL = (\[.*\]);$/m)[1]);
  const wanted = [...html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css)\?v=[\w]+)"/g)].map(match => match[1]);
  for (const name of ["app.js", "backend.js", "config.js"]) {
    for (const [, ref] of (await site(name)).matchAll(/from\s*"\.\/([\w-]+\.js\?v=\w+)"/g)) wanted.push(ref);
  }
  assert.ok(wanted.length > 5);
  for (const url of wanted) assert.ok(shell.includes(url), url + " is precached");
  for (const url of shell.filter(url => url !== "./")) assert.ok((await readdir(new URL("../site/" + url.split("?")[0].replace(/[^/]+$/, ""), import.meta.url))).includes(url.split("?")[0].split("/").pop()), url + " exists");
});

test("the app starts last, after every constant a cached table draws with", async () => {
  const app = await read("src/app.js");
  const start = app.indexOf("if (room && (!backend.hosted || backend.user())) enterRoom();");
  assert.ok(start > 0);
  // A top-level const or let after the start is in its temporal dead zone when
  // a cached snapshot is drawn at startup (round 6: the DM lost the DM tab).
  assert.doesNotMatch(app.slice(start), /^(const|let) /m);
});

test("the whole-session read needs a signed-in account and an open table", async () => {
  const sql = await read("supabase/migrations/0020_dnd_session_log.sql");
  assert.match(sql, /security definer/);
  assert.match(sql, /public\.dnd_account\(\)/);
  assert.match(sql, /public\.dnd_live_room\(p_code\)/);
  assert.match(sql, /revoke all on function public\.dnd_session_log\(text\) from public, anon;/);
  assert.match(sql, /grant execute on function public\.dnd_session_log\(text\) to authenticated;/);
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\banon\b/i);
});

test("Claude costs: the token log and recaps are service-only, and every path uses the same per-table limit", async () => {
  const sql = await read("supabase/migrations/0021_dnd_ai_costs.sql");
  assert.match(sql, /revoke all on public\.dnd_ai_tokens from anon, authenticated;/);
  assert.match(sql, /revoke all on public\.dnd_recaps from anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.dnd_recap_save\(text, text, bigint, text\) to service_role;/);
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\banon\b/i);
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  const tableLimit = Number(edge.match(/const TABLE_LIMIT = (\d+);/)[1]);
  const playerLimit = Number(edge.match(/const PLAYER_DAY_LIMIT = (\d+);/)[1]);
  assert.match(sql, new RegExp("dnd_ai_usage where code = p_code\\) >= " + tableLimit));
  assert.match(sql, new RegExp("created_at > now\\(\\) - interval '1 day'\\) >= " + playerLimit));
  const worker = await read("src/worker.js");
  assert.match(worker, new RegExp("const AI_ROOM_LIMIT = " + tableLimit + ";"));
});

test("the AI DM's hosted turn is host-only, with its own allowance kept out of the players' counts", async () => {
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  const dm = edge.slice(edge.indexOf("async function answerDm"));
  assert.ok(dm.indexOf("Only the DM can ask this.") < dm.indexOf("dnd_ai_usage"));
  assert.match(edge, /const AI_DM = -2;/);
  assert.match(dm, /const slot = mode === "run" \? AI_DM : -1;/);
  assert.match(dm, /mode === "run" \? countUsage\("code=eq\." \+ code \+ "&character_index=eq\." \+ AI_DM\)/);
  assert.match(dm, /if \(dmCount >= AI_DM_TABLE_LIMIT\)/);
  // Players' table and daily counts leave AI DM turns out, in the edge function and in SQL.
  assert.equal((edge.match(/notAiDm\) >= (PLAYER_DAY_LIMIT|TABLE_LIMIT)/g) ?? []).length, 4);
  const sql = await read("supabase/migrations/0022_dnd_ai_dm_allowance.sql");
  assert.match(sql, /where user_id = uid and character_index <> -2 and created_at > now\(\) - interval '1 day'\) >= 60/);
  assert.match(sql, /where code = p_code and character_index <> -2\) >= 150/);
  assert.match(sql, /grant execute on function public\.dnd_advise_begin_v2\(text, int\) to authenticated;/);
});

test("the AI DM card finds a practice table from the stored flag, not just this phone or the opening update", async () => {
  const app = await read("src/app.js");
  assert.match(app, /return state\?\.practice === true \|\| storage\.get\("practice:" \+ room\) === "1"/);
  const check = app.slice(app.indexOf("function checkPractice()"));
  assert.match(check.slice(0, 600), /backend\.myRooms\(\)\.then\(rooms => \{\n    if \(!rooms\.find\(entry => entry\.code === room\)\?\.practice\) return;/);
  const sql = await read("supabase/migrations/0017_dnd_longer_idle.sql");
  assert.match(sql, /'practice', practice/);
});

test("the AI DM's autopilot never applies a missed attack, keeps posts sent while it thinks, and waits for open rulings", async () => {
  const app = await read("src/app.js");
  const step = app.slice(app.indexOf("function aiDmFightStep(now)"));
  // Open rulings are a saved list (they survive a reload), settled before anything else moves.
  assert.ok(step.includes("const all = openRulings();") && step.indexOf("openRulings()") < step.indexOf("#hit-list li.hit-ask"));
  // The enemy turn it already ran is kept on the phone, so a reload never runs the same enemy twice.
  assert.match(step, /if \(storage\.get\(AI_DM_ENEMY\(\)\) === key\) \{\s*stepTurn\(1\)/);
  assert.ok(step.indexOf("storage.set(AI_DM_ENEMY(), key)") < step.indexOf("run.click()"), "marked before its attacks go out");
  // Every ruling the enemy card offers is registered, and settled however it's answered.
  for (const piece of ["addRuling(ruling, option => [full, half, react][option]?.click())", "addRuling(ruling, option => [full, saved][option]?.click())"]) assert.ok(app.includes(piece), piece);
  // A rider that names a condition gets Failed / Saved, and Failed puts it on the character.
  const RIDER_CONDITIONS = JSON.parse(app.match(/const RIDER_CONDITIONS = (\[[^\]]+\]);/)[1]);
  const riderCondition = new Function("RIDER_CONDITIONS", "return " + app.match(/const riderCondition = (effect => [^;]+);/)[1])(RIDER_CONDITIONS);
  assert.deepEqual(["knocked prone", "Poisoned until the end of its next turn", "pulled 10 ft toward it", "grappled (escape DC 14)", ""].map(riderCondition), ["Prone", "Poisoned", null, "Grappled", null]);
  // (A save the server's autopilot carried can also deal damage: both go in.)
  assert.match(app, /if \(chosen\?\.condition\) applyCondition\(ruling\.index, chosen\.condition, ruling\.source\);\n\s*\/\/ Shield[^\n]*\n\s*if \(chosen\?\.reaction === "Shield"\)/);
  // Clearing exhaustion ("is no longer exhausted") is read in any case; an HP undo is withdrawn once the record changes elsewhere.
  assert.match(app, /toLowerCase\(\)\.replace\(\/\^exhausted\$\/, "exhaustion"\)/);
  assert.match(app, /if \(!sameHp\(hpRecord\(index\), after\)\) \{/);
  assert.ok(app.includes("checkHpUndo();"));
  assert.equal((app.match(/settleRuling\(ruling\.id\)/g) ?? []).length, 6, "hit, Shield turning it into a miss, rider, a saved rider with no damage, a rider's condition, and Dismiss");
  // Following the turn never moves a half-typed story action to another character.
  const follow = app.slice(app.indexOf("if (turnPc && before?.turn !== now.turn && followsTurn()"));
  assert.ok(follow.indexOf('if ($("action-text").value.trim())') < follow.indexOf('$("character").value = turnPc[1]'));
  // While Claude is answering, no way to ask (the button, the question, What do I know?) starts another call.
  assert.match(app, /const buttons = \[\$\("ask-claude"\), \$\("question-form"\)\.querySelector\("button"\), \$\("ask-know"\)\];/);
  assert.match(app, /if \(question && !claudeAsking\) askClaude\(question\);/);
  // The AI DM's own lines under a character (roll requests, loot finds) never count as players acting.
  const story = app.slice(app.indexOf("function aiDmStoryStep(now)"));
  assert.match(story.slice(0, 400), /Number\(action\.id\) > mark\.after && !dmMadePost\(action\)/);
  const dmMadePost = new Function("return " + app.match(/const dmMadePost = (action => [^;]+);/)[1])();
  assert.deepEqual(["🎒 found Potion of Healing: drink", "🎲 DM asks: Perception, DC 12", "I open the chest", "🎲 Perception: 14"].map(text => dmMadePost({ text })), [true, true, false, false]);
  assert.match(app, /\$\("ask-know"\)\.onclick = \(\) => \{\n  if \(claudeAsking\) return;/);
  // A hit's weapon damage and its rider share one hit id, and whether that hit already dealt damage is saved,
  // so settling them in either order, before or after a reload, counts one death-save failure at most.
  assert.match(app, /const landed = \{ done: false, id: rulingId\(\) \};/);
  assert.match(app, /hit: landed\.id, index, who, source: enemy\.name/);
  assert.match(app, /hit: landed\.id, index, who, source, text/);
  assert.equal((app.match(/landed\.done \|\| hitLanded\(landed\.id\)/g) ?? []).length, 2);
  assert.match(app, /const sameHit = hitLanded\(ruling\.hit\);\n  landHit\(ruling\.hit\);/);
  // Damage flagged "a miss?" is dismissed before any damage button is picked.
  const miss = step.indexOf("/— a miss\\?/.test(what)");
  assert.ok(miss > 0 && miss < step.indexOf('button.danger-soft:not(:disabled)'));
  // The turn's boundary is taken before the request, not after the sync.
  const turn = app.slice(app.indexOf("async function aiDmTurn("));
  assert.ok(turn.indexOf("const seen = maxActionId();") < turn.indexOf('backend.dmAsk(room, "run"'));
  assert.match(turn, /aiDmMark\(asked, seen\);/);
});

test("when Claude is the DM, the host's phone gets the player tools: roll requests, sharing rolls, the attack card", async () => {
  const app = await read("src/app.js");
  assert.match(app, /function playsHere\(\) \{ return !isHost \|\| aiDmEnabled\(\); \}/);
  assert.match(app, /const pending = !playsHere\(\) \|\| ended \|\| !state \? \[\] : pendingRollAsks\(me\);/);
  assert.match(app, /Array\.isArray\(state\?\.actions\) && playsHere\(\) && !ended && !onResult;/);
  assert.match(app, /form\.hidden = !combat \|\| !playsHere\(\) \|\| ended/);
  // Damage to another of the host's characters still queues its concentration save; Rage, Action Surge, slots and rests are there too.
  assert.match(app, /if \(previous && !previousCached && playsHere\(\)\) checkRemoteDamage\(previous, fresh\);/);
  assert.match(app, /const hasResources = playsHere\(\);/);
  assert.match(app, /box\.hidden = !items\.length \|\| !playsHere\(\);/);
  // DM-only tools stay host-only.
  assert.match(app, /tool\.hidden = !isHost \|\| ended \|\| !backend\.postAction/);
  assert.match(app, /if \(!isHost \|\| !combat \|\| !encounterLoaded\) \{ box\.hidden = true; return; \}/);
});

test("when Claude is the DM, every open roll request waits on the AI DM card and opens the dice tray on the check", async () => {
  const app = await read("src/app.js");
  const rolls = app.slice(app.indexOf("function drawAiDmRolls()"), app.indexOf("function drawRollAsks()"));
  assert.match(rolls, /isHost && aiDmEnabled\(\)/);
  assert.match(rolls, /pendingRollAsks\(index\)/);
  assert.match(rolls, /action\.id \+ ":" \+ action\.text/);
  assert.match(rolls, /showTab\("scene"\)/);
  assert.match(rolls, /\.roll-ask\[data-ask="' \+ action\.id \+ '"\] \.roll-ask-buttons button'\)\?\.click\(\)/);
  assert.match(app, /function drawRollAsks\(\) \{\n  drawAiDmRolls\(\);/);
});

test("the AI DM's autopilot waits for every roll still owed, not only the last turn's, and tidies Claude's text", async () => {
  const app = await read("src/app.js");
  const step = app.slice(app.indexOf("function aiDmStoryStep(now)"));
  assert.match(step.slice(0, 1200), /pendingRollAsks\(index\)\.filter\(\(\{ ask \}\) => ask\.kind !== "attack"\)/);
  assert.match(app, /turn\.hostNote = tidyModelText\(turn\.hostNote\);/);
  const css = await read("src/style.css");
  assert.match(css, /\.dm-ask-out,\.ai-dm-log,\.ai-dm-rolls,#scene,\.story-text\{overflow-wrap:anywhere\}/);
});

test("the AI DM narrates each new round of a fight, and a requested roll closes the dice tray once shared", async () => {
  const app = await read("src/app.js");
  const step = app.slice(app.indexOf("function aiDmFightStep(now)"));
  assert.match(step, /combat\.round > \(mark\.round \?\? 0\) && \(state\.actions \?\? \[\]\)\.some\(action => Number\(action\.id\) > mark\.after\)/);
  assert.match(step, /Narrate the round that just ended\./);
  assert.match(app, /if \(ask \|\| quick\) setTimeout\(\(\) => \{ if \(rollId === dice\.rollId\) closeDice\(\); \}, 1500\);/);
  const advice = await read("src/advice.js");
  assert.match(advice, /Narrate the fight since your last update like a DM at the table/);
  assert.match(advice, /mid-round after a few attacks or a big moment/);
  assert.match(step, /fightNarrationDue\(\{ beats: fightBeats\(since\), every: aiDmNarrateEvery\(\)/);
  // A DM move goes first, and the host's steer is trimmed so the 600-character limit never cuts the move.
  const withMove = new Function("return " + app.match(/const withMove = (\(steer, move\) => \{[\s\S]+?\n\});/)[1])();
  const move = "Bring in a memorable NPC who fits this scene.";
  const combined = withMove("x".repeat(600), move);
  assert.ok(combined.length <= 600 && combined.startsWith(move));
  assert.equal(withMove("  ", move), move);
});

test("the DM's table tools sit in three groups, each with its own jump chip, under the mic's everyday tools", async () => {
  const html = await read("src/index.html");
  const host = html.slice(html.indexOf('<section id="host"'), html.indexOf('<section id="party-hp"'));
  const groups = { "dm-show": ["handout", "recap", "cinematics", "boss", "chapter", "ballad"], "dm-scene": ["npc", "shop", "riddle", "tavern", "camp"], "dm-players": ["loot", "whisper", "vote"] };
  const nav = html.slice(html.indexOf('<nav id="dm-jump"'), html.indexOf("</nav>", html.indexOf('<nav id="dm-jump"')));
  let last = host.indexOf('id="manual-controls"');
  assert.ok(host.indexOf('id="roll-ask-tool"') < last && last > 0);
  for (const [group, tools] of Object.entries(groups)) {
    const start = host.indexOf('<div id="' + group + '"');
    assert.ok(start > last, group + " comes after the one before it");
    const end = host.indexOf('<div id="dm-', start + 1) > 0 ? host.indexOf('<div id="dm-', start + 1) : host.length;
    for (const tool of tools) {
      const at = host.indexOf('<details id="' + tool + '"');
      assert.ok(at > start && at < end, tool + " is in " + group);
    }
    assert.match(nav, new RegExp('data-jump="' + group + '"'));
    last = start;
  }
});

test("the DM's jump row opens the TV board and lights the chip for the card being read", async () => {
  const html = await read("src/index.html");
  const nav = html.slice(html.indexOf('<nav id="dm-jump"'), html.indexOf("</nav>", html.indexOf('<nav id="dm-jump"')));
  assert.match(nav, /<a id="dm-jump-tv" class="chip" target="_blank" rel="noopener">📺 TV<\/a>/);
  const app = await read("src/app.js");
  assert.match(app, /\$\("dm-jump-tv"\)\.href = \$\("board-link"\)\.href;/);
  assert.match(app, /function drawDmJump\(\) \{[\s\S]+?markDmHere\(\);\n\}/);
  assert.match(app, /chip\.classList\.toggle\("is-here", chip === here\);/);
  assert.match(app, /if \(currentTab !== "dm" \|\| dmHereFrame\) return;/);
  // Swiping the row: it slides itself only when the lit chip changes, and
  // never within a moment of the DM's own touch, so a swipe isn't undone.
  assert.match(app, /const changed = here !== dmHereChip;/);
  assert.match(app, /if \(here && changed && Date\.now\(\) - dmRowTouched > DM_ROW_HANDS_OFF\) \{/);
  assert.match(app, /for \(const type of \["touchstart", "touchmove", "touchend", "pointerdown", "wheel"\]\) \{\n  \$\("dm-jump"\)\.addEventListener\(type, \(\) => \{ dmRowTouched = Date\.now\(\); \}, \{ passive: true \}\);/);
  // Declared up top with currentTab, so an early showTab("dm") can't hit them before they exist.
  assert.ok(app.indexOf("dmHereChip = null") < app.indexOf("function showTab("));
  assert.match(await read("src/style.css"), /\.dm-jump \.chip\.is-here\{/);
});

test("the DM tab has a shortcut row: a chip per card that's showing, which scrolls to it and opens it", async () => {
  const html = await read("src/index.html");
  const nav = html.slice(html.indexOf('<nav id="dm-jump"'), html.indexOf("</nav>", html.indexOf('<nav id="dm-jump"')));
  for (const id of ["ai-dm", "host", "roll-ask-tool", "party-hp", "encounter", "dm-assistant", "party-editor", "history-editor"]) {
    assert.match(nav, new RegExp('data-jump="' + id + '"'));
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  const app = await read("src/app.js");
  assert.match(app, /chip\.hidden = !target \|\| target\.hidden;/);
  assert.match(app, /if \(target\.tagName === "DETAILS"\) target\.open = true;/);
});

test("on an AI DM table the DM tab opens on the AI DM, not under the mic card's tools", async () => {
  const html = await read("src/index.html");
  const at = id => html.indexOf('<section id="' + id + '"');
  assert.ok(at("ai-dm") > html.indexOf('<nav id="dm-jump"'));
  assert.ok(at("ai-dm") < at("dm-assistant") && at("dm-assistant") < at("host"));
  const nav = html.slice(html.indexOf('<nav id="dm-jump"'), html.indexOf("</nav>", html.indexOf('<nav id="dm-jump"')));
  const order = [...nav.matchAll(/data-jump="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(order.slice(0, 3), ["ai-dm", "dm-assistant", "host"]);
});

test("the Sheet tab is in play order: HP, then what's left to spend, quick rolls and the sheet; Theme last", async () => {
  const html = await read("src/index.html");
  const panel = html.slice(html.indexOf('data-panel="sheet"'), html.indexOf("<!-- DM -->"));
  const at = marker => { const i = panel.indexOf(marker); assert.ok(i > 0, marker); return i; };
  const order = ['id="hp-sheet"', 'id="res-sheet"', 'id="quick-rolls"', 'id="character-library"', 'id="inventory"', 'id="sidequest"', 'id="rules-basics"', 'id="coach-controls"', 'id="theme-title"'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test("natural voice: only a live table's own DM updates, never private ones, capped, key only on the server", async () => {
  const edge = await read("supabase/functions/dnd-voice/index.ts");
  assert.match(edge, /Deno\.env\.get\("DND_OPENAI_API_KEY"\)/);
  // The caller's token reads the room first; the text spoken is the stored update, found by id.
  assert.ok(edge.indexOf("rpc/dnd_room_v2") < edge.indexOf("SPEECH_URL, {"));
  assert.match(edge, /\(room\.scenes \?\? \[\]\)\.find\(/);
  assert.doesNotMatch(edge, /input\.text/);
  assert.ok(edge.indexOf("aren't read aloud") < edge.indexOf("dnd_voice_usage\", {"));
  for (const limit of ["day >= DAY_LIMIT", "table >= TABLE_LIMIT", "update >= SCENE_LIMIT"]) assert.ok(edge.includes(limit), limit);
  // Fail closed: an unreadable count or an unrecorded clip stops before any paid speech.
  assert.match(edge, /if \(!response\?\.ok\) return null;/);
  assert.ok(edge.indexOf("day === null || table === null || update === null") < edge.indexOf("SPEECH_URL, {"));
  assert.ok(edge.indexOf("if (!recorded?.ok)") < edge.indexOf("SPEECH_URL, {"));
  // Voiced once: a kept clip is served before any cap is counted or OpenAI is called,
  // and a request that can't claim the clip waits for the one making it.
  const flow = edge.slice(edge.indexOf("Deno.serve("));
  const order = ["let clip = await readClip(key);", "if (clip?.audio) return audio(clip.audio);", "claimClip(key,", "countVoiced(\"created_at=gte.\"", "SPEECH_URL, {", "method: \"PATCH\""];
  order.reduce((at, step) => { const next = flow.indexOf(step); assert.ok(next > at, step); return next; }, -1);
  // 503 only for "no key" (the app turns the voice off for it); waiting on another screen's clip is 409.
  assert.equal((edge.match(/, 503\)/g) ?? []).length, 1);
  assert.match(edge, /if \(!OPENAI_KEY\) return reply\(\{[^}]*\}, 503\);/);
  assert.match(edge, /pending: true \}, 409\)/);
  // Voice previews don't share one update's cap.
  assert.match(edge, /sample \? Promise\.resolve\(0\) : countVoiced/);
  const clips = await read("supabase/migrations/0024_dnd_voice_clips.sql");
  assert.match(clips, /revoke all on public\.dnd_voice_clips from anon, authenticated;/);
  assert.doesNotMatch(clips, /grant[^;]*to[^;]*\b(anon|authenticated)\b/i);
  const sql = await read("supabase/migrations/0023_dnd_voice.sql");
  assert.match(sql, /revoke all on public\.dnd_voice_usage from anon, authenticated;/);
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\b(anon|authenticated)\b/i);
  // The page may play the clip (a blob: URL).
  assert.match(await read("src/index.html"), /media-src 'self' blob: data:;/);
  assert.doesNotMatch(await read("src/app.js") + await read("src/backend.js"), /DND_OPENAI_API_KEY|sk-[A-Za-z0-9]{10,}/);
});

test("a table's DM turn goes through once: a second screen asking at the same moment is refused before Claude, and costs nothing", async () => {
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  const dm = edge.slice(edge.indexOf("async function answerDm"));
  // Recorded first (returning its id), then compared with earlier records in the window.
  assert.ok(dm.indexOf('Prefer: "return=representation"') < dm.indexOf('"&id=lt." + mine'));
  assert.ok(dm.indexOf('"&id=lt." + mine') < dm.indexOf("fetch(CLAUDE_URL"));
  // The refused request takes its record back and says so with 409, which the app skips quietly.
  const refusal = dm.slice(dm.indexOf('"&id=lt." + mine'), dm.indexOf("fetch(CLAUDE_URL"));
  assert.match(refusal, /dnd_ai_usage\?id=eq\." \+ mine, \{ method: "DELETE"/);
  assert.match(refusal, /409/);
  // The refused screen waits for the winner's update and then counts those posts as handled, so it never buys the turn again;
  // if no update comes (the "winner" was this phone's own request that died, resent by the browser), it takes the turn after all.
  const app = await read("src/app.js");
  assert.match(app, /if \(error\.status === 409\) \{\s*aiDmAwait = \{ scene: lastScene, seen, until: Date\.now\(\) \+ AI_DM_AWAIT \};/);
  assert.doesNotMatch(app.slice(app.indexOf("if (error.status === 409) {"), app.indexOf("if (error.status === 409) {") + 200), /aiDmMark/);
  assert.match(app, /if \(newest > aiDmAwait\.scene\) aiDmMark\(\[\], aiDmAwait\.seen\);[^\n]*\n\s+else if \(now < aiDmAwait\.until\) return;/);
  // Longer than the server's lock window, so the retry isn't refused again, and longer than the other
  // request could still land (the edge function's Claude call and the sending phone's own timeout), so it isn't bought twice.
  const awaitMs = Number(app.match(/const AI_DM_AWAIT = (\d+);/)[1]);
  const lockMs = Number(edge.match(/const window = mode === "run" \? (\d+)/)[1]);
  const callMs = Math.max(...[...edge.matchAll(/AbortSignal\.timeout\((\d+)\)/g)].map((m) => Number(m[1])));
  const { TIMEOUTS } = await import("../src/backend.js");
  assert.ok(awaitMs > lockMs && awaitMs > callMs && awaitMs > TIMEOUTS.claude && awaitMs <= 150000);
});

test("the journal (migration 0025): read by anyone at a live table, saved only by its host, through definer functions only", async () => {
  const sql = await read("supabase/migrations/0025_dnd_journal.sql");
  assert.match(sql, /revoke all on public\.dnd_journal from anon, authenticated;/);
  assert.match(sql, /function public\.dnd_journal_get\(p_code text\)[\s\S]*?uid uuid := public\.dnd_account\(\); r public\.dnd_rooms := public\.dnd_live_room\(p_code\)/);
  assert.match(sql, /function public\.dnd_journal_save\(p_code text, p_data jsonb\)[\s\S]*?r public\.dnd_rooms := public\.dnd_host_room\(p_code\)/);
  assert.match(sql, /length\(p_data::text\) > 20000/);
  assert.match(sql, /scope = public\.dnd_hp_scope\(r\.code\)/);
  assert.match(sql, /grant execute on function public\.dnd_journal_get\(text\), public\.dnd_journal_save\(text, jsonb\) to authenticated;/);
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\banon\b/i);
});

test("the cost card (migration 0026): host only, this table's sums only, through a definer function", async () => {
  const sql = await read("supabase/migrations/0026_dnd_costs.sql");
  assert.match(sql, /function public\.dnd_costs\(p_code text\)[\s\S]*?r public\.dnd_rooms := public\.dnd_host_room\(p_code\)/);
  assert.equal((sql.match(/where code = r\.code/g) ?? []).length, 2, "both sums are for this table only");
  assert.match(sql, /grant execute on function public\.dnd_costs\(text\) to authenticated;/);
  assert.doesNotMatch(sql, /grant[^;]*to[^;]*\banon\b/i);
});

test("reaction asks: one per turn or multiattack tap, Shield covers the turn's later hits it would stop, Uncanny Dodge halves the rider too", async () => {
  const app = await read("src/app.js");
  // The swings of one Run turn share auto; a manual multiattack tap shares its own turn object.
  assert.match(app, /const rollOne = \(swing, auto = null, turn = auto \?\? \{\}\) =>/);
  assert.match(app, /const turn = \{\};\s*for \(let swing = 1; swing <= times; swing\+\+\) \{[\s\S]{0,200}rollOne\(swing, null, turn\)/);
  // A later hit joins the first ask only for Shield, and only if Shield would stop it; it never posts a second ask.
  assert.ok(app.includes('asked.name === "Shield" && hitReaction(state.party?.[index]?.moves, hit)?.name === "Shield"'));
  assert.ok(app.includes("if (!asked) tellTable(index, reactionAskText("));
  // An answer settles every hit of its ask, by id.
  assert.ok(app.includes("openRulings().filter(entry => entry.ask === answer.id)"));
  // Uncanny Dodge marks the hit, and its rider's damage is halved on the card and after a reload.
  assert.ok(app.includes('if (reaction.effect === "half") { markReacted(index); dodgeHit(landed.id); apply(reactionAmount, react); return; }'));
  assert.ok(app.includes("const dodged = hitDodged(landed.id);"));
  assert.ok(app.includes("const amount = !ruling.reaction && hitDodged(ruling.hit) ? Math.floor(chosen.amount / 2) : chosen.amount;"));
  // Shield answered after a reload still clears that hit's rider.
  assert.match(app, /if \(chosen\?\.reaction === "Shield"\) \{\s*recordShield\(ruling\.index\);\s*for \(const other of openRulings\(\)\.filter\(entry => entry\.hit === ruling\.hit\)\) settleRuling\(other\.id\);/);
});

test("level up sends the recorded numbers, never lowers max HP, and says when a built-in sheet keeps its attack numbers", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes('backend.dmAsk(room, "levelup", levelupPrompt(member.name, level, $("lvl-wishes").value), levelupStats(index))'));
  assert.ok(app.includes("hp: oldMax ? Math.max(oldMax, answer.hp) : answer.hp"));
  const stats = app.slice(app.indexOf("function levelupStats(index) {"), app.indexOf("function drawLevelup() {"));
  for (const piece of ['"Max HP: "', '"Ability scores: "', '"Combat: "']) assert.ok(stats.includes(piece), piece);
  assert.ok(app.includes("'s attack card and spell slots follow too: proficiency +"));
  const { levelupSystem } = await import("../src/advice.js");
  assert.match(levelupSystem, /TABLE STATE holds the character's numbers as the table has them recorded/);
});

test("lair and phase: once a round on the card and from the autopilot, the phase told to the table once with recharge back", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes("lair.disabled = enemy.hp <= 0 || lairRecord(enemy.id) === round;"));
  assert.ok(app.includes("if (lairRecord(enemy.id) === state.combat.round) return;"));
  const step = app.slice(app.indexOf("function aiDmFightStep(now)"));
  assert.ok(step.indexOf("const lairBoss = enemies.find(") > 0 && step.indexOf("const lairBoss") < step.indexOf("const boss = enemies.find("), "the lair goes first in the round");
  const save = app.slice(app.indexOf("function saveEncounter() {"));
  assert.ok(save.indexOf("enemies.some(phaseDue)") < save.indexOf("storage.set(encounterKey()"), "the phase is marked before the encounter is saved");
  assert.ok(app.includes("enemies = enemies.map(enemy => phaseDue(enemy) ? { ...enemy, phased: true, spent: [] } : enemy);"));
});

test("a lair or legendary action keeps its save buttons on the card, and a lair action doesn't swallow a player's ended turn", async () => {
  const app = await read("src/app.js");
  const lair = app.slice(app.indexOf("lair.onclick = () => {"), app.indexOf("attacks.append(lair);"));
  assert.ok(!lair.includes("drawEncounter()"), "the lair button is updated in place");
  const legend = app.slice(app.indexOf("legend.onclick = () => {"), app.indexOf("attacks.insertBefore(legend, run.nextSibling);"));
  assert.ok(!legend.includes("drawEncounter()"), "so is the legendary button");
  const step = app.slice(app.indexOf("const lairBoss = enemies.find("));
  assert.ok(step.indexOf("aiDmLastTurn = turnBefore;") < step.indexOf("return true;"), "the ended turn is kept for the next step");
});

test("every DM move has a chip, fits the 600-character limit, and downtime never chooses for a character", async () => {
  const app = await read("src/app.js");
  const html = await read("src/index.html");
  const moves = new Function("return " + app.match(/const AI_DM_MOVES = (\{[\s\S]+?\n\});/)[1])();
  for (const [key, text] of Object.entries(moves)) {
    assert.ok(html.includes('data-move="' + key + '"'), key + " has a chip");
    assert.ok(text.length < 560, key + " leaves room for the host's steer");
  }
  assert.match(moves.downtime, /instead of choosing for them/);
});

test("the battle map: shared through migration 0027, players move only their own token, enemy zones follow it", async () => {
  const sql = await read("supabase/migrations/0027_dnd_map.sql");
  for (const fn of ["dnd_map_get", "dnd_map_move", "dnd_map_reset"]) assert.match(sql, new RegExp("function public\\." + fn + "\\("));
  assert.match(sql, /public\.dnd_account\(\)/, "signed in");
  assert.match(sql, /if p_key like 'en:%' then perform public\.dnd_host_room\(p_code\); end if;/, "enemies: host only");
  assert.match(sql, /tokens \|\| jsonb_build_object\(p_key/, "one token per statement");
  assert.match(sql, /revoke all on public\.dnd_maps from anon, authenticated;/);
  assert.doesNotMatch(sql, /grant [^;]* to anon/);
  const app = await read("src/app.js");
  assert.ok(app.includes('const canMoveToken = piece => Boolean(piece) && !ended && (isHost || (piece.kind === "pc" && piece.index === myIndex()));'));
  assert.ok(app.includes("if (isHost) zonesFromMap(key.startsWith(\"en:\") && !disengage ? key.slice(3) : null);"), "the host's phone keeps each enemy's zone with the map");
  const backend = await read("src/backend.js");
  assert.match(backend, /async map\(code\) \{\s*try \{ return await rpc\("dnd_map_get"/, "null before the migration");
});

test("the battle map: the hosted move locks the map and refuses a taken square; stale tokens never block one", async () => {
  const sql = await read("supabase/migrations/0027_dnd_map.sql");
  assert.match(sql, /select tokens into current from public\.dnd_maps where code = r\.code for update;/);
  assert.match(sql, /raise exception 'Someone is already on that square\.'/);
  const app = await read("src/app.js");
  assert.ok(app.includes("const key = tokenAt(sightedTokens(visibleTokens(pieces), fog), ...spot);"), "taps see only who's in the fight");
  assert.ok(app.includes("backend.moveToken(room, key, null, null)"), "the host's phone clears stale tokens");
});

test("fog of war stays on when the party can't see, starts over each fight, and hides enemies from area results", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes("const inView = eyes.length ? visibleSquares(eyes, mapTerrain.walls) : new Set();"), "all down keeps the fog");
  assert.ok(!app.includes("if (!eyes.length) return null;"), "no early exit reveals the map");
  assert.ok(app.includes("saved && saved.fight === fight"), "exploration is kept per fight");
  assert.ok(app.includes("mapTokens = {};\n        forgetFog();"), "the host forgets at a new fight");
  assert.ok(app.includes("const fog = isHost ? null : fogView(pieces);\n  const shown = sightedTokens(visibleTokens(pieces), fog);\n  return pieces.filter"), "area results honour the fog");
});

test("massive damage counts a hit's weapon damage and rider together", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes("if (whole && sameHit && damageAtZero(whole.before, whole.total).dead && readDeath(index).failures < 3) atZero.dead = true;"));
  for (const call of ['adjustHp(index, -amount, status, { sameHit, crit: outcome === "crit", hit: landed.id });', "adjustHp(index, -amount, status, { sameHit, hit: landed.id });", 'hit: ruling.hit });']) assert.ok(app.includes(call), call);
});

test("the difficulty meter follows the party: redrawn with the fight (sit-outs, roster changes) and after saved enemies load", async () => {
  const app = await read("src/app.js");
  const combat = app.slice(app.indexOf("function drawCombat() {"), app.indexOf("function drawCombat() {") + 400);
  assert.ok(combat.includes("if (isHost && encounterLoaded) drawDifficulty();"));
  const encounter = app.slice(app.indexOf("function drawEncounter() {"), app.indexOf("function drawEncounter() {") + 120);
  assert.ok(!encounter.includes("drawDifficulty"), "not before the saved enemies are read");
});

test("the map's terrain: host only through migration 0028, read with the tokens, and kept when a fight clears them", async () => {
  const sql = await read("supabase/migrations/0028_dnd_map_terrain.sql");
  assert.match(sql, /function public\.dnd_map_terrain\(p_code text, p_terrain jsonb\)[\s\S]*?public\.dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /image !~ '\^https:\/\/\\S\{1,490\}\$'/, "only an https picture");
  assert.match(sql, /tokens \|\| jsonb_build_object\('_terrain', terrain\)/);
  assert.match(sql, /function public\.dnd_map_reset[\s\S]*?update public\.dnd_maps set tokens = '\{\}'::jsonb/, "a reset keeps the layout");
  assert.match(sql, /revoke all on function public\.dnd_map_terrain\(text, jsonb\) from public, anon;/);
});

test("fog of war: the host's switch is kept by migration 0031, and hides enemies only from the TV and players", async () => {
  const sql = await read("supabase/migrations/0031_dnd_map_fog.sql");
  assert.match(sql, /function public\.dnd_map_terrain\(p_code text, p_terrain jsonb\)[\s\S]*?public\.dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /image !~ '\^https:\/\/\\S\{1,490\}\$'/, "still only an https picture");
  assert.match(sql, /'fog', coalesce\(p_terrain->'fog', 'false'::jsonb\) = 'true'::jsonb/, "only true turns it on");
  assert.match(sql, /revoke all on function public\.dnd_map_terrain\(text, jsonb\) from public, anon;/);
  const app = await read("src/app.js");
  assert.ok(app.includes("const hiding = Boolean(fog) && !(interactive && isHost);"), "the host's phone sees past the fog");
});

test("painting the room: a poll never replaces a layout with an unsaved newer edit", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes("if (terrainSaved >= terrainEdit) mapTerrain = cleanTerrain(data._terrain);"));
  assert.ok(app.includes("const edit = ++terrainEdit;") && app.includes("finally { terrainSaved = Math.max(terrainSaved, edit); }"));
  assert.ok(app.includes("const layout = cleanTerrain(mapTerrain);") && app.includes("await backend.saveTerrain(room, layout);"));
});

test("Shield holds for every attack until the caster's next turn, and isn't asked for twice", async () => {
  const app = await read("src/app.js");
  for (const piece of ["const ac = attackAc(index, enemy);", "attackOutcome(rolled, aimed === null ? null : attackAc(aimed, enemy))", "recordShield(index);"]) assert.ok(app.includes(piece), piece);
  assert.ok(app.includes(': shielded(index) ? (hitReaction(state.party?.[index]?.moves, hit)?.name === "Uncanny Dodge"'), "a second Shield isn't offered while one is up");
});

test("a level-up's numbers reach the built-in sheets on every phone", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes("if (rosterChanged || !previous) applySheetNumbers(fresh.party ?? []);"));
  assert.ok(app.includes("const moves = baseSheets[draft.name] ? withNumbersLine(draft.moves, { proficiency: draft.proficiency, slots: draft.slots }) : draft.moves;"));
});

test("Ready lapses from the initiative order, and Delay names who it really follows past a tie", async () => {
  const app = await read("src/app.js");
  assert.ok(app.includes('return legendaryStamp(combatOrder(combat, state?.party ?? []), combat.turn, combat.round, "pc:" + me) > held.round;'));
  assert.ok(app.includes("if (held && readyLapsed(held, state?.combat, me)) { storage.remove(READY_KEY(me)); drawCombat(); return; }"), "it can't fire after it lapsed");
  assert.ok(app.includes("const next = first ? after.filter(entry => entry.initiative === first.initiative).at(-1) : null;"));
  const { legendaryStamp } = await import("../src/encounter.js");
  const order = [{ key: "pc:0" }, { key: "en:a" }, { key: "pc:1" }];
  assert.equal(legendaryStamp(order, "en:a", 3, "pc:0") > 2, true, "readied in round 2, their round-3 turn has begun: lapsed");
  assert.equal(legendaryStamp(order, "en:a", 2, "pc:0") > 2, false, "still round 2: held");
});

test("a New game: marked by its opening, kept apart from the campaign, and Claude reads no campaign history for it", async () => {
  const sql = await read("supabase/migrations/0029_dnd_new_game.sql");
  assert.match(sql, /new\.text like 'NEW GAME%'[\s\S]*?set practice = true, fresh = true/, "the opening marks it practice and fresh");
  assert.match(sql, /'fresh', fresh/, "the home screen hears which tables are new games");
  assert.match(sql, /function public\.dnd_room_v7[\s\S]*?public\.dnd_room_v6\(p_code\) \|\| jsonb_build_object\('practice', r\.practice, 'fresh', r\.fresh\)/, "every phone hears it, not just the one that saw the opening");
  assert.match(sql, /revoke all on function public\.dnd_room_v7\(text\) from public, anon;/);
  assert.match(sql, /if p_save_history and not r\.practice and public\.dnd_default_campaign\(\) is not null then/, "ending one never writes the campaign history");
  assert.ok((await read("src/backend.js")).includes("let roomVersion = 9;"));
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  assert.ok(edge.includes('history: roomRows[0]?.fresh === true ? "" : String(historyRows[0]?.history ?? ""),'));
  assert.ok(!edge.includes("plan.history"), "the cached path reads the same story");
  const { newGameOpening, NEW_GAME_MARK } = await import("../src/campaign.js");
  assert.ok(newGameOpening.startsWith(NEW_GAME_MARK) && NEW_GAME_MARK === "NEW GAME");
  const app = await read("src/app.js");
  assert.ok(app.includes("const code = await backend.createRoom(party, newGameOpening);"));
  assert.ok(app.includes("const practiceRooms = rooms.filter(entry => entry.practice === true && !entry.fresh);"), "bulk delete keeps new games");
  assert.ok(app.includes("if (rosterChanged || hostChanged) drawRoster(playing);"), "a phone keeps its character when the list shifts");
});

test("keep a table open: the host takes it off the 3-day limit, and every expiry check honors it", async () => {
  const sql = await read("supabase/migrations/0030_dnd_keep_open.sql");
  assert.match(sql, /function public\.dnd_live_room[\s\S]*?\(keep_open or last_active > now\(\) - interval '3 days'\)/, "a kept table stays live");
  assert.match(sql, /delete from public\.dnd_rooms where not keep_open and last_active < now\(\) - interval '3 days';/, "starting a table never sweeps a kept one");
  assert.match(sql, /function public\.dnd_my_rooms[\s\S]*?'keep', keep_open[\s\S]*?\(keep_open or last_active/, "the home screen lists it");
  assert.match(sql, /function public\.dnd_room_keep\(p_code text, p_keep boolean\)[\s\S]*?public\.dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /revoke all on function public\.dnd_room_keep\(text, boolean\) from public, anon;/);
  assert.ok((await read("src/backend.js")).includes('keepOpen: (code, keep) => rpc("dnd_room_keep", { p_code: code, p_keep: keep }),'));
  const app = await read("src/app.js");
  assert.ok(app.includes('$("keep-wrap").hidden = !isHost || !backend.keepOpen || typeof state?.keep !== "boolean";'), "host only, and only where the server says");
});

test("migration 0033: whispers only to the caller's own character or the host, mood taps rate-limited and anonymous", async () => {
  const sql = await read("supabase/migrations/0033_dnd_whispers_mood.sql");
  assert.match(sql, /create or replace function public\.dnd_whisper_send[\s\S]*?dnd_host_room\(p_code\)/);
  assert.match(sql, /r\.host_id = uid or \(mine is not null and w\.name = r\.party -> mine ->> 'name'\)/, "by name, so a roster change can't pass one on");
  assert.match(sql, /select character into mine from public\.dnd_presence where code = r\.code and account = uid/);
  assert.match(sql, /interval '1 second'/);
  assert.doesNotMatch(sql.slice(sql.indexOf("'mood', coalesce"), sql.lastIndexOf("end $$")), /account/, "taps never say who");
  for (const table of ["dnd_whispers", "dnd_mood"]) assert.match(sql, new RegExp("revoke all on public\\." + table + " from anon, authenticated"));
  assert.match(sql, /revoke all on function public\.dnd_whisper_send\(text, int, text\), public\.dnd_mood_tap\(text, text\), public\.dnd_room_v8\(text\) from public, anon/);
  assert.doesNotMatch(sql, /ufc_|grant (select|insert|update|delete)/i);
});

test("an AI DM turn doesn't wait on the recap or on its checks one by one", async () => {
  const { readFile } = await import("node:fs/promises");
  const edge = await readFile(new URL("../supabase/functions/dnd-advise/index.ts", import.meta.url), "utf8");
  const dm = edge.slice(edge.indexOf("async function answerDm"));
  assert.match(dm, /const \[roomResponse, dayCount, dmCount\] = await Promise\.all\(/);
  assert.ok(dm.indexOf("if (!room.isHost") < dm.indexOf("if (dayCount >= DAY_LIMIT)"), "the counts are acted on only after the host check");
  assert.match(dm, /if \(mode === "run"\) \{\n      recap = story\.recap;\n      const refreshing = currentRecap\(code, story\)/);
  assert.match(dm, /EdgeRuntime\?\.waitUntil\(refreshing\)/);
  // Only the AI DM skips the wait; advice and questions still wait for it.
  // (The server's autopilot, below them, keeps to the same rule: it never waits for the recap.)
  const players = edge.slice(0, edge.indexOf("// ── The server's autopilot"));
  assert.equal((players.match(/EdgeRuntime\?\.waitUntil/g) ?? []).length, 1);
  assert.equal((edge.match(/const recap = await currentRecap\(code, story\);/g) ?? []).length, 2);
});

test("the autopilot's state is kept with the table (migration 0034): host only, cleaned, one driver at a time", async () => {
  const sql = await read("supabase/migrations/0034_dnd_autopilot.sql");
  assert.match(sql, /revoke all on public\.dnd_autopilot from anon, authenticated;/);
  for (const fn of ["dnd_autopilot_get", "dnd_autopilot_save", "dnd_autopilot_mark", "dnd_autopilot_beat"]) {
    const body = sql.slice(sql.indexOf("function public." + fn + "("));
    assert.match(body.slice(0, 400), /security definer/, fn);
    assert.match(body.slice(0, 600), /public\.dnd_host_room\(p_code\)/, fn + " is host only");
  }
  // Only known settings are stored, and the lease is taken only when it's free, lapsed, or already this screen's.
  assert.match(sql, /'pace', case when p->>'pace' in \('quick', 'normal', 'patient'\)/);
  assert.match(sql, /'notes', case when jsonb_typeof\(p->'notes'\) = 'string' then to_jsonb\(left\(p->>'notes', 3000\)\)/);
  assert.match(sql, /lease_by is null or lease_until is null or lease_until < now\(\) or lease_by = me/);
  const app = await read("src/app.js");
  // Only the screen holding the lease takes turns; a hidden screen lets it go.
  const tick = app.slice(app.indexOf("function aiDmTick()"));
  assert.ok(tick.indexOf("if (!apDrives())") < tick.indexOf("aiDmStoryStep(now)"));
  assert.match(app, /const drive = !document\.hidden && aiDmAuto\(\);/);
  // A grant that comes back after the screen was hidden goes straight back,
  // and each page load (a duplicated tab too) is its own screen.
  assert.match(app, /const still = !document\.hidden && aiDmAuto\(\);\n      if \(!drive \|\| !still\) apHeld = false;/);
  assert.match(app, /const AP_SCREEN = Math\.random\(\)/);
  assert.doesNotMatch(app, /dnd-ap-screen/);
  // Every mark this screen takes goes to the table too, and a beat's older mark never undoes a newer one.
  assert.match(app, /storage\.set\(AI_DM_MARK\(\), JSON\.stringify\(mark\)\);\n  apMark\(mark\);/);
  assert.match(app, /if \(row\.mark && !apMarking\)/);
  // Locally (no database) the screen still drives on its own.
  assert.match(app, /const apShared = \(\) => Boolean\(backend\.autopilotBeat\) && isHost && !apMissing;/);
  assert.match(app, /const apDrives = \(\) => !apShared\(\) \|\| apHeld;/);
});

test("the Moves tab leads with the instant ideas, and Claude's slower read sits under them", async () => {
  const html = await read("src/index.html");
  const panel = html.slice(html.indexOf('data-panel="moves"'), html.indexOf('data-panel="sheet"'));
  assert.ok(panel.indexOf('class="card options-panel"') > 0);
  assert.ok(panel.indexOf('class="card options-panel"') < panel.indexOf('id="claude"'));
  assert.ok(panel.indexOf('id="claude"') < panel.indexOf('id="claude-answer"'));
  // The answer lands below the fold, so it's brought into view when it arrives.
  assert.match(await read("src/app.js"), /if \(currentTab === "moves"\) scrollToCard\(\$\("claude-answer"\)\);/);
});
