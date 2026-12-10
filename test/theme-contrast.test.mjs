// Every colour theme stays readable (WCAG AA) on its own backgrounds: body
// text, the muted greys, the gold and green used as text, and placeholders
// need 4.5:1 against --bg, --card and --card2; red marks accents and big
// numbers, so it needs 3:1. Placeholders count: on a phone across the table
// they're often the only hint of what a box is for.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("every theme's text, greys, accents and placeholders are readable", async () => {
  const css = await readFile(new URL("../src/style.css", import.meta.url), "utf8");
  const needs = { text: 4.5, muted: 4.5, muted2: 4.5, gold: 4.5, green: 4.5, placeholder: 4.5, red: 3 };
  let base = {};
  const faint = [];
  const themes = [...css.matchAll(/^(:root[^{\n]*)\{([^}]*--bg:[^}]*)\}/gm)];
  assert.ok(themes.length >= 4, "found the themes");
  for (const [, selector, body] of themes) {
    const own = Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map(match => [match[1], match[2]]));
    if (selector.trim() === ":root") base = own;
    const vars = { ...base, ...own };
    for (const [fg, need] of Object.entries(needs)) for (const bg of ["bg", "card", "card2"]) {
      const got = ratio(vars[fg], vars[bg]);
      if (got + 1e-9 < need) faint.push(`${selector.trim()} --${fg} on --${bg}: ${got.toFixed(2)}:1, needs ${need}:1`);
    }
  }
  assert.deepEqual(faint, []);
});
