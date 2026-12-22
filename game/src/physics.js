// Driving model: acceleration, steering against curve pull, off-road drag,
// drift charging through bends, boost tiers, item effects and rival AI
// with rubber-banding and readable lane changes.
import { ROAD, RACE, clamp, overlap } from "./config.js";
import { segmentAt } from "./tracks.js";
import { rollItem } from "./items.js";

export function accelerate(speed, accel, dt) { return speed + accel * dt; }
export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

export function updatePlayer(state, input, dt, events) {
  const { track, player } = state;
  const seg = segmentAt(track, state.position + ROAD.playerZ);
  const speedRatio = state.speed / RACE.maxSpeed;
  const dx = dt * 2.1 * speedRatio;
  const startPosition = state.position;

  state.steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  if (player.spin > 0) {
    player.spin -= dt;
    state.speed = Math.max(0, state.speed - RACE.maxSpeed * 1.6 * dt);
  } else {
    if (input.left) state.playerX -= dx;
    if (input.right) state.playerX += dx;
  }
  // centrifugal pull out of bends; drifting resists it and charges boost
  const drifting = input.drift && state.speed > RACE.maxSpeed * 0.42 && state.steer !== 0 && player.spin <= 0;
  state.playerX -= dx * speedRatio * seg.curve * (drifting ? 0.16 : 0.31);
  updateDrift(state, drifting, dt, events);

  const boosting = player.boost > 0;
  if (boosting) player.boost -= dt;
  if (player.shield > 0) player.shield -= dt;
  if (player.magnet > 0) player.magnet -= dt;
  if (player.slow > 0) player.slow -= dt;

  const coinBonus = Math.min(10, player.coins) * 55;
  let top = (boosting ? (player.boostTier >= 2 ? RACE.boostSpeed : RACE.driftBoostSpeed)
    : RACE.maxSpeed + coinBonus);
  if (player.magnet > 0) top += 700;
  if (player.slow > 0) top = Math.min(top, RACE.maxSpeed * 0.55);

  const onShortcut = seg.shortcut && Math.sign(state.playerX) === seg.shortcut
    && Math.abs(state.playerX) > 0.95 && Math.abs(state.playerX) < 1.66;
  const offRoad = Math.abs(state.playerX) > 1 && !onShortcut;
  state.offRoad = offRoad;
  state.onShortcut = onShortcut;

  if (state.phase === "race" && player.spin <= 0) {
    if (input.up) state.speed = accelerate(state.speed, RACE.maxSpeed / (boosting ? 2.2 : 4.6), dt);
    else if (input.down) state.speed = accelerate(state.speed, -RACE.maxSpeed * 0.9, dt);
    else state.speed = accelerate(state.speed, -RACE.maxSpeed / 7, dt);
  }
  if (offRoad && state.speed > RACE.offRoadLimit) {
    state.speed = accelerate(state.speed, -RACE.maxSpeed * 0.85, dt);
    if (Math.random() < 0.5) events.push({ type: "rumble" });
  }
  state.speed = clamp(state.speed, input.down ? -2600 : 0, top);
  state.playerX = clamp(state.playerX, -2.4, 2.4);
  state.position = increase(state.position, dt * state.speed, track.length);
  state.skyOffset += seg.curve * speedRatio * dt * 60;
  state.hillOffset += seg.curve * speedRatio * dt * 140;

  collectPickups(state, seg, events);
  collideWithRivals(state, seg, events);
  checkSlicks(state, seg, player, events);
  if (state.position < startPosition && state.speed > 0) events.push({ type: "lap" });
}

function updateDrift(state, drifting, dt, events) {
  const player = state.player;
  if (drifting) {
    if (!state.drifting) { state.drifting = true; state.driftCharge = 0; state.driftTier = 0; }
    state.driftCharge += dt;
    const tier = state.driftCharge > 1.7 ? 2 : state.driftCharge > 0.8 ? 1 : 0;
    if (tier > state.driftTier) { state.driftTier = tier; events.push({ type: "driftReady", tier }); }
    events.push({ type: "driftSmoke" });
  } else if (state.drifting) {
    state.drifting = false;
    if (state.driftTier >= 1) {
      player.boost = Math.max(player.boost, state.driftTier === 2 ? 1.7 : 1.0);
      player.boostTier = state.driftTier;
      events.push({ type: "boost", why: "drift" });
    }
    state.driftCharge = 0; state.driftTier = 0;
  }
}

