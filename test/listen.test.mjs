import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("Listen plays on one tap: the audio starts inside the tap, and a tap while loading waits instead of cancelling", async () => {
  const app = await read("src/app.js");
  const say = app.slice(app.indexOf("async function sayScene"), app.indexOf("function sayAll"));
  const prime = say.indexOf("voiceAudio.play().catch(() => {});");
  const fetchClip = say.indexOf("await backend.voice(room, scene.id, voice)");
  assert.ok(prime > 0 && prime < fetchClip, "silence plays inside the tap, before the clip is fetched");
  assert.ok(!say.slice(0, fetchClip).includes("await "), "nothing is awaited before that");
  assert.match(say, /error\?\.name !== "NotAllowedError"[\s\S]*?listenReady = true;/, "a clip the browser won't play outside a tap waits for the next tap");
  const click = app.slice(app.indexOf('$("scene-listen").onclick'), app.indexOf("function drawBoard()"));
  assert.match(click, /if \(voiceLoading\) \{ drawListen\(\); return; \}/, "a tap while the voice loads doesn't cancel it");
  assert.match(app, /loading \? "⏳ Getting the voice…"/, "the button shows it's loading");
});
