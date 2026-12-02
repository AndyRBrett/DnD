// The TV board's soundtrack: quiet music that follows the scene's mood
// (sceneMood in encounter.js), made right here with Web Audio, like the sound
// effects: no audio files, nothing to download or license, nothing to pay for.
// The score (which notes, when) is plain data and pure functions, so it can be
// tested; createMusic plays it on any AudioContext.

// Each mood: a root note (Hz), a scale (semitones above the root), a chord
// progression (scale degrees, one chord per bar), tempo, how busy the melody
// is, which instruments play, and a background texture.
export const MOOD_MUSIC = {
  calm: { root: 146.83, scale: [0, 2, 5, 7, 9], chords: [0, 3, 1, 2], tempo: 60, density: 0.3, lead: "triangle", pad: "sine", bass: [0], drums: [], texture: null },
  warm: { root: 196.0, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 0], tempo: 96, density: 0.55, lead: "triangle", pad: "triangle", bass: [0, 4], drums: [0, 4], texture: "crackle" },
  wild: { root: 174.61, scale: [0, 2, 4, 7, 9], chords: [0, 2, 3, 1], tempo: 72, density: 0.4, lead: "sine", pad: "sine", bass: [0], drums: [], texture: "birds" },
  sea: { root: 164.81, scale: [0, 3, 5, 7, 10], chords: [0, 4, 3, 2], tempo: 56, density: 0.3, lead: "sine", pad: "triangle", bass: [0], drums: [], texture: "waves" },
  cold: { root: 246.94, scale: [0, 2, 3, 7, 8], chords: [0, 3, 0, 4], tempo: 50, density: 0.25, lead: "sine", pad: "sine", bass: [], drums: [], texture: "wind" },
  fire: { root: 146.83, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 1, 0, 5], tempo: 84, density: 0.45, lead: "sawtooth", pad: "triangle", bass: [0, 3, 6], drums: [0], texture: "crackle" },
  dark: { root: 138.59, scale: [0, 1, 3, 7, 8], chords: [0, 1, 0, 4], tempo: 48, density: 0.2, lead: "sine", pad: "sawtooth", bass: [0], drums: [], texture: "drips" },
  combat: { root: 164.81, scale: [0, 3, 5, 7, 10], chords: [0, 3, 4, 1], tempo: 128, density: 0.5, lead: "sawtooth", pad: "sawtooth", bass: [0, 1, 2, 3, 4, 5, 6, 7], drums: [0, 3, 4], snare: [2, 6], texture: null }
};
export const MUSIC_MOODS = Object.keys(MOOD_MUSIC);
export const STEPS = 8; // eighth notes in a bar of 4/4

export const musicFor = mood => MOOD_MUSIC[mood] ?? null;

// A repeatable random number source (mulberry32), so a test can check a bar.
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The frequency of a scale degree; degrees past the scale wrap into the next
// octave (and below zero into the one under).
export function noteFreq(score, degree, octave = 0) {
  const size = score.scale.length;
  const wrapped = ((degree % size) + size) % size;
  const shift = Math.floor(degree / size) + octave;
  return score.root * 2 ** ((score.scale[wrapped] + 12 * shift) / 12);
}

export const barSeconds = score => (60 / score.tempo) * 4;

// One bar: the chord (three notes, a pad), the bass and drum steps, and a
// melody that stays near the chord and moves mostly by step.
export function barFor(score, bar = 0, random = Math.random) {
  const degree = score.chords[((bar % score.chords.length) + score.chords.length) % score.chords.length];
  const chord = [degree, degree + 2, degree + 4].map(d => noteFreq(score, d, -1));
  const bass = score.bass.map(step => ({ step, freq: noteFreq(score, degree, -2) }));
  const notes = [];
  let at = degree + 2;
  for (let step = 0; step < STEPS; step++) {
    // The downbeat is twice as likely to sound, so the tune keeps its footing.
    const chance = step === 0 ? Math.min(1, score.density * 2) : score.density;
    if (random() >= chance) continue;
    at += Math.round((random() - 0.5) * 4);
    at = Math.max(degree - 1, Math.min(degree + score.scale.length + 2, at));
    const length = random() < 0.3 ? 2 : 1;
    notes.push({ step, freq: noteFreq(score, at), steps: length });
    step += length - 1;
  }
  return { degree, chord, bass, notes, drums: [...score.drums], snare: [...(score.snare ?? [])] };
}

