// 🎨 Painted places: the landscape behind the story on the TV, and across the
// top of the scene on each phone. Original art drawn here from shapes, as SVG
// layers far to near (sky, distance, middle, foreground), so it needs no
// picture files, no network and no Claude call. The place comes from the
// story's own words (placeFromText); the hour from the journal's sky.
// Pure strings (no DOM), so tests can check them; app.js puts them on screen.

export const BACKDROPS = {
  mountains: "Mountain pass", forest: "Forest", plains: "Open road", town: "Town", tavern: "Tavern", castle: "Castle", hall: "Great hall",
  ruins: "Ruins", dungeon: "Dungeon", cave: "Cave", sea: "Open water", swamp: "Swamp", desert: "Desert"
};
const INSIDE = new Set(["tavern", "hall", "dungeon", "cave"]);
export const isInside = kind => INSIDE.has(kind);

const W = 1920, H = 1080;
// A small seeded generator: the same place always looks the same, on every screen.
function dice(seed) {
  let a = 2166136261;
  for (const char of String(seed)) a = Math.imul(a ^ char.codePointAt(0), 16777619) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n = value => Math.round(value * 10) / 10;
const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
const mix = (a, b, t) => "#" + rgb(a).map((value, at) => Math.round(value + (rgb(b)[at] - value) * t).toString(16).padStart(2, "0")).join("");

// top, mid and low of the sky; the haze far things fade into; the near dark; the light.
const HOURS = {
  night: { top: "#040713", mid: "#0c1732", low: "#2c4270", haze: "#2a3f69", near: "#03050b", light: "#cfe0ff", orb: [1430, 215, 62] },
  dusk: { top: "#130b26", mid: "#4b2145", low: "#d0633c", haze: "#7c3a48", near: "#0b0509", light: "#ffc27a", orb: [1330, 610, 92] },
  dawn: { top: "#141a38", mid: "#5c4a72", low: "#eba27f", haze: "#7b6484", near: "#0a0a16", light: "#ffe0b8", orb: [560, 600, 84] },
  day: { top: "#1c3a5c", mid: "#47718f", low: "#a9c3c4", haze: "#6c8f9c", near: "#0b1a20", light: "#fff6dc", orb: [1400, 200, 70] }
};
const TINTS = { swamp: ["#1d4a3c", 0.45], forest: ["#1c4a44", 0.28], desert: ["#b8703a", 0.3], sea: ["#1b5670", 0.3], mountains: ["#4f74a8", 0.2] };

function ridge(roll, base, height, rough = 0.55, steps = 7) {
  let points = [base - roll() * height, base - roll() * height * 0.6];
  let spread = height;
  for (let step = 0; step < steps; step++) {
    const next = [];
    for (let at = 0; at < points.length - 1; at++) next.push(points[at], (points[at] + points[at + 1]) / 2 + (roll() - 0.5) * spread);
    next.push(points.at(-1));
    points = next;
    spread *= rough;
  }
  const width = (W + 240) / (points.length - 1);
  return points.map((y, at) => [at * width - 120, Math.min(base + 60, y)]);
}
const land = (points, fill, extra = "") => `<path d="M-120 ${H + 40}L${points.map(([x, y]) => n(x) + " " + n(y)).join("L")}L${W + 120} ${H + 40}Z" fill="${fill}"${extra}/>`;
const heightAt = (points, x) => { const at = points.findIndex(point => point[0] >= x); return at < 1 ? points[Math.max(0, at)][1] : points[at - 1][1] + (points[at][1] - points[at - 1][1]) * (x - points[at - 1][0]) / (points[at][0] - points[at - 1][0]); };
const smooth = (roll, base, height, waves = 2.5) => { const a = roll() * 6, b = roll() * 6; return Array.from({ length: 61 }, (_, at) => { const x = at * (W + 240) / 60 - 120; return [x, base - height * (0.5 + 0.35 * Math.sin(x / W * waves * Math.PI + a) + 0.15 * Math.sin(x / W * waves * 2.7 * Math.PI + b))]; }); };

const glow = (x, y, r, color, strength = 0.8) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#g${color.slice(1)})" opacity="${strength}"/>`;
const glowDef = color => `<radialGradient id="g${color.slice(1)}"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset=".25" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const mist = (y, height, strength) => `<rect x="-120" y="${n(y)}" width="${W + 240}" height="${n(height)}" fill="url(#mist)" opacity="${strength}"/>`;
const FLAME = "#ffa544", CANDLE = "#ffd48a";
const wrap = (body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
const mistDef = color => `<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".55" stop-color="${color}" stop-opacity="1"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;

function skyLayer(roll, hour, tone) {
  const [x, y, r] = hour.orb;
  const stars = hour === HOURS.night || hour === HOURS.dusk ? Array.from({ length: hour === HOURS.night ? 170 : 45 }, () => { const sy = roll() * roll() * 620; return `<circle cx="${n(roll() * W)}" cy="${n(sy)}" r="${n(0.5 + roll() * 1.5)}" fill="#fff" opacity="${n(0.25 + roll() * 0.7)}"/>`; }).join("") : "";
  const clouds = Array.from({ length: 9 }, () => `<ellipse cx="${n(roll() * W)}" cy="${n(180 + roll() * 420)}" rx="${n(180 + roll() * 380)}" ry="${n(8 + roll() * 26)}" fill="${tone.low}" opacity="${n(0.05 + roll() * 0.13)}" filter="url(#soft)"/>`).join("");
  const crescent = hour === HOURS.night ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#eef4ff"/><g fill="#b9c8e6" opacity=".5"><circle cx="${x - 18}" cy="${y - 12}" r="13"/><circle cx="${x + 16}" cy="${y + 20}" r="9"/><circle cx="${x + 24}" cy="${y - 20}" r="6"/></g>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${hour.light}" opacity=".92"/>`;
  return wrap(`<rect x="-120" width="${W + 240}" height="${H}" fill="url(#sky)"/>${stars}${glow(x, y, r * 6.5, hour.light, 0.55)}${crescent}${clouds}`,
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone.top}"/><stop offset=".42" stop-color="${tone.mid}"/><stop offset=".78" stop-color="${tone.low}"/><stop offset="1" stop-color="${tone.haze}"/></linearGradient>${glowDef(hour.light)}<filter id="soft" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="18 7"/></filter>`);
}

// ── Things that stand on the land ──
function pine(x, y, h, roll) {
  const w = h * (0.2 + roll() * 0.06), tiers = 6 + Math.floor(roll() * 3);
  const left = [], right = [];
  for (let at = 0; at <= tiers; at++) {
    const t = at / tiers, half = w * (0.12 + 0.88 * t);
    if (at) { left.push([x - half, y - h + h * t * 0.94]); right.push([x + half * (0.9 + roll() * 0.2), y - h + h * t * 0.94 + roll() * 4]); }
    left.push([x - half * 0.42, y - h + h * (t * 0.94) - (at ? h * 0.012 : 0)]); right.push([x + half * 0.42, y - h + h * (t * 0.94) - (at ? h * 0.012 : 0)]);
  }
  const line = list => list.map(([px, py]) => n(px) + " " + n(py)).join("L");
  return `M${n(x)} ${n(y - h * 1.04)}L${line(right)}L${n(x + w * 0.09)} ${n(y - h * 0.05)}V${n(y + 14)}H${n(x - w * 0.09)}V${n(y - h * 0.05)}L${line(left.reverse())}Z`;
}
const pines = (roll, points, gap, low, high) => { let d = ""; for (let x = -80; x < W + 80; x += gap * (0.5 + roll())) { const h = low + roll() * (high - low); d += pine(x, heightAt(points, x) + 6 + h * 0.06, h, roll); } return d; };
function branches(x, y, length, angle, width, roll, depth = 0) {
  const x2 = x + Math.cos(angle) * length, y2 = y + Math.sin(angle) * length;
  let out = `<path d="M${n(x)} ${n(y)}Q${n((x + x2) / 2 + (roll() - 0.5) * length * 0.35)} ${n((y + y2) / 2)} ${n(x2)} ${n(y2)}" stroke-width="${n(width)}"/>`;
  if (depth < 5) for (let at = 0; at < (depth < 1 ? 3 : 2); at++) out += branches(x2, y2, length * (0.58 + roll() * 0.22), angle + (roll() - 0.5) * 1.9, Math.max(1.4, width * 0.6), roll, depth + 1);
  return out;
}
const bareTree = (x, y, size, color, roll) => `<g fill="none" stroke="${color}" stroke-linecap="round">${branches(x, y, size, -Math.PI / 2 + (roll() - 0.5) * 0.35, size * 0.17, roll)}</g>`;
function house(x, y, w, h, roll, lit) {
  const roof = h * (0.45 + roll() * 0.35), lean = w * 0.09;
  let d = `M${n(x)} ${n(y + 40)}V${n(y - h)}L${n(x - lean)} ${n(y - h + 4)}L${n(x + w / 2)} ${n(y - h - roof)}L${n(x + w + lean)} ${n(y - h + 4)}L${n(x + w)} ${n(y - h)}V${n(y + 40)}Z`;
  if (roll() > 0.35) { const cx = x + w * (0.62 + roll() * 0.18); d += `M${n(cx)} ${n(y - h)}V${n(y - h - roof * 0.95)}H${n(cx + w * 0.1)}V${n(y - h)}Z`; }
  let windows = "";
  if (lit) for (let row = 0; row < Math.max(1, Math.floor(h / 62)); row++) for (let at = 0; at < Math.max(1, Math.floor(w / 46)); at++) if (roll() < lit) {
    const wx = x + w * (at + 0.5) / Math.max(1, Math.floor(w / 46)) - 7, wy = y - h + 18 + row * 56;
    windows += `<rect x="${n(wx)}" y="${n(wy)}" width="14" height="21" rx="2" fill="${CANDLE}" opacity="${n(0.65 + roll() * 0.35)}"/>${glow(wx + 7, wy + 10, 44, FLAME, 0.35)}`;
  }
  return { d, windows };
}
function tower(x, y, w, h, roll, spire) {
  const top = y - h, c = w / 7;
  let d = `M${n(x)} ${n(y + 60)}V${n(top)}H${n(x - w * 0.1)}V${n(top - w * 0.24)}`;
  for (let at = 0; at < 4; at++) d += `h${n(c * 1.2)}v${n(w * 0.12)}h${n(at < 3 ? c * 0.8 : 0)}v${n(-w * 0.12)}`;
  d += `H${n(x + w * 1.1)}V${n(top)}H${n(x + w)}V${n(y + 60)}Z`;
  if (spire) d += `M${n(x - w * 0.06)} ${n(top - w * 0.12)}L${n(x + w / 2)} ${n(top - w * (1.7 + roll() * 0.7))}L${n(x + w * 1.06)} ${n(top - w * 0.12)}Z`;
  return d;
}
const slit = (x, y, w = 10, h = 26) => `<path d="M${n(x)} ${n(y + h)}V${n(y + w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${n(y + h)}Z" fill="${CANDLE}"/>${glow(x + w / 2, y + h / 2, 48, FLAME, 0.4)}`;
// A pointed arch, as a hole or a shape.
const arch = (x, y, w, h) => `M${n(x)} ${n(y)}V${n(y - h * 0.58)}Q${n(x)} ${n(y - h * 0.86)} ${n(x + w / 2)} ${n(y - h)}Q${n(x + w)} ${n(y - h * 0.86)} ${n(x + w)} ${n(y - h * 0.58)}V${n(y)}Z`;
const torch = (x, y, s = 1) => `${glow(x, y - 26 * s, 330 * s, FLAME, 0.75)}<path d="M${n(x - 9 * s)} ${n(y)}h${n(18 * s)}l${n(-5 * s)} ${n(62 * s)}h${n(-8 * s)}Z" fill="#1a0f08"/><path d="M${n(x)} ${n(y - 62 * s)}C${n(x + 26 * s)} ${n(y - 26 * s)} ${n(x + 17 * s)} ${n(y)} ${n(x)} ${n(y + 2 * s)}C${n(x - 17 * s)} ${n(y)} ${n(x - 24 * s)} ${n(y - 22 * s)} ${n(x)} ${n(y - 62 * s)}Z" fill="${FLAME}"/><path d="M${n(x)} ${n(y - 36 * s)}C${n(x + 12 * s)} ${n(y - 16 * s)} ${n(x + 9 * s)} ${n(y)} ${n(x)} ${n(y)}C${n(x - 9 * s)} ${n(y)} ${n(x - 12 * s)} ${n(y - 14 * s)} ${n(x)} ${n(y - 36 * s)}Z" fill="#fff0c0"/>`;
const candle = (x, y, h = 34) => `${glow(x, y - h - 10, 130, CANDLE, 0.7)}<rect x="${n(x - 6)}" y="${n(y - h)}" width="12" height="${h}" rx="2" fill="#cdb489"/><path d="M${n(x)} ${n(y - h - 22)}q8 14 0 20q-8-6 0-20Z" fill="#fff0c0"/>`;
function rubble(roll, y, color, count = 26) {
  let d = "";
  for (let at = 0; at < count; at++) { const x = roll() * W, s = 14 + roll() * 46, by = y + roll() * 60; d += `M${n(x - s)} ${n(by)}L${n(x - s * 0.55)} ${n(by - s * (0.4 + roll() * 0.4))}L${n(x + s * 0.3)} ${n(by - s * (0.5 + roll() * 0.4))}L${n(x + s)} ${n(by)}Z`; }
  return `<path d="${d}" fill="${color}"/>`;
}
// Jagged rock hanging from the top (dir 1) or rising from the floor (dir -1).
function teeth(roll, edge, dir, low, high, gap) {
  let d = `M-140 ${dir > 0 ? -40 : H + 40}L-140 ${n(edge)}`;
  for (let x = -120; x < W + 140;) { const w = gap * (0.45 + roll() * 0.9), side = Math.abs((x + w / 2) - W / 2) / (W / 2), h = (low + roll() * (high - low)) * (0.35 + side * side * 1.25); d += `Q${n(x + w * 0.38)} ${n(edge + dir * h * 0.25)} ${n(x + w * (0.42 + roll() * 0.16))} ${n(edge + dir * h)}Q${n(x + w * 0.64)} ${n(edge + dir * h * 0.2)} ${n(x + w)} ${n(edge + (roll() - 0.5) * 22)}`; x += w; }
  return d + `L${W + 160} ${dir > 0 ? -40 : H + 40}Z`;
}

// ── The places ── each answers the layers in front of the sky, far to near.
const OUTSIDE = {
  mountains(roll, shade) {
    // Three great peaks over the ridge line, so it never reads as hills.
    const far = ridge(roll, 660, 200, 0.6).map(([x, y]) => [x, y]), mid = ridge(roll, 800, 260), near = ridge(roll, 950, 170);
    const peaks = [[340 + roll() * 200, 250 + roll() * 90, 620], [980 + roll() * 160, 330 + roll() * 90, 520], [1600 + roll() * 160, 230 + roll() * 110, 660]];
    for (const point of far) for (const [px, py, reach] of peaks) { const near = Math.abs(point[0] - px) / reach; if (near < 1) point[1] = Math.min(point[1], py + near * (690 - py) * (0.86 + 0.2 * near) + Math.sin(point[0] * 0.071) * 16 + Math.sin(point[0] * 0.023) * 22 * near + (roll() - 0.5) * 16); }
    const snow = points => { let d = ""; for (let at = 2; at < points.length - 2; at++) { const [x, y] = points[at]; if (y < points[at - 1][1] && y < points[at + 1][1] && y < 520) { const drop = 34 + roll() * 60; d += `M${n(x)} ${n(y)}L${n(x + drop * 0.62)} ${n(heightAt(points, x + drop * 0.62) + 3)}L${n(x + drop * 0.3)} ${n(y + drop * 0.62)}L${n(x + 2)} ${n(y + drop * 1.05)}L${n(x - drop * 0.26)} ${n(y + drop * 0.55)}L${n(x - drop * 0.55)} ${n(heightAt(points, x - drop * 0.55) + 3)}Z`; } } return d; };
    return [
      land(far, shade(0.12)) + `<path d="${snow(far)}" fill="#e8f0ff" opacity=".42"/>` + mist(470, 300, 0.5),
      land(mid, shade(0.42)) + `<path d="${pines(roll, mid, 26, 26, 54)}" fill="${shade(0.5)}"/>` + mist(690, 260, 0.42),
      land(near, shade(0.9)) + `<path d="${pines(roll, near, 74, 120, 300)}" fill="${shade(1)}"/>`
    ];
  },
  forest(roll, shade) {
    const far = smooth(roll, 660, 90), mid = smooth(roll, 800, 80), near = smooth(roll, 990, 50);
    const trunks = [-10, 170, 1690, 1850].map((x, at) => { const w = 62 + roll() * 50; return `<path d="M${n(x - w * 0.8)} ${H + 20}Q${n(x - w * 0.42)} 900 ${n(x - w * 0.5)} 500L${n(x - w * 0.4)} -40H${n(x + w * 0.4)}L${n(x + w * 0.5)} 520Q${n(x + w * 0.45)} 900 ${n(x + w * 0.95)} ${H + 20}Z"/><path d="M${n(x + (at < 2 ? w * 0.3 : -w * 0.3))} ${260 + at * 40}q${at < 2 ? 90 : -90} -40 ${at < 2 ? 210 : -210} -190" fill="none" stroke="${shade(1)}" stroke-width="20" stroke-linecap="round"/>`; }).join("");
    return [
      land(far, shade(0.16)) + `<path d="${pines(roll, far, 24, 90, 190)}" fill="${shade(0.16)}"/>` + mist(520, 320, 0.55),
      land(mid, shade(0.45)) + `<path d="${pines(roll, mid, 44, 190, 380)}" fill="${shade(0.45)}"/>` + mist(720, 280, 0.4),
      `<g fill="${shade(1)}">${trunks}</g>` + land(near, shade(1)) + `<path d="${Array.from({ length: 90 }, () => { const x = roll() * W, h = 30 + roll() * 60; return `M${n(x - 5)} ${n(1030)}Q${n(x)} ${n(1000 - h * 0.4)} ${n(x + (roll() - 0.5) * 40)} ${n(1005 - h)}Q${n(x + 6)} ${n(1000 - h * 0.3)} ${n(x + 7)} 1030Z`; }).join("")}" fill="${shade(1)}"/>`
    ];
  },
  plains(roll, shade) {
    const far = ridge(roll, 660, 120, 0.5), mid = smooth(roll, 800, 130, 1.6), near = smooth(roll, 980, 110, 1.3);
    const x = 1500, y = heightAt(near, x);
    return [
      land(far, shade(0.12)) + mist(560, 220, 0.5),
      land(mid, shade(0.42)) + `<path d="${pines(roll, mid, 190, 30, 90)}" fill="${shade(0.5)}"/><path d="M960 ${n(heightAt(mid, 960) + 6)}C1010 ${n(heightAt(mid, 960) + 70)} 830 ${n(heightAt(mid, 960) + 100)} 760 1000H1010C1040 900 1080 ${n(heightAt(mid, 960) + 90)} 974 ${n(heightAt(mid, 960) + 6)}Z" fill="${shade(0.18)}" opacity=".55"/>` + mist(760, 200, 0.32),
      land(near, shade(0.95)) + bareTree(x, y + 14, 96, shade(1), roll) + `<path d="M330 ${n(heightAt(near, 330) + 20)}v-190h12v190ZM300 ${n(heightAt(near, 330) - 150)}h86l22 15l-22 15h-86ZM366 ${n(heightAt(near, 330) - 108)}h-80l-20 13l20 13h80Z" fill="${shade(1)}"/>`
    ];
  },
  town(roll, shade) {
    const street = (y, low, high, gap, lit) => { let d = "", windows = ""; for (let x = -100; x < W + 80;) { const w = gap * (0.7 + roll() * 0.7), h = low + roll() * (high - low), one = house(x, y, w, h, roll, lit); d += one.d; windows += one.windows; x += w * (0.86 + roll() * 0.3); } return [d, windows]; };
    const [a, aw] = street(690, 60, 150, 76, 0.4), [b, bw] = street(850, 90, 210, 130, 0.5), [c, cw] = street(1060, 60, 190, 230, 0.55);
    return [
      `<path d="${tower(1180, 690, 74, 250, roll, true)}${tower(620, 690, 56, 180, roll, true)}${a}" fill="${shade(0.2)}"/>${slit(1210, 480)}${aw}` + mist(560, 260, 0.45),
      `<path d="${b}" fill="${shade(0.55)}"/>${bw}` + mist(740, 220, 0.3),
      `<path d="${c}M-100 1010H2020V1100H-100Z" fill="${shade(1)}"/>${cw}`
    ];
  },
  castle(roll, shade) {
    const far = ridge(roll, 700, 330), hill = smooth(roll, 830, 90, 1.2), near = ridge(roll, 1000, 120);
    const base = 800;
    const walls = `M620 ${base + 60}V${base - 120}H1300V${base + 60}Z` + Array.from({ length: 17 }, (_, at) => `M${622 + at * 40} ${base - 118}v-20h22v20Z`).join("");
    const keep = [[690, 72, 250, true], [1170, 76, 290, true], [850, 108, 350, false], [990, 86, 460, true], [590, 58, 190, false], [1280, 60, 200, true]].map(([x, w, h, spire]) => tower(x, base, w, h, roll, spire)).join("");
    return [
      land(far, shade(0.1)) + mist(520, 280, 0.45),
      `<path d="${walls}${keep}M640 850H1290V960H640Z" fill="${shade(0.42)}"/>` + land(hill, shade(0.5)) + [[720, 610], [1200, 570], [895, 520], [925, 600], [1027, 420], [1027, 520], [612, 660], [1304, 650]].map(([x, y]) => slit(x, y)).join("") + mist(730, 220, 0.42),
      land(near, shade(0.95)) + `<path d="${pines(roll, near, 86, 90, 220)}" fill="${shade(1)}"/>`
    ];
  },
  ruins(roll, shade) {
    const far = ridge(roll, 700, 260), mid = smooth(roll, 850, 50), near = smooth(roll, 1010, 40);
    const wall = (x, y, count, w, h) => { let d = `M${x - 24} ${y + 60}V${n(y - h * (0.7 + roll() * 0.3))}`; for (let at = 0; at < count * 3; at++) d += `L${n(x + at * w * 1.3 / 3 + roll() * 20)} ${n(y - h * (0.86 + roll() * 0.5))}`; d += `L${n(x + count * w * 1.3 + 10)} ${n(y - h * (0.4 + roll() * 0.5))}V${y + 60}Z`; for (let at = 0; at < count; at++) d += arch(x + at * w * 1.3 + 8, y + 30, w * 0.92, h * 0.92); return d; };
    return [
      land(far, shade(0.1)) + `<path fill-rule="evenodd" d="${wall(980, 700, 4, 74, 180)}" fill="${shade(0.24)}"/>` + mist(560, 280, 0.5),
      land(mid, shade(0.5)) + `<path fill-rule="evenodd" d="${wall(180, 850, 3, 138, 360)}${wall(1290, 860, 3, 150, 420)}" fill="${shade(0.5)}"/>` + mist(730, 240, 0.4),
      land(near, shade(0.95)) + `<path d="M150 1040V560l26-22l18 30l34-26l30 40V1040ZM120 1040v-46h170v46ZM1650 1040V690l40-34l22 26l26-10l14 30V1040ZM1620 1040v-46h166v46Z" fill="${shade(1)}"/>` + rubble(roll, 1010, shade(1)) + bareTree(1500, 1010, 62, shade(1), roll)
    ];
  },
  sea(roll, shade, tone, hour) {
    const water = 640, x0 = hour.orb[0];
    const path = Array.from({ length: 70 }, (_, at) => { const y = water + 6 + at * at * 0.09, w = 16 + at * 3.4 * roll() + 10; return `<rect x="${n(x0 - w / 2 + (roll() - 0.5) * (30 + at * 2))}" y="${n(y)}" width="${n(w)}" height="${n(1.5 + at * 0.05)}" rx="2" fill="${hour.light}" opacity="${n(0.55 - at * 0.006)}"/>`; }).join("");
    const waves = (y, size, fill) => { let d = `M-140 ${H + 40}V${y}`; for (let x = -140; x < W + 160; x += size) d += `q${n(size * 0.3)} ${n(-size * (0.1 + roll() * 0.13))} ${n(size * 0.55)} 0t${n(size * 0.45)} 0`; return `<path d="${d}V${H + 40}Z" fill="${fill}"/>`; };
    const s = shade(0.85), sx = 640, sy = 742;
    const ship = `<g fill="${s}"><path d="M${sx - 190} ${sy - 46}Q${sx - 150} ${sy + 34} ${sx - 90} ${sy + 38}H${sx + 120}Q${sx + 190} ${sy + 12} ${sx + 236} ${sy - 74}L${sx + 150} ${sy - 40}H${sx - 110}L${sx - 128} ${sy - 74}H${sx - 200}Z"/><path d="M${sx - 78} ${sy - 40}V${sy - 330}h8V${sy - 40}ZM${sx + 58} ${sy - 40}V${sy - 370}h9V${sy - 40}ZM${sx + 230} ${sy - 76}l90 -62l3 5l-88 66Z"/><path d="M${sx - 140} ${sy - 300}h132q26 90 -6 178h-128q34 -86 2 -178ZM${sx - 8} ${sy - 340}h140q30 100 -4 214h-136q38 -104 0 -214ZM${sx + 74} ${sy - 330}L${sx + 300} ${sy - 128}Q${sx + 180} ${sy - 130} ${sx + 92} ${sy - 96}Z" opacity=".93"/><path d="M${sx + 66} ${sy - 370}h46l-14 12l14 12h-46Z"/></g>${slit(sx - 178, sy - 62, 9, 16)}${slit(sx - 156, sy - 62, 9, 16)}`;
    return [
      land(ridge(roll, water + 4, 110, 0.5).map(([x, y]) => [x, x > 900 ? y : Math.max(y, water + 2)]), shade(0.12)) + `<rect x="-120" y="${water}" width="${W + 240}" height="500" fill="${shade(0.3)}"/>${path}` + mist(560, 160, 0.5),
      ship + waves(770, 150, shade(0.55)) + mist(730, 140, 0.25),
      waves(880, 230, shade(0.78)) + waves(985, 320, shade(1))
    ];
  },
  swamp(roll, shade) {
    const far = smooth(roll, 700, 60), mid = smooth(roll, 850, 30), near = smooth(roll, 1010, 36);
    const reeds = Array.from({ length: 80 }, () => { const x = roll() * W, h = 60 + roll() * 150, lean = (roll() - 0.5) * 50; return `<path d="M${n(x)} 1070Q${n(x + lean * 0.2)} ${n(1030 - h * 0.5)} ${n(x + lean)} ${n(1030 - h)}" stroke-width="${n(3 + roll() * 3)}"/>${roll() > 0.6 ? `<path d="M${n(x + lean)} ${n(1034 - h)}l${n(lean * 0.12)} -34" stroke-width="11"/>` : ""}`; }).join("");
    const lights = Array.from({ length: 9 }, () => { const x = roll() * W, y = 620 + roll() * 260; return glow(x, y, 46, "#9dffb0", 0.7) + `<circle cx="${n(x)}" cy="${n(y)}" r="3.4" fill="#eaffea"/>`; }).join("");
    return [
      land(far, shade(0.14)) + `<path d="${pines(roll, far, 40, 60, 170)}" fill="${shade(0.14)}"/>` + mist(540, 340, 0.65),
      land(mid, shade(0.5)) + [260, 700, 1180, 1610].map(x => bareTree(x + roll() * 80, 870, 70 + roll() * 40, shade(0.5), roll)).join("") + lights + mist(740, 260, 0.5),
      land(near, shade(1)) + bareTree(110, 1040, 170, shade(1), roll) + bareTree(1810, 1040, 180, shade(1), roll) + `<g fill="none" stroke="${shade(1)}" stroke-linecap="round">${reeds}</g>`
    ];
  },
  desert(roll, shade) {
    const mesa = (x, y, w, h) => `M${x} ${y}l${n(w * 0.1)} ${n(-h * 0.45)}l${n(w * 0.05)} 0l${n(w * 0.05)} ${n(-h * 0.55)}h${n(w * 0.6)}l${n(w * 0.05)} ${n(h * 0.5)}h${n(w * 0.05)}l${n(w * 0.1)} ${n(h * 0.5)}Z`;
    const dune = (y, h, fill, light) => { const d = smooth(roll, y, h, 1.7); return land(d, fill) + `<path d="M${d.map(([x, dy]) => n(x) + " " + n(dy)).join("L")}" fill="none" stroke="${light}" stroke-width="3" opacity=".35"/>`; };
    return [
      `<path d="${mesa(220, 680, 330, 170)}${mesa(1320, 690, 420, 230)}${mesa(620, 684, 190, 90)}" fill="${shade(0.18)}"/><path d="M880 690L1010 520L1140 690Z" fill="${shade(0.24)}"/><path d="M1010 520L1140 690H1052Z" fill="${shade(0.4)}"/>` + mist(570, 200, 0.45),
      dune(810, 110, shade(0.4), shade(0)) + mist(740, 160, 0.22),
      dune(900, 100, shade(0.68), shade(0.1)) + dune(1030, 90, shade(1), shade(0.3)) + `<path d="M300 1010V840q0 -16 13 -16t13 16v170ZM262 930v-46q0 -10 9 -10t9 10v34h22v18h-30q-10 0 -10 -6ZM364 905v-40q0 -10 -9 -10t-9 10v28h-22v18h30q10 0 10 -6Z" fill="${shade(1)}"/>`
    ];
  }
};
// Inside: a back wall in place of the sky.
const ROOMS = {
  tavern(roll) {
    const beams = `<path d="M-120 -20H2040V84H-120ZM250 84L330 -20H410L330 84V1000H250ZM1590 84V1000H1670V84L1590 -20H1510Z"/><path d="M330 200L470 84H540L330 270ZM1590 200L1450 84H1380L1590 270Z"/>`;
    const shelf = y => `<rect x="820" y="${y}" width="560" height="12" fill="#1c0f08"/>` + Array.from({ length: 15 }, (_, at) => { const h = 34 + roll() * 34, x = 836 + at * 36, c = ["#5a2a1a", "#3d4a2a", "#6b4a1e", "#2f3f4a"][Math.floor(roll() * 4)]; return `<path d="M${n(x)} ${y}v${n(-h * 0.62)}q0 -7 6 -8v${n(-h * 0.3)}h8v${n(h * 0.3)}q6 1 6 8v${n(h * 0.62)}Z" fill="${c}"/><rect x="${n(x + 3)}" y="${n(y - h * 0.5)}" width="3" height="${n(h * 0.35)}" fill="#ffd9a0" opacity=".4"/>`; }).join("");
    const lantern = (x, y) => `<path d="M${x - 1.5} 60h3V${y - 40}h-3Z" fill="#120904"/>${glow(x, y, 250, FLAME, 0.6)}<path d="M${x - 24} ${y + 34}V${y - 22}L${x} ${y - 44}L${x + 24} ${y - 22}V${y + 34}Z" fill="#1c0e06"/><rect x="${x - 16}" y="${y - 18}" width="32" height="44" fill="${CANDLE}"/><path d="M${x - 1.5} ${y - 18}h3v44h-3Z" fill="#1c0e06"/>`;
    const table = (x, y, w) => `<path d="M${x - w / 2} ${y}h${w}v22h${-w}ZM${x - w * 0.36} ${y + 20}h26v170h-26ZM${x + w * 0.3} ${y + 20}h26v170h-26Z" fill="#0a0503"/>${candle(x + w * 0.12, y, 40)}<path d="M${x - w * 0.24} ${y}v-46h38v46ZM${x - w * 0.24 + 38} ${y - 38}q22 0 22 14t-22 14v-8q12 0 12 -6t-12 -6Z" fill="#160b06"/>`;
    return [
      wrap(`<rect x="-120" width="2160" height="1080" fill="url(#wall)"/>${Array.from({ length: 15 }, (_, at) => `<rect x="${at * 140 - 60}" width="4" height="900" fill="#140a05" opacity=".6"/>`).join("")}${glow(620, 820, 820, FLAME, 0.75)}<path d="M440 900V600q0 -150 180 -150t180 150V900Z" fill="#170c07"/><path d="M490 900V640q0 -110 130 -110t130 110V900Z" fill="#050201"/>${glow(620, 850, 240, FLAME, 1)}<path d="M620 690C690 770 716 820 700 896H540C520 820 566 790 590 740C598 780 612 770 620 690Z" fill="#ff8a2e"/><path d="M622 770C660 820 668 850 656 896H586C578 850 606 830 622 770Z" fill="#ffe09a"/><path d="M410 440H830v26H410Z" fill="#21120a"/><g opacity=".62">${shelf(330)}${shelf(450)}</g><path d="M800 660H1420V900H800Z" fill="#1c0f08"/><path d="M780 640H1440v26H780Z" fill="#2a170c"/>`,
        `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d07"/><stop offset=".6" stop-color="#3a2012"/><stop offset="1" stop-color="#1c0f08"/></linearGradient>${glowDef(FLAME)}${glowDef(CANDLE)}`),
      wrap(`<g fill="#120804">${beams}</g>${lantern(1010, 250)}${lantern(1480, 210)}<rect x="-120" y="900" width="2160" height="200" fill="#0f0704"/>`, glowDef(FLAME) + glowDef(CANDLE)),
      wrap(table(300, 930, 420) + table(1560, 950, 480) + `<path d="M900 1090V1000q0 -14 60 -14t60 14v90Z" fill="#0a0503"/>`, glowDef(FLAME) + glowDef(CANDLE))
    ];
  },
  hall(roll) {
    const window = (x, y, w, h) => `<path d="${arch(x, y, w, h)}" fill="url(#pane)"/><path d="M${x + w / 2 - 3} ${y}V${y - h}h6V${y}ZM${x} ${n(y - h * 0.35)}h${w}v6h${-w}ZM${x} ${n(y - h * 0.62)}h${w}v5h${-w}Z" fill="#0b0a14"/>`;
    const column = (x, w, top, floor, fill) => `<path d="M${x - w * 0.8} ${floor}v${-w * 0.5}h${w * 0.25}V${top + w * 0.6}L${x - w * 0.9} ${top}H${x + w * 0.9}L${x + w * 0.55} ${top + w * 0.6}V${floor - w * 0.5}h${w * 0.25}v${w * 0.5}Z" fill="${fill}"/><path d="M${x - w * 0.24} ${top + w * 0.7}h${w * 0.12}V${floor - w * 0.5}h${-w * 0.12}ZM${x + w * 0.14} ${top + w * 0.7}h${w * 0.08}V${floor - w * 0.5}h${-w * 0.08}Z" fill="#fff" opacity=".035"/>`;
    const banner = (x, y, w, h) => `<path d="M${x} ${y}h${w}v${h}l${-w / 2} ${-w * 0.45}l${-w / 2} ${w * 0.45}Z" fill="#6d1420"/><path d="M${x + 7} ${y}h4v${h - 14}h-4ZM${x + w - 11} ${y}h4v${h - 14}h-4Z" fill="#c9973f" opacity=".7"/><path d="M${x + w / 2} ${y + h * 0.26}l${w * 0.2} ${h * 0.11}l${-w * 0.2} ${h * 0.2}l${-w * 0.2} ${-h * 0.2}Z" fill="#c9973f" opacity=".85"/>`;
    const chandelier = (x, y, r) => `<path d="M${x - 2} -20h4V${y}h-4ZM${x} ${y - 90}L${x - r} ${y}h4L${x} ${y - 82}L${x + r - 4} ${y}h4Z" fill="#0c0806"/>${glow(x, y - 24, r * 3.6, CANDLE, 0.7)}<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.16}" fill="none" stroke="#1d130a" stroke-width="9"/>${[-1, -0.62, -0.2, 0.24, 0.64, 1].map(at => { const cx = x + at * r * 0.97; return `<rect x="${n(cx - 4)}" y="${y - 28}" width="8" height="26" fill="#d6c096"/><path d="M${n(cx)} ${y - 50}q7 13 0 20q-7 -7 0 -20Z" fill="#fff0c0"/>`; }).join("")}`;
    return [
      wrap(`<rect x="-120" width="2160" height="1080" fill="url(#wall)"/>${[330, 610, 890, 1170, 1450].map(x => window(x, 640, 140, 420)).join("")}${glow(960, 420, 900, "#6f8fd0", 0.35)}<path d="M-120 800L700 700H1220L2040 800V1100H-120Z" fill="url(#floor)"/>${[430, 710, 990, 1270, 1550].map(x => `<path d="M${x - 70} 706h110l${(x - 960) * 0.5 + 60} 380h-230Z" fill="#8fb0ff" opacity=".05"/>`).join("")}`,
        `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0b18"/><stop offset="1" stop-color="#242238"/></linearGradient><linearGradient id="pane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24407a"/><stop offset="1" stop-color="#7fa0dd"/></linearGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2740"/><stop offset="1" stop-color="#07060d"/></linearGradient>${glowDef("#6f8fd0")}`),
      wrap([250, 530, 1390, 1670].map(x => column(x, 62, 60, 860, "#15131f")).join("") + banner(352, 150, 76, 250) + banner(1492, 150, 76, 250) + `<path d="M-120 -20H2040V66H-120Z" fill="#100e18"/>` + chandelier(960, 210, 150), glowDef(CANDLE)),
      wrap(column(40, 150, -30, 1090, "#07060b") + column(1880, 150, -30, 1090, "#07060b") + torch(150, 520, 0.9) + torch(1770, 520, 0.9), glowDef(FLAME))
    ];
  },
  dungeon(roll) {
    const stones = (color, strength) => { let d = ""; for (let row = 0; row < 15; row++) for (let x = -120 + (row % 2) * 60; x < W + 120; x += 120) if (roll() > 0.25) d += `M${n(x + 4)} ${row * 70 + 4}h${n(108 + roll() * 6)}v${n(58 + roll() * 6)}h${n(-110)}Z`; return `<path d="${d}" fill="${color}" opacity="${strength}"/>`; };
    const bars = (x, y, w, h) => `<path d="${Array.from({ length: Math.floor(w / 26) }, (_, at) => { const side = Math.abs((12 + at * 26) / w * 2 - 1); return `M${x + 12 + at * 26} ${y}V${n(y - h * (1 - 0.44 * side ** 2.1))}h6V${y}Z`; }).join("")}M${x} ${y - h * 0.5}h${w}v7h${-w}Z" fill="#0a0c0f"/>`;
    const chain = (x, length) => `<path d="${Array.from({ length: Math.floor(length / 24) }, (_, at) => `M${x - 6} ${at * 24 + 7}a6 9 0 1 0 12 0a6 9 0 1 0 -12 0Z`).join("")}" fill="none" stroke="#0a0b0e" stroke-width="5"/>`;
    return [
      wrap(`<rect x="-120" width="2160" height="1080" fill="url(#wall)"/>${stones("#5a6270", 0.13)}<path d="${arch(700, 860, 520, 620)}" fill="#05070a"/><path d="${arch(760, 860, 400, 520)}" fill="url(#deep)"/><path d="${arch(850, 830, 220, 330)}" fill="#030406"/>${glow(960, 700, 420, FLAME, 0.4)}${[0, 1, 2, 3, 4].map(at => `<path d="M${730 - at * 22} ${860 + at * 34}h${460 + at * 44}v34H${730 - at * 22}Z" fill="${mix("#2a2f38", "#0a0c10", at / 5)}"/>`).join("")}`,
        `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10131a"/><stop offset=".6" stop-color="#232832"/><stop offset="1" stop-color="#0b0d11"/></linearGradient><linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0d12"/><stop offset="1" stop-color="#3a2a1c"/></linearGradient>${glowDef(FLAME)}`),
      wrap(torch(560, 330, 1) + torch(1360, 330, 1) + `<path d="${arch(150, 860, 300, 420)}${arch(1470, 860, 300, 420)}" fill="#040507"/>` + bars(150, 860, 300, 380) + bars(1470, 860, 300, 380) + chain(520, 260) + chain(1400, 330) + chain(1424, 210), glowDef(FLAME)),
      wrap(`<path fill-rule="evenodd" d="M-140 -40H2060V1120H-140Z${arch(120, 1130, 1680, 1140)}" fill="#030406"/>` + rubble(roll, 1040, "#030406", 34) + candle(330, 1030, 46) + candle(372, 1040, 28) + candle(1560, 1034, 38), glowDef(CANDLE))
    ];
  },
  cave(roll) {
    const crystals = (x, y, s) => { let d = "", shine = ""; for (let at = 0; at < 6; at++) { const a = -Math.PI / 2 + (at - 2.5) * 0.3 + (roll() - 0.5) * 0.2, h = s * (0.5 + roll() * 0.8), w = s * 0.13, ex = x + Math.cos(a) * h, ey = y + Math.sin(a) * h, px = Math.cos(a + Math.PI / 2) * w, py = Math.sin(a + Math.PI / 2) * w; const tx = x + Math.cos(a) * h * 0.78, ty = y + Math.sin(a) * h * 0.78; d += `M${n(x - px)} ${n(y - py)}L${n(tx - px)} ${n(ty - py)}L${n(ex)} ${n(ey)}L${n(tx + px)} ${n(ty + py)}L${n(x + px)} ${n(y + py)}Z`; shine += `M${n(x)} ${n(y)}L${n(tx)} ${n(ty)}L${n(ex)} ${n(ey)}L${n(tx + px)} ${n(ty + py)}L${n(x + px)} ${n(y + py)}Z`; } return glow(x, y - s * 0.5, s * 3.2, "#54d6e8", 0.6) + `<path d="${d}" fill="#2b8ea6"/><path d="${shine}" fill="#a9f3ff" opacity=".55"/>`; };
    return [
      wrap(`<rect x="-120" width="2160" height="1080" fill="#060a12"/>${glow(960, 560, 900, "#3c6ea0", 0.75)}<path d="M640 1080Q700 720 960 700T1290 1080Z" fill="#1c3a55" opacity=".7"/><path d="${Array.from({ length: 26 }, (_, at) => `M${n(700 + roll() * 480 - at * 2)} ${n(740 + at * 12)}h${n(40 + roll() * 120)}v2h-60Z`).join("")}" fill="#9ed4ff" opacity=".35"/><path d="${teeth(roll, 180, 1, 60, 260, 120)}${teeth(roll, 860, -1, 40, 150, 130)}" fill="#101d2e"/>`, glowDef("#3c6ea0")),
      wrap(`<path d="${teeth(roll, 90, 1, 110, 380, 170)}${teeth(roll, 960, -1, 60, 260, 190)}" fill="#0a121e"/>` + crystals(420, 900, 120) + crystals(1520, 880, 140) + crystals(1290, 930, 60), glowDef("#54d6e8")),
      wrap(`<path d="${teeth(roll, 10, 1, 160, 620, 260)}${teeth(roll, 1060, -1, 90, 420, 280)}" fill="#03060b"/>` + crystals(170, 1050, 90), glowDef("#54d6e8"))
    ];
  }
};

// ── Where the story is ──
const WORDS = {
  tavern: /\b(taverns?|inns?|pubs?|alehouse|taproom|innkeeper|barkeep|bartender)\b/gi,
  hall: /\b(casino|ballroom|throne room|halls?|hallway|palace|mansion|manor|chandeliers?|museum|gallery|theat(?:er|re)|lobby|cathedral|temple|library|chapel|shrine)\b/gi,
  dungeon: /\b(dungeons?|crypts?|tombs?|catacombs?|prison|jail|sewers?|vaults?|cellar|corridors?|passageway|lair|cells)\b/gi,
  cave: /\b(caves?|caverns?|grotto|mines|mineshaft|tunnels?|stalactites?|stalagmites?|underdark)\b/gi,
  castle: /\b(castles?|the keep|fort(?:ress)?|citadel|battlements|drawbridge|ramparts|stronghold|courtyard)\b/gi,
  ruins: /\b(ruins?|ruined|crumbling|toppled|gatehouse)\b/gi,
  swamp: /\b(swamps?|marsh(?:es)?|bogs?|fens?|mire|bayou)\b/gi,
  desert: /\b(deserts?|dunes?|oasis|sandstorm|sands)\b/gi,
  sea: /\b(sea|ocean|ships?|harbou?r|docks?|beach|coast|shore|island|pier|wharf|sails?)\b/gi,
  mountains: /\b(mountains?|peaks?|cliffs?|glacier|summit|snowfields?|avalanche|mountainside)\b/gi,
  forest: /\b(forests?|woods|woodland|grove|jungle|trees|thicket|glade|treeline)\b/gi,
  town: /\b(towns?|villages?|city|streets?|market(?:place)?|town square|alley(?:way)?s?|rooftops?|hamlet|plaza)\b/gi,
  plains: /\b(roads?|trails?|fields?|meadows?|plains|prairie|crossroads|hills?|hillside|farmland|countryside)\b/gi
};
const PIN_KINDS = { town: "town", castle: "castle", dungeon: "dungeon", ruin: "ruins", wild: "forest", water: "sea" };
// Words that say the party has moved, so one mention is enough to follow.
const ARRIVES = /\b(enter(?:s|ed|ing)?|arriv\w+|reach(?:es|ed)?|step(?:s|ped)? (?:in|into|onto|out|through)|inside|emerge\w*|descend\w*|climb\w*|cross(?:es|ed)? into|walk(?:s|ed)? into|welcome to|opens? (?:into|onto)|leads? (?:into|to)|find yourselves?|you (?:are|stand) (?:in|at|on)|back (?:in|at|on)|you (?:come|came) (?:to|upon)|before you)\b/i;
// One update: { kind, sure }, or null when it names no place. `pins`: the
// journal's places everyone can see, whose names say more than a plain word
// (though naming one isn't going there).
export function placeFromText(text, pins = []) {
  const said = String(text ?? "").replace(/\s+/g, " ");
  const found = new Map();
  const add = (kind, at, weight) => { const entry = found.get(kind) ?? { score: 0, hits: 0, at }; entry.score += weight; entry.hits++; entry.at = Math.min(entry.at, at); found.set(kind, entry); };
  for (const [kind, words] of Object.entries(WORDS)) { const seen = new Set(); for (const hit of said.matchAll(words)) { const word = hit[0].toLowerCase().replace(/s$/, ""); if (!seen.has(word)) { seen.add(word); add(kind, hit.index, 1); } } }
  const lower = said.toLowerCase();
  let rest = said; // the words around the names: "Saltmarsh Reach" isn't reaching anywhere
  for (const pin of Array.isArray(pins) ? pins : []) {
    const name = String(pin?.name ?? "").toLowerCase().replace(/^the\s+/, "").trim(), at = name.length > 2 ? lower.indexOf(name) : -1;
    if (at < 0) continue;
    rest = rest.replace(said.slice(at, at + name.length), " ");
    // What the place is called says more than its pin ("Mossy Cavern", kept as a dungeon).
    const own = Object.entries(WORDS).find(([, words]) => name.search(words) >= 0)?.[0];
    add(own ?? PIN_KINDS[pin.kind] ?? "forest", at, 2);
  }
  const best = [...found.entries()].sort((a, b) => b[1].score - a[1].score || a[1].at - b[1].at)[0];
  return best ? { kind: best[0], sure: best[1].hits > 1 || ARRIVES.test(rest) } : null;
}
const HOUR_WORDS = [["dawn", /\b(dawn|sunrise|daybreak|first light|morning)\b/i], ["dusk", /\b(dusk|sunset|twilight|evening|sun (?:sets|sinks))\b/i], ["night", /\b(night(?:fall)?|midnight|moon(?:light|lit)?|starlight|starry)\b/i], ["day", /\b(noon|midday|daylight|sunlight|afternoon)\b/i]];
// Where the story stands after these updates (oldest first): the last place
// it surely moved to, so a passing mention doesn't change the picture.
export function storyPlace(texts, pins = []) {
  let kind = null, time = null;
  for (const text of texts ?? []) {
    const found = placeFromText(text, pins);
    if (found && (found.sure || !kind)) kind = found.kind;
    time = HOUR_WORDS.find(([, words]) => words.test(String(text ?? "")))?.[0] ?? time;
  }
  return { kind, time };
}

// The four layers of a place, far to near, as SVG text. time: night, dusk,
// dawn or day (an inside place looks the same at every hour).
export function backdropLayers(kind, { time = "dusk", seed = "" } = {}) {
  if (!Object.hasOwn(BACKDROPS, kind)) return null;
  const roll = dice(kind + ":" + seed);
  if (isInside(kind)) return ROOMS[kind](roll);
  const hour = HOURS[time] ?? HOURS.dusk;
  const [tint, strength] = TINTS[kind] ?? [hour.haze, 0];
  const tone = { top: mix(hour.top, tint, strength * 0.35), mid: mix(hour.mid, tint, strength * 0.7), low: mix(hour.low, tint, strength * 0.5), haze: mix(hour.haze, tint, strength), near: mix(hour.near, tint, strength * 0.1) };
  const shade = depth => mix(tone.haze, tone.near, Math.min(1, depth));
  const defs = mistDef(tone.low) + [CANDLE, FLAME, "#9dffb0"].map(glowDef).join("");
  return [skyLayer(roll, hour, tone), ...OUTSIDE[kind](roll, shade, tone, hour).map(body => wrap(body, defs))];
}
