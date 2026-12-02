import { test } from "node:test";
import assert from "node:assert/strict";
import { castParts, castOf, castInstructions, castVoice, CAST_VOICES, speakerName, nameHash } from "../src/cast.js";
import { speechChunks } from "../src/encounter.js";

const speakers = text => castParts(text).filter(part => part.quoted).map(part => part.speaker);

test("finds who says each line", () => {
  assert.deepEqual(speakers('"Who goes there?" growls the guard.'), ["the guard"]);
  assert.deepEqual(speakers('"Only us," Mira says quickly.'), ["Mira"]);
  assert.deepEqual(speakers('Then Grak leans in and whispers: "Run."'), ["Grak"]);
  assert.deepEqual(speakers('The Innkeeper: "Welcome, travellers!"'), ["the innkeeper"]);
  assert.deepEqual(speakers('Suddenly Captain Vex barks, "Draw steel!"'), ["Captain Vex"]);
  assert.deepEqual(speakers('"Halt," says the guard, "or you die."'), ["the guard", "the guard"]);
  // A pronoun is the one doing something just before; back-to-back quotes keep their speaker.
  assert.deepEqual(speakers('The old woman cackles. "You\'ll never leave," she says.'), ["the old woman"]);
  assert.deepEqual(speakers('Grak hisses: "Run." "Now!"'), ["Grak", "Grak"]);
  // Nobody in particular, or nobody said.
  assert.deepEqual(speakers('"Hello," says a voice from the dark.'), [""]);
  assert.deepEqual(speakers('A sign reads "Keep out".'), [""]);
  assert.deepEqual(castParts("The guard's helmet falls."), [{ text: "The guard's helmet falls.", quoted: false }]);
});

test("a speaker always gets the same voice, whatever the case or article", () => {
  assert.equal(speakerName("The Guard"), "the guard");
  assert.equal(speakerName("a guard"), "the guard");
  assert.equal(castVoice("Mira"), castVoice("mira"));
  assert.equal(castVoice("the guard"), CAST_VOICES[nameHash("the guard") % CAST_VOICES.length]);
  const voices = new Set(["Mira", "Grak", "the guard", "Captain Vex", "the innkeeper", "Lord Aldric", "Zeph", "the old woman", "Tamsin", "Bryn"].map(name => castVoice(name).id));
  assert.ok(voices.size >= 4, "names spread across the voices");
  for (const voice of CAST_VOICES) {
    assert.ok(voice.pitch > 0 && voice.pitch <= 2 && voice.rate >= 0.5 && voice.rate <= 2, voice.id);
    assert.ok(voice.describe.length > 10, voice.id);
  }
});

test("the natural voice is told how each named speaker sounds, six at most", () => {
  const text = 'Mira smiles. "Come in," she says. "Out!" barks the guard.';
  assert.deepEqual(castOf(text), ["Mira", "the guard"]);
  const said = castInstructions(text);
  assert.match(said, /^Characters who speak in this update/);
  assert.ok(said.includes("Mira speaks in " + castVoice("Mira").describe));
  assert.ok(said.includes("the guard speaks in " + castVoice("the guard").describe));
  assert.equal(castInstructions("The wind howls."), "");
  const crowd = ["Ann", "Bo", "Cy", "Di", "Ed", "Flo", "Gus", "Hal"].map(name => '"Hi," says ' + name + ".").join(" ");
  assert.equal(castOf(crowd).length, 6);
  // Only letters and simple punctuation from a name reach the instructions.
  assert.doesNotMatch(castInstructions('"Hi," says Bob<script>.'), /</);
});

test("read-aloud pieces carry the speaker of quoted lines", () => {
  const chunks = speechChunks('The door creaks. "Who is it?" asks Mira. "Just me."');
  assert.deepEqual(chunks.filter(chunk => chunk.quoted), [
    { text: "Who is it?", quoted: true, speaker: "Mira" },
    { text: "Just me.", quoted: true, speaker: "" }
  ]);
  assert.ok(chunks.filter(chunk => !chunk.quoted).every(chunk => !("speaker" in chunk)));
});

test("a pronoun leading into a quote keeps the last speaker", () => {
  const speakers = castParts('Mira says: "Come in." She whispers: "Quickly."').filter(part => part.quoted).map(part => part.speaker);
  assert.deepEqual(speakers, ["Mira", "Mira"]);
});

test("a trailing action clause isn't part of the speaker", () => {
  const [line] = castParts('"Halt," says the guard as he raises his spear.').filter(part => part.quoted);
  assert.equal(line.speaker, "the guard");
  assert.equal(castVoice(line.speaker), castVoice(castParts('"Halt," says the guard.').find(part => part.quoted).speaker));
});
