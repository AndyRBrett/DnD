// 🎨 The picture behind the story (src/backdrops.js): original scenery drawn
// from shapes that follows the story's own words. No picture files, no Claude.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { BACKDROPS, isInside, backdropLayers, placeFromText, storyPlace } from "../src/backdrops.js";
import { cleanJournal, cleanSky, cleanPicture } from "../src/encounter.js";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");
const kinds = Object.keys(BACKDROPS);

test("every place draws four whole layers, the same on every screen", () => {
  for (const kind of kinds) for (const time of ["night", "dusk", "dawn", "day"]) {
    const layers = backdropLayers(kind, { time, seed: "a table" });
    assert.equal(layers.length, isInside(kind) ? 3 : 4, kind);
    assert.deepEqual(backdropLayers(kind, { time, seed: "a table" }), layers);
    for (const svg of layers) {
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1920" height="1080"/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/, kind + " " + time);
      assert.doesNotMatch(svg, /<script|<image|href=|style=|https?:\/\/(?!www\.w3\.org)/, "shapes only: nothing loaded, nothing run");
      for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(svg.includes('id="' + id + '"'), kind + " uses #" + id);
    }
    assert.ok(layers.join("").length < 160000, kind + " stays light");
  }
  assert.equal(backdropLayers("moon"), null);
  assert.equal(backdropLayers("constructor"), null);
  assert.notDeepEqual(backdropLayers("forest", { seed: "a" }), backdropLayers("forest", { seed: "b" }));
});

test("the story's words pick the place, and an arrival counts at once", () => {
  assert.deepEqual(placeFromText("The innkeeper waves you inside the tavern."), { kind: "tavern", sure: true });
  assert.deepEqual(placeFromText("You step into the casino's ballroom."), { kind: "hall", sure: true });
  assert.deepEqual(placeFromText("He once saw a castle."), { kind: "castle", sure: false });
  assert.equal(placeFromText("She smiles and says nothing."), null);
  assert.equal(placeFromText(null), null);
});

test("a place on the world map counts by its name, even one with no plain word in it", () => {
  const pins = [{ name: "The Saltmarsh Reach", kind: "water" }, { name: "Mossy Cavern", kind: "dungeon" }, { name: "Vael", kind: "town" }];
  assert.equal(placeFromText("Vael is quiet tonight.", pins).kind, "town");
  assert.equal(placeFromText("Back to the Mossy Cavern, then.", pins).kind, "cave");
  assert.equal(placeFromText("The road to Saltmarsh Reach is long.", pins).kind, "sea");
  // Naming a place isn't going there.
  assert.equal(storyPlace(["You arrive in the town.", "The patron mentions Saltmarsh Reach."], pins).kind, "town");
  assert.equal(storyPlace(["You arrive in the town.", "At last you reach Saltmarsh Reach."], pins).kind, "sea");
});

test("a passing mention doesn't change the picture; moving on does; the hour follows too", () => {
  const story = ["You arrive at the village at dusk.", "She tells you about a ship her father had.", "Nothing stirs."];
  assert.deepEqual(storyPlace(story), { kind: "town", time: "dusk" });
  assert.deepEqual(storyPlace([...story, "By midnight you reach the harbor, where the ship waits."]), { kind: "sea", time: "night" });
  assert.deepEqual(storyPlace([]), { kind: null, time: null });
});

test("the host's pick is kept with the sky, with or without a sky set, and clearing the sky keeps it", async () => {
  assert.deepEqual(cleanJournal({ sky: { place: "castle" } }).sky, { place: "castle" });
  assert.deepEqual(cleanJournal({ sky: { time: "night", weather: "rain", sight: true, place: "off" } }).sky, { time: "night", weather: "rain", sight: true, place: "off" });
  assert.equal(cleanJournal({ sky: { place: "<b>" } }).sky, undefined);
  assert.equal(cleanSky({ place: "castle" }), null, "a picture alone sets no weather");
  assert.equal(cleanPicture(null), null);
  const app = await read("src/app.js");
  assert.match(app, /const place = cleanPicture\(_gone\); saveJournal/);
  assert.match(app, /storyPlace\(placeTexts\(\), cleanPlaces\(journal\?\.places\)\.filter\(place => place\.shown\)\)/, "a pin the host hid never shows itself");
  assert.match(app, /boardMode \? !sceneAudience\(scene\.text\) : isHost \|\| sceneIsFor/, "the TV never follows a private update");
});

test("the module ships everywhere the app does, and the pause cards show their paintings", async () => {
  for (const file of ["scripts/build-site.mjs", "scripts/build.mjs", "src/sw.js", "src/worker.js"]) assert.ok((await read(file)).includes('"backdrops.js"'), file);
  const css = await read("src/style.css");
  for (const name of ["fight-paused", "fight-resumed"]) {
    assert.ok(css.includes('url("art/' + name + '.webp")'));
    assert.equal((await readFile(new URL("../src/art/" + name + ".webp", import.meta.url))).subarray(8, 12).toString(), "WEBP");
  }
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.place-set,\.place-layer\{animation:none!important\}\}/);
  assert.match(await read("src/app.js"), /art: pausedAt \? "paused" : "resumed"/);
});
