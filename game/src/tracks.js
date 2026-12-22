// Three original cup tracks, built segment by segment: curves, hills,
// item rows, boost pads, coin arcs, a marked shortcut and trackside scenery.
import { ROAD } from "./config.js";

const LENGTH = { none: 0, short: 25, medium: 50, long: 90 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 20, medium: 42, high: 66 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}
function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n, curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * ROAD.segmentLength }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * ROAD.segmentLength }, camera: {}, screen: {} },
    sprites: [], karts: [], slicks: [],
    itemBox: null, boostPad: null, coins: [], shortcut: false, fog: 0, clip: 0,
    looped: false, startLine: false,
  });
}
function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments), endY = startY + y * ROAD.segmentLength;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segments, curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segments, curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segments, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}
const straight = (s, n = LENGTH.medium) => addRoad(s, n, n, n, CURVE.none, HILL.none);
const bend = (s, n, curve, hill = HILL.none) => addRoad(s, n, n, n, curve, hill);
const hill = (s, n, h) => addRoad(s, n, n, n, CURVE.none, h);
const sCurves = (s) => {
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.none);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, HILL.low);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, -HILL.low);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.medium, HILL.medium);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, -HILL.medium);
};

function scatter(segments, theme, seedStart) {
  let seed = seedStart;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let n = 12; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 7 === 0) seg.sprites.push({ type: theme.scenery[n % theme.scenery.length], offset: -2.4 - rand() * 2.5, scale: 0.9 + rand() * 0.7 });
    if (n % 9 === 4) seg.sprites.push({ type: theme.scenery[(n + 2) % theme.scenery.length], offset: 2.4 + rand() * 2.5, scale: 0.9 + rand() * 0.7 });
    if (n % 700 === 350) seg.sprites.push({ type: "banner", offset: 0, scale: 1, text: theme.banner });
    if (n % 31 === 15) seg.sprites.push({ type: "sign", offset: seg.curve > 0.4 ? 1.55 : -1.55, scale: 1, text: seg.curve > 0.4 ? "◀◀" : "▶▶" });
  }
}
// Placement positions are fractions of the lap, so pickups spread evenly
// however long a track builds.
const atFrac = (segments, frac) => Math.floor(segments.length * frac);
function itemRow(segments, frac) {
  const at = atFrac(segments, frac);
  for (const offset of [-0.62, 0, 0.62]) {
    const seg = segments[at % segments.length];
    if (!seg.itemBox) seg.itemBox = { offset, taken: 0 };
    else seg.sprites.push({ type: "itemGhost", offset, scale: 1 });
  }
  // three boxes side by side live on neighbouring segments for the renderer
  segments[(at + 1) % segments.length].itemBox = { offset: -0.62, taken: 0 };
  segments[(at + 2) % segments.length].itemBox = { offset: 0.62, taken: 0 };
  segments[at % segments.length].itemBox = { offset: 0, taken: 0 };
}
function coinArc(segments, frac, offset, count = 7) {
  const at = atFrac(segments, frac);
  for (let i = 0; i < count; i++)
    segments[(at + i * 3) % segments.length].coins.push({ offset: offset + Math.sin(i / 2) * 0.22, taken: false });
}
function boostPads(segments, frac) {
  const at = atFrac(segments, frac);
  segments[at % segments.length].boostPad = { offset: -0.45 };
  segments[(at + 2) % segments.length].boostPad = { offset: 0.45 };
}
function markShortcut(segments, fromFrac, toFrac, side) {
  const from = atFrac(segments, fromFrac), to = atFrac(segments, toFrac);
  for (let n = from; n < to && n < segments.length; n++) {
    segments[n].shortcut = side;
    if (n % 4 === 0) segments[n].coins.push({ offset: side * 1.28, taken: false });
  }
  segments[from].sprites.push({ type: "sign", offset: side * 1.5, scale: 1.2, text: "CUT ▶" });
}

function finishTrack(segments, theme) {
  // flatten the tail back to the start height so the loop joins cleanly
  const total = segments.length;
  for (let n = 0; n < 25; n++) {
    const seg = segments[total - 25 + n];
    const t = n / 25;
    seg.p2.world.y = seg.p2.world.y * (1 - t);
    seg.p1.world.y = seg.p1.world.y * (1 - t * 0.9);
  }
  for (let n = 0; n < 6; n++) segments[n].startLine = true;
  scatter(segments, theme, theme.seed);
  return {
    ...theme, segments,
    length: segments.length * ROAD.segmentLength,
    segmentCount: segments.length,
  };
}