function collectPickups(state, seg, events) {
  const player = state.player;
  if (seg.itemBox && seg.itemBox.taken <= 0 && !player.item && player.roulette <= 0
      && overlap(state.playerX, 0.55, seg.itemBox.offset, 0.5)) {
    seg.itemBox.taken = 6;
    player.roulette = 0.85;
    events.push({ type: "itemBox" });
  }
  for (const coin of seg.coins) {
    if (coin.taken) continue;
    const reach = player.magnet > 0 ? 1.5 : 0.5;
    if (overlap(state.playerX, 0.55, coin.offset, reach)) {
      coin.taken = true; player.coins++;
      events.push({ type: "coin", coins: player.coins });
    }
  }
  if (seg.boostPad && overlap(state.playerX, 0.55, seg.boostPad.offset, 0.62)
      && state.speed > RACE.maxSpeed * 0.3) {
    if (player.boost < 0.55) events.push({ type: "boost", why: "pad" });
    player.boost = Math.max(player.boost, 0.85); player.boostTier = Math.max(player.boostTier, 1);
  }
}
function collideWithRivals(state, seg, events) {
  for (const rival of seg.karts) {
    if (!overlap(state.playerX, 0.62, rival.offset, 0.62, 0.8)) continue;
    if (state.speed > rival.speed) {
      state.speed = rival.speed * 0.86;
      state.playerX += state.playerX < rival.offset ? -0.14 : 0.14;
      events.push({ type: "bump", rival });
    }
  }
}
export function spinOut(racer, events, who) {
  if (racer.shield > 0) {
    racer.shield = 0;
    events.push({ type: "shieldPop", who });
    return false;
  }
  if (racer.spin > 0) return false;   // exactly one spin per hit
  racer.spin = 1.4;
  events.push({ type: "spin", who });
  return true;
}
function checkSlicks(state, seg, racer, events) {
  const offset = racer.isPlayer ? state.playerX : racer.offset;
  for (const slick of seg.slicks) {
    if (slick.owner === racer) continue;
    if (overlap(offset, 0.5, slick.offset, 0.55)) {
      seg.slicks.splice(seg.slicks.indexOf(slick), 1);
      spinOut(racer, events, racer);
      break;
    }
  }
}

export function usePlayerItem(state, events) {
  const player = state.player;
  if (!player.item || state.phase !== "race") return;
  const key = player.item;
  player.item = null;
  applyItem(state, player, key, events);
}
export function applyItem(state, racer, key, events) {
  const track = state.track;
  if (key === "comet" || key === "triple") {
    racer.boost = Math.max(racer.boost, key === "triple" ? 2.6 : 1.6);
    racer.boostTier = 2;
    if (key === "triple") racer.boostCharges = 2;
    events.push({ type: "boost", why: key, who: racer });
  } else if (key === "shield") {
    racer.shield = 9;
    events.push({ type: "shield", who: racer });
  } else if (key === "jelly") {
    const z = racer.isPlayer ? state.position + ROAD.playerZ - 1200 : racer.z - 1200;
    const seg = segmentAt(track, ((z % track.length) + track.length) % track.length);
    seg.slicks.push({ offset: racer.isPlayer ? state.playerX : racer.offset, owner: racer });
    events.push({ type: "jelly", who: racer });
  } else if (key === "magnet") {
    racer.magnet = 8;
    events.push({ type: "magnet", who: racer });
  } else if (key === "gust") {
    let hit = 0;
    for (const other of state.racers) {
      if (other === racer || other.finished) continue;
      const ahead = (other.lap - racer.lap) * track.length + (other.z - (racer.isPlayer ? state.position : racer.z));
      if (ahead > 0 && other.shield <= 0) { other.slow = 3.2; hit++; }
    }
    events.push({ type: "gust", who: racer, hit });
  }
}

