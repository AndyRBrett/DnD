// The last-time card as a picture to share before game night: the card's own
// shared lines, drawn on the phone, with no Claude call and no upload.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { recapLines } from "../src/gamenight.js";

test("the picture's lines are the card's lines and the party", () => {
  const card = { where: "🎬 Back to the mill · The Mill", story: "The party reached the mill at dusk.", quest: { title: "Ring the lost bell", note: "In the crypt" }, npc: { name: "Old Brann", where: "the mill" } };
  assert.deepEqual(recapLines(card, { title: "The Onyx Jewel", party: ["The Rogue", "Mira", ""], when: "3 days ago" }), [
    { kind: "kicker", text: "LAST TIME AT THE TABLE · 3 DAYS AGO" },
    { kind: "title", text: "The Onyx Jewel" },
    { kind: "where", text: "🎬 Back to the mill · The Mill" },
    { kind: "story", text: "The party reached the mill at dusk." },
    { kind: "item", text: "📜 Still open: Ring the lost bell. In the crypt" },
    { kind: "item", text: "🗣️ Talk to Old Brann (the mill)" },
    { kind: "party", text: "The party: Rogue · Mira" }
  ]);
  assert.deepEqual(recapLines(null), []);
  assert.deepEqual(recapLines({ story: "Quiet." }).map(line => line.kind), ["kicker", "title", "story"]);
});

test("the share button draws on the phone and uploads nothing", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const card = html.slice(html.indexOf('<section id="last-time"'), html.indexOf("</section>", html.indexOf('<section id="last-time"')));
  assert.match(card, /<button id="last-time-share" class="ghost" type="button">📸 Share as a picture<\/button>/);
  const share = app.slice(app.indexOf("function recapPicture("), app.indexOf('$("last-time-done").onclick'));
  assert.doesNotMatch(share, /backend\.|fetch\(|dmAsk/);
  assert.match(share, /canvas\.width = 1080; canvas\.height = 1350;/);
  assert.match(share, /navigator\.canShare\?\.\(\{ files: \[file\] \}\)/);
  assert.match(share, /link\.download = file\.name;/, "a download where the share sheet can't take a file");
  assert.match(share, /recapLines\(card, \{ title: \$\("table-title"\)\.textContent/);
});
