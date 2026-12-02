import { test } from "node:test";
import assert from "node:assert/strict";
import { MOOD_MUSIC, MUSIC_MOODS, STEPS, musicFor, seeded, noteFreq, barFor, barSeconds, createMusic } from "../src/music.js";
import { sceneMood } from "../src/encounter.js";

test("every mood the board can show has music", () => {
  const texts = ["", "an icy cave of frost", "the forge's flames", "a warm tavern", "deep in the forest", "the ship at sea", "the crypt", "the crypt"];
  const moods = new Set(texts.map((text, index) => sceneMood(text, index === texts.length - 1)));
  for (const mood of moods) assert.ok(musicFor(mood), mood + " has no music");
  assert.deepEqual([...moods].sort(), MUSIC_MOODS.slice().sort());
  assert.equal(musicFor("ended"), null);
});

test("scale degrees wrap into the octaves above and below", () => {
  const score = MOOD_MUSIC.calm;
  assert.equal(noteFreq(score, 0), score.root);
  assert.ok(Math.abs(noteFreq(score, score.scale.length) - score.root * 2) < 1e-9);
  assert.ok(Math.abs(noteFreq(score, -score.scale.length) - score.root / 2) < 1e-9);
  assert.ok(Math.abs(noteFreq(score, 0, -1) - score.root / 2) < 1e-9);
});

test("a bar follows the mood's chords and stays in its scale", () => {
  for (const [mood, score] of Object.entries(MOOD_MUSIC)) {
    const random = seeded(7);
    const allowed = new Set();
    for (let octave = -4; octave <= 4; octave++) for (const step of score.scale) allowed.add((score.root * 2 ** ((step + 12 * octave) / 12)).toFixed(3));
    for (let bar = 0; bar < 16; bar++) {
      const played = barFor(score, bar, random);
      assert.equal(played.degree, score.chords[bar % score.chords.length], mood);
      assert.equal(played.chord.length, 3);
      for (const freq of [...played.chord, ...played.bass.map(note => note.freq), ...played.notes.map(note => note.freq)]) {
        assert.ok(allowed.has(freq.toFixed(3)), mood + ": " + freq + " is out of the scale");
      }
      for (const note of played.notes) assert.ok(note.step >= 0 && note.step + note.steps <= STEPS + 1, mood);
      assert.deepEqual(played.drums, score.drums);
    }
  }
});

test("the same seed plays the same bar; fights are faster than a calm scene", () => {
  assert.deepEqual(barFor(MOOD_MUSIC.warm, 3, seeded(42)), barFor(MOOD_MUSIC.warm, 3, seeded(42)));
  assert.ok(barSeconds(MOOD_MUSIC.combat) < barSeconds(MOOD_MUSIC.calm));
  assert.ok(MOOD_MUSIC.combat.drums.length > 0);
  assert.equal(MOOD_MUSIC.calm.drums.length, 0);
});

// Just enough of Web Audio to run the player and see what it does.
function fakeContext() {
  const param = value => ({ value, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { this.target = v; }, cancelScheduledValues() {} });
  const made = { oscillators: 0, buses: [], starts: [] };
  const node = extra => ({ connect: target => target ?? {}, disconnect() { this.disconnected = true; }, ...extra });
  const ctx = {
    currentTime: 0, sampleRate: 8000, destination: node(),
    createGain() { const gain = node({ gain: param(1) }); made.buses.push(gain); return gain; },
    createOscillator() { made.oscillators++; return node({ type: "sine", frequency: param(440), start(at) { made.starts.push(at); }, stop() {} }); },
    createBiquadFilter: () => node({ type: "", frequency: param(0), Q: param(1) }),
    createDelay: () => node({ delayTime: param(0) }),
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => node({ buffer: null, loop: false, start() {}, stop() { this.stopped = true; } })
  };
  return { ctx, made };
}

test("the player books bars ahead, crossfades moods, dips while reading aloud and stops", t => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { ctx, made } = fakeContext();
  let reading = false;
  const music = createMusic(ctx, { volume: 0.5, ducked: () => reading, random: seeded(3) });
  assert.equal(music.mood, null);
  music.setMood("warm");
  assert.equal(music.mood, "warm");
  const booked = made.oscillators;
  assert.ok(booked > 0, "the first bar is booked at once");
  music.setMood("warm"); // same mood: nothing restarts
  assert.equal(made.oscillators, booked);
  ctx.currentTime = 5;
  t.mock.timers.tick(250);
  assert.ok(made.oscillators > booked, "more bars are booked as time passes");
  reading = true;
  t.mock.timers.tick(250);
  assert.equal(made.buses[0].gain.target, 0.5 * 0.3, "the music drops while an update is read aloud");
  reading = false;
  t.mock.timers.tick(250);
  assert.equal(made.buses[0].gain.target, 0.5);
  music.setMood("combat");
  assert.equal(music.mood, "combat");
  music.setMood("nowhere");
  assert.equal(music.mood, null);
  const after = made.oscillators;
  ctx.currentTime = 20;
  t.mock.timers.tick(3000);
  assert.equal(made.oscillators, after, "stopped music books nothing more");
});

test("after a long pause (a hidden tab) the missed bars are skipped, not piled up", t => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { ctx, made } = fakeContext();
  const music = createMusic(ctx, { random: seeded(5) });
  music.setMood("combat");
  ctx.currentTime = 60;
  made.starts.length = 0;
  t.mock.timers.tick(250);
  assert.ok(made.starts.length > 0);
  assert.ok(made.starts.every(at => at >= 60), "nothing is booked in the past");
  assert.ok(made.starts.every(at => at < 60 + 1.5 + barSeconds(MOOD_MUSIC.combat)), "only the next bar or two");
  music.stop();
});

test("a mood's echo lives inside its own bus, so its fade silences it", t => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { ctx, made } = fakeContext();
  const music = createMusic(ctx, { random: seeded(9) });
  music.setMood("dark");
  const bus = made.buses.find(gain => gain.echo);
  assert.ok(bus, "the mood's bus carries its echo");
  music.setMood("calm");
  t.mock.timers.tick(3000);
  assert.equal(bus.disconnected, true, "the old mood's bus (and its echo) is let go");
  music.stop();
});
