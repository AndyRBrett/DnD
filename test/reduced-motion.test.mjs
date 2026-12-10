// Anything that pulses or loops forever has to stop for people who turned on
// "reduce motion" in their phone or computer settings. A looping animation
// counts as handled when one of its classes shows up in a
// prefers-reduced-motion block (where it's switched off, or its panel hidden).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("every looping animation stops under reduced motion", async () => {
  const css = (await readFile(new URL("../src/style.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  let calm = "";
  for (const open of css.matchAll(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{/g)) {
    let i = open.index + open[0].length, depth = 1;
    while (depth && i < css.length) depth += { "{": 1, "}": -1 }[css[i++]] ?? 0;
    calm += css.slice(open.index + open[0].length, i);
  }
  const loose = [];
  for (const [, selector] of css.matchAll(/([^{}]+)\{[^{}]*animation[^{}]*\binfinite\b[^{}]*\}/g)) {
    if (/@|keyframes/.test(selector)) continue;
    for (const part of selector.split(",").map(s => s.trim())) {
      const classes = part.match(/\.[\w-]+/g) ?? [];
      if (!classes.some(name => new RegExp(`\\${name}(?![\\w-])`).test(calm))) loose.push(part);
    }
  }
  assert.deepEqual(loose, []);
});