export function buildHarborLoop() {
  const s = [];
  straight(s, LENGTH.short);
  bend(s, LENGTH.medium, CURVE.easy, HILL.low);
  straight(s, LENGTH.short);
  bend(s, LENGTH.long, CURVE.medium, HILL.medium);
  sCurves(s);
  bend(s, LENGTH.medium, -CURVE.hard, -HILL.low);
  hill(s, LENGTH.medium, HILL.high);
  bend(s, LENGTH.long, -CURVE.medium, -HILL.high);
  straight(s, LENGTH.long);
  bend(s, LENGTH.medium, CURVE.hard, HILL.low);
  sCurves(s);
  bend(s, LENGTH.long, CURVE.easy, -HILL.low);
  const t = finishTrack(s, {
    id: "harbor", name: "Harbor Loop", cup: "Race 1 · Monsoon Cup",
    blurb: "Fishing boats, lighthouse bend and the gold Sunset Cut.",
    seed: 1234567, banner: "HARBOR LOOP", lapsNote: "3 laps · shortcut on the right",
    scenery: ["palm", "boat", "lamp", "crate", "palm", "buoy"],
    sky: ["#5fb6e8", "#bfe9f7", "#ffe9c4"], fog: "#cfeef5",
    ground: ["#43b06d", "#3da566"], road: ["#5b6070", "#565b6a"],
    rumble: ["#ff5d5d", "#fff7e6"], lane: "#ffe9a8", accent: "#ff8c42",
    backdrop: "harbor",
  });
  itemRow(t.segments, 0.05); itemRow(t.segments, 0.24); itemRow(t.segments, 0.44);
  itemRow(t.segments, 0.64); itemRow(t.segments, 0.84);
  boostPads(t.segments, 0.15); boostPads(t.segments, 0.54); boostPads(t.segments, 0.75);
  coinArc(t.segments, 0.1, -0.4); coinArc(t.segments, 0.34, 0.45);
  coinArc(t.segments, 0.59, 0); coinArc(t.segments, 0.9, -0.5);
  markShortcut(t.segments, 0.47, 0.545, 1);
  return t;
}

export function buildVolcanoSwitchback() {
  const s = [];
  straight(s, LENGTH.short);
  bend(s, LENGTH.medium, -CURVE.medium, HILL.medium);
  bend(s, LENGTH.medium, CURVE.hard, HILL.high);
  straight(s, LENGTH.short);
  bend(s, LENGTH.long, -CURVE.hard, HILL.medium);
  sCurves(s);
  hill(s, LENGTH.long, HILL.high);
  bend(s, LENGTH.long, CURVE.medium, -HILL.high);
  bend(s, LENGTH.medium, -CURVE.easy, HILL.low);
  straight(s, LENGTH.medium);
  bend(s, LENGTH.long, CURVE.hard, -HILL.medium);
  sCurves(s);
  const t = finishTrack(s, {
    id: "volcano", name: "Volcano Switchback", cup: "Race 2 · Monsoon Cup",
    blurb: "Ash switchbacks, lava glow and the risky Ember Cut.",
    seed: 987654, banner: "VOLCANO", lapsNote: "3 laps · shortcut on the left",
    scenery: ["rock", "torch", "cactus", "rock", "sign", "torch"],
    sky: ["#3b2b5e", "#b8526b", "#ffb36b"], fog: "#e8a37c",
    ground: ["#6e4a3a", "#684636"], road: ["#4c4453", "#463f4c"],
    rumble: ["#ffb36b", "#3b2b5e"], lane: "#ffd9a8", accent: "#ff6b35",
    backdrop: "volcano",
  });
  itemRow(t.segments, 0.06); itemRow(t.segments, 0.26); itemRow(t.segments, 0.46);
  itemRow(t.segments, 0.66); itemRow(t.segments, 0.86);
  boostPads(t.segments, 0.17); boostPads(t.segments, 0.57); boostPads(t.segments, 0.78);
  coinArc(t.segments, 0.12, 0.4); coinArc(t.segments, 0.37, -0.45);
  coinArc(t.segments, 0.62, 0.2); coinArc(t.segments, 0.92, 0);
  markShortcut(t.segments, 0.49, 0.565, -1);
  return t;
}

export function buildAuroraRidge() {
  const s = [];
  straight(s, LENGTH.short);
  hill(s, LENGTH.medium, HILL.high);
  bend(s, LENGTH.long, CURVE.medium, HILL.medium);
  sCurves(s);
  bend(s, LENGTH.long, -CURVE.hard, -HILL.high);
  straight(s, LENGTH.long);
  bend(s, LENGTH.medium, CURVE.hard, HILL.low);
  hill(s, LENGTH.medium, HILL.medium);
  bend(s, LENGTH.long, -CURVE.medium, -HILL.medium);
  sCurves(s);
  bend(s, LENGTH.medium, CURVE.easy, HILL.none);
  const t = finishTrack(s, {
    id: "aurora", name: "Aurora Ridge", cup: "Race 3 · Monsoon Cup Final",
    blurb: "Snow pines under green aurora; the Starlight Cut decides cups.",
    seed: 555111, banner: "AURORA RIDGE", lapsNote: "3 laps · shortcut on the right",
    scenery: ["pine", "snowman", "lamp", "pine", "rock", "pine"],
    sky: ["#0d1b3e", "#1d3a6e", "#3f7f8c"], fog: "#9fd8d2",
    ground: ["#e2eff6", "#d8e8f1"], road: ["#54607a", "#4c5872"],
    rumble: ["#19c2b8", "#fff7e6"], lane: "#b8fff4", accent: "#7dffcb",
    backdrop: "aurora",
  });
  itemRow(t.segments, 0.05); itemRow(t.segments, 0.25); itemRow(t.segments, 0.45);
  itemRow(t.segments, 0.65); itemRow(t.segments, 0.85);
  boostPads(t.segments, 0.16); boostPads(t.segments, 0.56); boostPads(t.segments, 0.76);
  coinArc(t.segments, 0.11, 0); coinArc(t.segments, 0.36, -0.4);
  coinArc(t.segments, 0.61, 0.45); coinArc(t.segments, 0.91, -0.2);
  markShortcut(t.segments, 0.48, 0.555, 1);
  return t;
}

export const TRACK_BUILDERS = [buildHarborLoop, buildVolcanoSwitchback, buildAuroraRidge];
export function segmentAt(track, z) {
  const n = track.segments.length;
  return track.segments[Math.floor(z / ROAD.segmentLength) % n];
}
export function percentRemaining(z) {
  return (z % ROAD.segmentLength) / ROAD.segmentLength;
}
