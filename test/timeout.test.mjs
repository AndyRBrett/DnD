// A request that never answers must not freeze the table: the refresh and
// the AI DM's turn each run one at a time, so a hung request stopped both
// until the tab was hidden and shown again (Dec 6 game night).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { timedFetch, TIMEOUTS, TIMEOUT_TEXT } from "../src/backend.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("a request that never answers times out with a 408", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => new Promise(() => {}); // ignores the abort, like a stuck phone browser
  try {
    await assert.rejects(timedFetch("https://example.test/", {}, 30), error => error.status === 408 && error.message === TIMEOUT_TEXT);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("an answer that stops halfway through its body times out too", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_, options) => ({ ok: true, status: 200, text: () => new Promise((_, reject) => options.signal.addEventListener("abort", () => reject(new Error("aborted")))) });
  try {
    await assert.rejects(timedFetch("https://example.test/", {}, 30), error => error.status === 408);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a prompt answer comes back as before, with the abort signal attached", async () => {
  const realFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (_, options) => { seen = options; return { ok: true, status: 200, text: async () => '{"ok":1}' }; };
  try {
    const { response, data } = await timedFetch("https://example.test/", { method: "POST" }, 1000);
    assert.equal(response.status, 200);
    assert.deepEqual(data, { ok: 1 });
    assert.equal(seen.method, "POST");
    assert.ok(seen.signal);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("every backend request goes through the timeout", async () => {
  const source = await read("src/backend.js");
  // The only bare fetch left is the sign-out, which nothing waits on.
  const bare = source.split("\n").filter(line => /\bfetch\(/.test(line) && !/timedFetch|await fetch\(address/.test(line));
  assert.deepEqual(bare.map(line => line.trim().slice(0, 40)), ['if (access) fetch(url + "/auth/v1/logout']);
  // Claude's answers get longer than the edge function's own 90-second limit.
  assert.ok(TIMEOUTS.claude > 90000);
  assert.match(source, /dnd-advise[\s\S]{0,300}TIMEOUTS\.claude/);
});

test("a refresh stuck on a dead request gives way to the next one", async () => {
  const app = await read("src/app.js");
  assert.match(app, /if \(syncing && force !== true && Date\.now\(\) - syncStarted < SYNC_STALL\) \{/);
  // A refresh is dropped well before the old 25 seconds, and the poll gives up sooner than other reads.
  const SYNC_STALL = Number(app.match(/const SYNC_STALL = (\d+);/)[1]);
  assert.ok(SYNC_STALL > TIMEOUTS.poll && SYNC_STALL <= 10000);
  assert.ok(TIMEOUTS.poll >= 5000 && TIMEOUTS.poll < TIMEOUTS.read);
  assert.match(app, /const fresh = await backend\.room\(room\);\n\s+if \(run !== syncRun\) return;/);
  assert.match(app, /if \(run === syncRun\) syncing = false;/);
  // A DM turn that never came back is retried in seconds, not a minute.
  assert.match(app, /const timedOut = error\.status === 408 && !answered;\n\s+if \(answered\) aiDmMark\(asked, seen\);\n\s+aiDmNextStep = Date\.now\(\) \+ \(timedOut \? 5000 : 60000\);/);
  assert.match(app, /const turn = await backend\.dmAsk\([^\n]+\n\s+answered = true;/);
});

test("a sign-in refresh that times out keeps the sign-in", async () => {
  const source = await read("src/backend.js");
  assert.match(source, /const rejected = error\.status >= 400 && error\.status < 500 && error\.status !== 408;\n\s+if \(rejected\) save\(null\);/);
});

test("the table refresh uses the short poll timeout, and a phone coming back refreshes at once", async () => {
  const source = await read("src/backend.js");
  assert.match(source, /rpc\("dnd_room_v" \+ roomVersion, \{ p_code: code \}, TIMEOUTS\.poll\)/);
  assert.match(source, /call\("\/" \+ code, \{ ms: TIMEOUTS\.poll/);
  const app = await read("src/app.js");
  assert.match(app, /function returnToTable\(\) \{\n  sync\(true\);/);
  assert.match(app, /window\.addEventListener\("focus", \(\) => \{ if \(!document\.hidden\) sync\(true\); \}\);/);
  assert.match(app, /window\.addEventListener\("online", \(\) => sync\(true\)\);/);
  // A refresh still out after SYNC_SLOW says so.
  assert.match(app, /if \(Date\.now\(\) - syncStarted > SYNC_SLOW\) \{ \$\("connection"\)\.textContent = "RECONNECTING";/);
});

test("a step that fails while the table refreshes never keeps a new update off the screen", async () => {
  const app = await read("src/app.js");
  const apply = app.slice(app.indexOf("function applyRoomNow("), app.indexOf("// The latest snapshot, kept on this phone"));
  // The story is compared with what was last drawn, and marked drawn only once renderStory finished.
  assert.match(apply, /const scenesChanged = story !== drawnStory;/);
  assert.match(apply, /step\(\(\) => \{ renderStory\(\); drawnStory = story; \}\);/);
  // Every statement between taking the snapshot and the end runs through step(), apart from the role label.
  const body = apply.split("\n").slice(apply.split("\n").findIndex(line => line.includes("stateCached = cached;")) + 1);
  const bare = body.filter(line => /^  [a-z$]/i.test(line) && !/^  (step\(|const |if \(scenesChanged\) \{|setText\("connection"|\$\("connection"\)\.classList)/.test(line));
  assert.deepEqual(bare, []);
});
