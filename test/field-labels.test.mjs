// Every text box, select and checkbox in the app has a name a screen reader
// can say: a <label> around it or pointing at it, or aria-label /
// aria-labelledby / title. A placeholder alone doesn't count.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("every field in the app has a name", async () => {
  const html = (await readFile(new URL("../src/index.html", import.meta.url), "utf8"))
    .replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, match => match.replace(/[^\n]/g, " "));
  const pointed = new Set([...html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/gi)].map(match => match[1]));
  const missing = [];
  let inLabel = 0;
  for (const match of html.matchAll(/<(\/?)(label|input|select|textarea)\b([^>]*)>/gi)) {
    const [, close, tag, attrs] = match;
    if (tag.toLowerCase() === "label") { inLabel = Math.max(0, inLabel + (close ? -1 : 1)); continue; }
    if (close) continue;
    const type = (attrs.match(/\btype="([^"]+)"/i)?.[1] ?? "text").toLowerCase();
    if (["hidden", "submit", "button", "reset", "image"].includes(type)) continue;
    const id = attrs.match(/\bid="([^"]+)"/i)?.[1];
    if (inLabel || /\b(aria-label|aria-labelledby|title)="[^"]+"/i.test(attrs) || (id && pointed.has(id))) continue;
    missing.push("line " + html.slice(0, match.index).split("\n").length + ": " + tag + (id ? "#" + id : ""));
  }
  assert.deepEqual(missing, []);
});
