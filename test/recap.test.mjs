import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PREVIOUSLY, previouslyOn, previouslyParts } from "../src/encounter.js";

const history = [
  "Notes from before we used chapters.",
  "## Nov 21, 2026 — The Casino Floor\n\nThe party talked their way in.",
  "## Nov 28, 2026 — The Onyx Vault\n\nThe party broke into the vault. Grak fell but rose again. They found the jewel cracked.\n\nOpen threads:\n- Who cracked it?\n\nPeople and places:\n- Mira, the fence"
].join("\n\n");

test("previously on: the last chapter's title and story, without its lists", () => {
  const recap = previouslyOn(history);
  assert.equal(recap, PREVIOUSLY + " The Onyx Vault\n\nThe party broke into the vault. Grak fell but rose again. They found the jewel cracked.");
  assert.ok(!recap.includes("Mira"));
  assert.deepEqual(previouslyParts(recap), { title: "The Onyx Vault", body: "The party broke into the vault. Grak fell but rose again. They found the jewel cracked." });
});

test("previously on: a history without chapters gives its last paragraphs; an empty one gives nothing", () => {
  assert.equal(previouslyOn("We started in Waterdeep.\n\nThen a dragon came."), PREVIOUSLY + "\n\nWe started in Waterdeep. Then a dragon came.");
  assert.equal(previouslyOn(""), "");
  assert.equal(previouslyOn(null), "");
  assert.equal(previouslyParts("The guard waves you on."), null);
  assert.deepEqual(previouslyParts(PREVIOUSLY + "\n\nTyped by hand."), { title: "", body: "Typed by hand." });
});

test("previously on: a long chapter is cut at a sentence end, short enough to post", () => {
  const long = "## Dec 1, 2026 — A Long Night\n\n" + Array.from({ length: 40 }, (_, index) => "Sentence number " + index + " happened.").join(" ");
  const recap = previouslyOn(long);
  const { body } = previouslyParts(recap);
  assert.ok(body.length <= 700);
  assert.ok(body.endsWith("happened."));
  assert.ok(recap.length <= 1500);
});

test("previously on: the host posts it and the TV shows it as a title card", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  for (const id of ["recap", "recap-text", "recap-write", "recap-post", "recap-status", "board-recap", "board-recap-title"]) assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(app.includes("await backend.postScene(room, text.slice(0, 1500));"), "posted as an update");
  assert.ok(app.includes("const recap = !ended && !picture && latest ? previouslyParts(sceneText(latest)) : null;"), "the TV knows a recap");
  assert.ok(app.includes(": openRecap() },"), "tonight's step opens it when the AI DM is off");
});