export function updateRival(state, rival, dt, events) {
  const track = state.track;
  if (rival.finished) { rival.speed = Math.max(0, rival.speed - 3000 * dt); }
  const seg = segmentAt(track, ((rival.z % track.length) + track.length) % track.length);
  if (rival.spin > 0) rival.spin -= dt;
  if (rival.boost > 0) rival.boost -= dt;
  if (rival.shield > 0) rival.shield -= dt;
  if (rival.slow > 0) rival.slow -= dt;
  if (rival.magnet > 0) rival.magnet -= dt;

  // rubber band: far behind speeds up a touch, far ahead eases off
  const playerProgress = (state.player.lap - 1) * track.length + state.position;
  const rivalProgress = (rival.lap - 1) * track.length + rival.z;
  const gap = playerProgress - rivalProgress;
  const band = clamp(gap / (track.length * 0.55), -1, 1) * 0.055;

  let top = RACE.maxSpeed * rival.skill * (1 + band);
  if (rival.boost > 0) top = RACE.boostSpeed * 0.96;
  if (rival.slow > 0) top = Math.min(top, RACE.maxSpeed * 0.55);
  if (rival.spin > 0) top = 900;
  const curveSlow = 1 - Math.min(0.26, Math.abs(seg.curve) * 0.028 * (2 - rival.skill));
  top *= curveSlow;
  if (state.phase === "race") {
    const accel = top > rival.speed ? RACE.maxSpeed / 5.2 : -RACE.maxSpeed * 0.8;
    rival.speed = clamp(accelerate(rival.speed, accel, dt), 0, Math.max(top, rival.speed - 9000 * dt));
  }

  // lane choice by habit, telegraphed before the kart moves
  rival.intentTimer -= dt;
  if (rival.intentTimer <= 0) {
    rival.intentTimer = 1.1 + Math.random() * 1.6;
    const ahead = segmentAt(track, ((rival.z + 2600) % track.length + track.length) % track.length);
    if (rival.habit === "apex") rival.laneTarget = clamp(-ahead.curve * 0.14, -0.72, 0.72);
    else if (rival.habit === "blocker") rival.laneTarget = clamp(state.playerX, -0.6, 0.6);
    else if (rival.habit === "coins") rival.laneTarget = ahead.coins.length ? ahead.coins[0].offset : rival.laneTarget;
    else if (rival.habit === "drifter") rival.laneTarget = clamp(-ahead.curve * 0.2, -0.8, 0.8);
    else rival.laneTarget = (Math.random() * 2 - 1) * 0.65;
    if (ahead.shortcut && rival.habit === "drifter") rival.laneTarget = ahead.shortcut * 1.28;
    rival.intent = rival.laneTarget < rival.offset - 0.18 ? "left"
      : rival.laneTarget > rival.offset + 0.18 ? "right"
      : Math.abs(ahead.curve) > 3 ? "drift" : "ready";
  }
  const steerRate = rival.spin > 0 ? 0 : 0.85;
  rival.offset += clamp(rival.laneTarget - rival.offset, -steerRate * dt, steerRate * dt);
  rival.offset = clamp(rival.offset, -1.45, 1.45);

  // item boxes and using what they hold, visibly (bubble shows ★ / ●!)
  if (seg.itemBox && seg.itemBox.taken <= 0 && !rival.item
      && overlap(rival.offset, 0.55, seg.itemBox.offset, 0.5)) {
    seg.itemBox.taken = 6;
    rival.item = rollItem(rival.rank || 4);
    rival.itemTimer = 1.2 + Math.random() * 2.4;
  }
  if (rival.item) {
    rival.itemTimer -= dt;
    if (rival.itemTimer <= 0 && state.phase === "race") {
      const key = rival.item; rival.item = null;
      applyItem(state, rival, key, events);
    }
  }
  for (const coin of seg.coins) {
    if (!coin.taken && overlap(rival.offset, 0.55, coin.offset, rival.magnet > 0 ? 1.4 : 0.5)) {
      coin.taken = true; rival.coins++;
    }
  }
  if (seg.boostPad && overlap(rival.offset, 0.55, seg.boostPad.offset, 0.62)) {
    rival.boost = Math.max(rival.boost, 0.8); rival.boostTier = 1;
  }
  checkSlicks(state, seg, rival, events);

  const before = rival.z;
  rival.z += dt * rival.speed;
  if (rival.z >= track.length) {
    rival.z -= track.length;
    rival.lap++;
    events.push({ type: "rivalLap", rival });
  }
  if (before < 0 && rival.z >= 0) rival.z = Math.max(rival.z, 0);
}
export function placeRivalsOnSegments(state) {
  for (const seg of state.track.segments) seg.karts.length = 0;
  for (const rival of state.rivals) {
    const z = ((rival.z % state.track.length) + state.track.length) % state.track.length;
    segmentAt(state.track, z).karts.push(rival);
  }
}
export function tickItemBoxes(state, dt) {
  for (const seg of state.track.segments)
    if (seg.itemBox && seg.itemBox.taken > 0) seg.itemBox.taken -= dt;
}