// The player. options.ducked() is asked every tick: while it says true (the
// DM's update is being read aloud) the music drops low.
export function createMusic(context, { volume = 0.5, ducked = () => false, random = Math.random } = {}) {
  const ctx = context;
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  // A soft echo, for a sense of space. Each mood has its own, inside its bus,
  // so a fade takes the echoes (and any echoed note still booked) with it.
  const withEcho = bus => {
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.33;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.25;
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    echo.connect(feedback).connect(echo);
    echo.connect(wet).connect(bus);
    bus.echo = echo;
    return bus;
  };
  let noise = null;
  const noiseBuffer = () => {
    if (noise) return noise;
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    return noise;
  };
  let current = null; // { mood, score, bus, bar, next, loops }
  let timer = null;
  let isDucked = false;

  const voice = (bus, { type, freq, at, length, level, attack = 0.02, cutoff = 0, echoed = false }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    let out = osc;
    if (cutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = cutoff;
      out = osc.connect(filter);
    }
    out.connect(gain).connect(bus);
    if (echoed && bus.echo) gain.connect(bus.echo);
    osc.start(at);
    osc.stop(at + length + 0.05);
  };
  const burst = (bus, { at, length, level, type = "highpass", freq = 1000, q = 1 }) => {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(bus);
    source.start(at, random());
    source.stop(at + length + 0.05);
  };
  const kick = (bus, at) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(130, at);
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.18);
    gain.gain.setValueAtTime(0.35, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + 0.35);
  };
  // A texture that runs under the whole mood (wind, waves): noise through a
  // filter, slowly swelling.
  const loop = (bus, { type, freq, q, level, swell }) => {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer();
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = swell;
    depth.gain.value = level * 0.8;
    lfo.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(bus);
    source.start();
    lfo.start();
    return [source, lfo];
  };
  // Little sounds dotted through a bar (embers popping, birds, drips).
  const textureBar = (bus, texture, start, length) => {
    if (texture === "crackle") {
      for (let i = 0; i < 6; i++) if (random() < 0.6) burst(bus, { at: start + random() * length, length: 0.03, level: 0.08 + random() * 0.08, freq: 2500 });
    } else if (texture === "birds") {
      if (random() < 0.5) {
        const at = start + random() * length * 0.8;
        for (let chirp = 0; chirp < 2 + Math.floor(random() * 3); chirp++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = at + chirp * 0.12;
          const top = 2600 + random() * 1400;
          osc.frequency.setValueAtTime(top, t);
          osc.frequency.exponentialRampToValueAtTime(top * 0.7, t + 0.08);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(0.03, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
          osc.connect(gain).connect(bus);
          osc.start(t);
          osc.stop(t + 0.12);
        }
      }
    } else if (texture === "drips") {
      if (random() < 0.6) voice(bus, { type: "sine", freq: 1200 + random() * 900, at: start + random() * length, length: 0.25, level: 0.05, attack: 0.005, echoed: true });
    }
  };

  function schedule(entry, start) {
    const { score, bus } = entry;
    const bar = barFor(score, entry.bar++, random);
    const length = barSeconds(score);
    const step = length / STEPS;
    for (const freq of bar.chord) voice(bus, { type: score.pad, freq, at: start, length: length + 0.6, level: 0.035, attack: Math.min(1.2, length / 3), cutoff: 900 });
    for (const { step: s, freq } of bar.bass) voice(bus, { type: "triangle", freq, at: start + s * step, length: step * 0.95, level: 0.09, attack: 0.01 });
    for (const { step: s, freq, steps } of bar.notes) voice(bus, { type: score.lead, freq, at: start + s * step, length: step * steps * 1.4, level: score.lead === "sawtooth" ? 0.03 : 0.06, cutoff: score.lead === "sawtooth" ? 1800 : 0, echoed: true });
    for (const s of bar.drums) kick(bus, start + s * step);
    for (const s of bar.snare) burst(bus, { at: start + s * step, length: 0.12, level: 0.12, freq: 1800 });
    textureBar(bus, score.texture, start, length);
    return length;
  }

  function tick() {
    if (!current) return;
    const want = ducked() ? 0.3 : 1;
    if (want !== (isDucked ? 0.3 : 1)) {
      isDucked = want !== 1;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(volume * want, ctx.currentTime, 0.4);
    }
    // Bars are booked a little ahead, so a busy page never leaves a gap. After
    // a long pause (a hidden tab), the bars it missed are skipped, not piled up.
    if (current.next < ctx.currentTime) {
      const bar = barSeconds(current.score);
      current.next += Math.ceil((ctx.currentTime - current.next) / bar) * bar;
    }
    while (current.next < ctx.currentTime + 1.5) current.next += schedule(current, current.next);
  }

  function fadeOut(entry) {
    if (!entry) return;
    const now = ctx.currentTime;
    entry.bus.gain.cancelScheduledValues(now);
    entry.bus.gain.setValueAtTime(entry.bus.gain.value, now);
    entry.bus.gain.linearRampToValueAtTime(0, now + 2.5);
    setTimeout(() => {
      for (const node of entry.loops) { try { node.stop(); } catch {} }
      entry.bus.disconnect();
    }, 3000);
  }

  return {
    get mood() { return current?.mood ?? null; },
    // Crossfades into the mood's music; null (or a mood without music) fades it out.
    setMood(mood) {
      const score = musicFor(mood);
      if ((current?.mood ?? null) === (score ? mood : null)) return;
      fadeOut(current);
      current = null;
      if (!score) { clearInterval(timer); timer = null; return; }
      const bus = withEcho(ctx.createGain());
      const now = ctx.currentTime;
      bus.gain.setValueAtTime(0, now);
      bus.gain.linearRampToValueAtTime(1, now + 2.5);
      bus.connect(master);
      const loops = score.texture === "wind" ? loop(bus, { type: "bandpass", freq: 500, q: 0.7, level: 0.05, swell: 0.08 })
        : score.texture === "waves" ? loop(bus, { type: "lowpass", freq: 600, q: 0.5, level: 0.07, swell: 0.12 }) : [];
      current = { mood, score, bus, bar: 0, next: now + 0.05, loops };
      tick();
      timer ??= setInterval(tick, 250);
    },
    stop() { this.setMood(null); }
  };
}
