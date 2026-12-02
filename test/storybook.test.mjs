import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { bookChapters, artPrompt, chapterSign } from "../src/storybook.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const history = [
  "Notes from before we used chapters.",
  "## Nov 21, 2026 — The Casino Floor\n\nThe party talked their way in.\n\nThen trouble found them.\n\nOpen threads: none yet",
  "## Nov 28, 2026 — The Onyx Vault\n\nThe party broke into the vault.\n\nOpen threads:\n- Who cracked it?\n- The fence\n\nPeople and places:\n\n- Mira, the fence"
].join("\n\n");

test("the storybook: a page per chapter with its story, open threads and people", () => {
  assert.deepEqual(bookChapters(history), [
    { date: "Nov 21, 2026", title: "The Casino Floor", story: ["The party talked their way in.", "Then trouble found them."], threads: ["none yet"], people: [] },
    { date: "Nov 28, 2026", title: "The Onyx Vault", story: ["The party broke into the vault."], threads: ["Who cracked it?", "The fence"], people: ["Mira, the fence"] }
  ]);
  assert.deepEqual(bookChapters(""), []);
  assert.deepEqual(bookChapters("Just notes, no chapters."), []);
  assert.equal(bookChapters("## Prologue\n\nIt began.")[0].title, "Prologue");
});

test("the storybook: the picture prompt is the chapter's own words, short, and asks for no text", () => {
  const [, vault] = bookChapters(history);
  const prompt = artPrompt(vault);
  assert.ok(prompt.includes("\"The Onyx Vault\""));
  assert.ok(prompt.includes("The party broke into the vault."));
  assert.ok(!prompt.includes("Mira"), "the lists stay out");
  assert.match(prompt, /no text, no letters/);
  assert.equal(artPrompt(vault), prompt, "the same chapter is the same picture");
  const long = artPrompt({ title: "Long", story: ["word ".repeat(400)] });
  assert.ok(long.length < 900);
});

test("storybook pictures: off unless the server turns them on, host only, capped, fail closed", async () => {
  assert.equal(await read("supabase/functions/dnd-storybook-art/storybook.js"), await read("src/storybook.js"),
    "copy src/storybook.js to supabase/functions/dnd-storybook-art/storybook.js and redeploy dnd-storybook-art");
  const edge = await read("supabase/functions/dnd-storybook-art/index.ts");
  assert.match(edge, /const ENABLED = Deno\.env\.get\("DND_STORYBOOK_ART"\) === "on" && Boolean\(OPENAI_KEY\);/);
  assert.match(edge, /if \(!ENABLED\) return reply\(\{ error: "Storybook pictures are off on this server\.", enabled: false \}, 503\);/);
  assert.match(edge, /const MONTH_LIMIT = 20;/);
  assert.match(edge, /if \(month >= MONTH_LIMIT\)/);
  // Paid pictures are counted in their own log, before OpenAI is called, so
  // reclaiming a stale cache row can't erase one.
  assert.match(edge, /rest\/v1\/dnd_story_art_usage\?select=id&created_at=gte\./);
  assert.ok(edge.indexOf('"/rest/v1/dnd_story_art_usage", {') < edge.indexOf("IMAGES_URL, {"));
  assert.match(edge, /if \(chapterSign\(chapter\) !== sign\) return reply/, "an unsaved edit is never painted as another chapter");
  assert.match(edge, /if \(month === null\) return refuse\(unavailable\(\)\);/);
  assert.match(edge, /rpc\/dnd_history/, "the host's own token reads the history");
  assert.match(edge, /const chapter = bookChapters\(typeof history === "string" \? history : ""\)\[index\];/, "only a chapter of the history");
  assert.match(edge, /quality: "low"/);
  // Only a paint request can cost anything.
  assert.ok(edge.indexOf("if (!paint) return") < edge.indexOf("IMAGES_URL, {"));
  const sql = await read("supabase/migrations/0032_dnd_story_art.sql");
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.dnd_story_art from anon, authenticated;/);
  assert.match(sql, /revoke all on public\.dnd_story_art_usage from anon, authenticated;/);
  const client = await read("src/app.js") + await read("src/backend.js");
  assert.doesNotMatch(client, /DND_STORYBOOK_ART|api\.openai\.com/);
  assert.match(client, /backend\.storyArt\(room, index, chapterSign\(book\.chapters\[index\]\), false\)/, "opening a page only looks for a kept picture");
  assert.match(client, /backend\.storyArt\(room, index, chapterSign\(book\.chapters\[index\]\), true\)/, "painting needs the host's tap");
  assert.match(client, /if \(book\.enabled && chapter\.story\.length && !book\.status/, "no Paint button while pictures are off");
});

test("the storybook opens from the campaign history and prints a page per chapter", async () => {
  const html = await read("src/index.html");
  for (const id of ["book-open", "book", "book-pages", "book-prev", "book-next", "book-print", "book-close"]) assert.ok(html.includes('id="' + id + '"'), id);
  const css = await read("src/style.css");
  assert.match(css, /@media print\{\n  body\.book-open>\*:not\(#book\)\{display:none!important\}/);
  assert.match(css, /\.book-page\{display:block!important;color:#111;break-after:page;animation:none\}/);
});

test("the storybook: a chapter's sign changes with its words, so an unsaved edit doesn't match", () => {
  const [, vault] = bookChapters(history);
  assert.equal(chapterSign(vault), chapterSign({ ...vault }));
  assert.notEqual(chapterSign(vault), chapterSign({ ...vault, story: ["The party fled the vault."] }));
  assert.notEqual(chapterSign(vault), chapterSign({ ...vault, title: "Another Vault" }));
});
