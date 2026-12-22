// Comet Kart — Monsoon Cup. State machine: title grid → countdown → race
// → results → next track → cup podium. Bookmarks (#grid #race #drift
// #finish) replay real race states for screenshots.
import { VIEW, ROAD, RACE, clamp } from "./config.js";
import { TRACK_BUILDERS } from "./tracks.js";
import { RIVALS, PLAYER, makeRival, rankRacers } from "./rivals.js";
import { Input } from "./input.js";
import { KartAudio } from "./audio.js";
import { Particles } from "./particles.js";
import { drawBackdrop } from "./scenery.js";
import { renderRoad } from "./road-render.js";
import { drawKart } from "./kart-art.js";
import { drawHud, drawCountdown, hudText } from "./hud.js";
import { drawMinimap, traceTrackOutline } from "./minimap.js";
import { drawTitle, drawPause, drawResults, drawPodium, TRACK_CARDS, CUP_POINTS } from "./menus.js";
import { updatePlayer, updateRival, usePlayerItem, placeRivalsOnSegments, tickItemBoxes } from "./physics.js";
import { rollItem, ITEMS } from "./items.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = new Input(canvas);
const audio = new KartAudio();
const particles = new Particles();

const state = {
  phase: "title",           // title | countdown | race | paused | results | podium
  tracks: TRACK_BUILDERS.map((build) => build()),
  trackIndex: 0, track: null, outline: null,
  position: 0, playerX: 0, speed: 0, steer: 0,
  skyOffset: 0, hillOffset: 0, time: 0, raceTime: 0, countdown: 0,
  player: null, rivals: [], racers: [], standings: [], playerRank: 8,
  drifting: false, driftCharge: 0, driftTier: 0, offRoad: false, onShortcut: false,
  banner: "", bannerSub: "", bannerTimer: 0,
  lapStart: 0, bestLap: null, finishTime: null,
  cup: {}, cupOrder: [], lastCountdownBeep: 9,
};
state.track = state.tracks[0];
state.outline = traceTrackOutline(state.track);

function freshPlayer() {
  return {
    ...PLAYER, isPlayer: true, number: 1, z: 0, offset: 0, lap: 1,
    finished: false, finishTime: null, item: null, roulette: 0,
    shield: 0, spin: 0, boost: 0, boostTier: 0, slow: 0, magnet: 0, coins: 0,
    cupPoints: (state.cup[PLAYER.name] || 0),
  };
}
function resetTrackPickups(track) {
  for (const seg of track.segments) {
    if (seg.itemBox) seg.itemBox.taken = 0;
    for (const coin of seg.coins) coin.taken = false;
    seg.slicks.length = 0;
  }
}
function startRace(trackIndex, keepCup = true) {
  state.demo = null;
  state.trackIndex = trackIndex;
  state.track = state.tracks[trackIndex];
  state.outline = traceTrackOutline(state.track);
  resetTrackPickups(state.track);
  if (!keepCup) state.cup = {};
  state.player = freshPlayer();
  state.rivals = RIVALS.map((def, i) => {
    const rival = makeRival(def, i + 1);
    rival.number = i + 2;
    rival.cupPoints = state.cup[def.name] || 0;
    // grid: two columns ahead of the player, player starts 8th and fights up
    rival.z = 950 + Math.floor(i / 2) * 1150;
    rival.offset = i % 2 === 0 ? -0.45 : 0.45;
    rival.laneTarget = rival.offset;
    return rival;
  });
  state.racers = [state.player, ...state.rivals];
  state.position = 0; state.playerX = 0; state.speed = 0;
  state.raceTime = 0; state.lapStart = 0; state.bestLap = null; state.finishTime = null;
  state.drifting = false; state.driftCharge = 0; state.driftTier = 0;
  state.countdown = RACE.countdownSeconds;
  state.lastCountdownBeep = 9;
  state.phase = "countdown";
  placeRivalsOnSegments(state);
  updateStandings();
  banner(state.track.name, state.track.lapsNote, 2.6);
}
function banner(main, sub = "", seconds = 2.2) {
  state.banner = main; state.bannerSub = sub; state.bannerTimer = seconds;
}
function updateStandings() {
  state.player.z = state.position;
  state.standings = rankRacers(state.racers, state.track.length);
  state.standings.forEach((racer, i) => { racer.rank = i + 1; });
  state.playerRank = state.player.rank;
}
function finishRace() {
  state.phase = "results";
  state.finishTime = state.player.finishTime;
  updateStandings();
  state.standings.forEach((racer, i) => {
    racer.cupPoints = (racer.cupPoints || 0) + CUP_POINTS[i];
    state.cup[racer.name] = racer.cupPoints;
  });
  audio.fanfare();
  particles.confetti(VIEW.w);
}
function showPodium() {
  state.cupOrder = [...state.racers].sort((a, b) => (b.cupPoints || 0) - (a.cupPoints || 0));
  state.phase = "podium";
  particles.confetti(VIEW.w);
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === "lap") onPlayerLap();
    else if (e.type === "rivalLap") onRivalLap(e.rival);
    else if (e.type === "itemBox") { audio.pickup(); banner("? ITEM BOX", "rolling…", 0.9); }
    else if (e.type === "coin") { audio.coin(); particles.sparkle(VIEW.w / 2, VIEW.h - 190); }
    else if (e.type === "boost") {
      audio.boost();
      if (!e.who || e.who.isPlayer) banner(e.why === "pad" ? "BOOST PAD!" : "» BOOST!", "", 0.9);
    }
    else if (e.type === "driftReady") audio.driftReady(e.tier);
    else if (e.type === "driftSmoke") {
      particles.smoke(VIEW.w / 2 - 120, VIEW.h - 92);
      particles.smoke(VIEW.w / 2 + 120, VIEW.h - 92);
    }
    else if (e.type === "spin") {
      audio.spin();
      banner(e.who.isPlayer ? "✶ SPUN OUT!" : "✶ " + e.who.name + " spins!", "exactly once — now go", 1.5);
    }
    else if (e.type === "shieldPop") { audio.shieldPop(); banner("◎ SHIELD POPPED", "the bubble took the hit", 1.3); }
    else if (e.type === "shield" && e.who.isPlayer) banner("◎ BUBBLE SHIELD UP", "", 1.1);
    else if (e.type === "jelly") banner("● JELLY SLICK DROPPED", e.who.isPlayer ? "watch them spin" : e.who.name + " left a slick!", 1.2);
    else if (e.type === "magnet" && e.who.isPlayer) banner("✦ MAGNET FRUIT", "coins come to you", 1.2);
    else if (e.type === "gust") { audio.gust(); banner("≈ MONSOON GUST", e.hit + " racer(s) rained slow", 1.5); }
    else if (e.type === "bump") banner("BUMP!", e.rival.name + " holds the line", 0.8);
  }
}
function onPlayerLap() {
  const lapTime = state.raceTime - state.lapStart;
  state.lapStart = state.raceTime;
  if (state.player.lap >= 1 && lapTime > 5)
    state.bestLap = state.bestLap == null ? lapTime : Math.min(state.bestLap, lapTime);
  state.player.lap++;
  if (state.player.lap > RACE.laps) {
    state.player.finished = true;
    state.player.finishTime = state.raceTime;
    banner("★ FINISH!", "", 2);
    finishRace();
  } else if (state.player.lap === RACE.laps) {
    banner("★ FINAL LAP!", "everything on the line", 2.2);
    audio.countdown(true);
  } else {
    banner("LAP " + state.player.lap + " / " + RACE.laps, "", 1.6);
  }
}
function onRivalLap(rival) {
  if (rival.lap > RACE.laps && !rival.finished) {
    rival.finished = true;
    rival.finishTime = state.raceTime;
    banner("★ " + rival.name + " finishes", "", 1.4);
  }
}

function update(dt) {
  // Demo bookmarks settle into their scene, then hold it for the camera.
  if (state.demo) {
    state.demoFrames = (state.demoFrames || 0) + 1;
    if (state.demoFrames > 110) { particles.update(dt); return; }
  }
  state.time += dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  particles.update(dt);
  const actions = input.drain();
  for (const action of actions) {
    audio.unlock();
    if (action === "mute") banner(audio.toggleMute() ? "MUTED" : "SOUND ON", "", 0.9);
    if (state.phase === "title") {
      if (action.startsWith("track")) { audio.click(); startRace(Number(action.slice(5)) - 1, false); }
      if (action === "click") {
        const i = TRACK_CARDS.findIndex((c) =>
          input.mouse.x > c.x && input.mouse.x < c.x + c.w && input.mouse.y > c.y && input.mouse.y < c.y + c.h);
        if (i >= 0) { audio.click(); startRace(i, false); }
      }
      if (action === "confirm") startRace(0, false);
    } else if (state.phase === "race" || state.phase === "countdown") {
      if (action === "item") { const ev = []; usePlayerItem(state, ev); handleEvents(ev); }
      if (action === "pause" && state.phase === "race") state.phase = "paused";
      if (action === "restart") startRace(state.trackIndex, true);
    } else if (state.phase === "paused") {
      if (action === "pause" || action === "confirm") state.phase = "race";
      if (action === "restart") startRace(state.trackIndex, true);
    } else if (state.phase === "results") {
      if (action === "confirm" || action === "click") {
        if (state.trackIndex < 2) startRace(state.trackIndex + 1, true);
        else showPodium();
      }
    } else if (state.phase === "podium") {
      if (action === "confirm" || action === "click") { state.phase = "title"; state.cup = {}; }
    }
  }

  if (state.phase === "countdown") {
    state.countdown -= dt;
    const beep = Math.ceil(state.countdown - 0.6);
    if (beep !== state.lastCountdownBeep && beep >= 0 && beep <= 3) {
      state.lastCountdownBeep = beep;
      audio.countdown(beep === 0);
    }
    // revving on the grid: rivals creep, player can hold throttle
    if (input.up) state.speed = Math.min(state.speed + 9000 * dt, 2600);
    else state.speed = Math.max(0, state.speed - 6000 * dt);
    if (state.countdown <= 0.6) {
      state.phase = "race";
      state.raceTime = 0; state.lapStart = 0;
      banner("GO!", "drift the bends · grab the ? boxes", 1.4);
      if (input.up) { state.player.boost = 0.8; state.player.boostTier = 1; banner("» ROCKET START!", "", 1.4); }
    }
    placeRivalsOnSegments(state);
    updateStandings();
  } else if (state.phase === "race") {
    state.raceTime += dt;
    const events = [];
    if (state.player.roulette > 0) {
      state.player.roulette -= dt;
      if (state.player.roulette <= 0) {
        state.player.item = rollItem(state.playerRank);
        banner(ITEMS[state.player.item].icon + " " + ITEMS[state.player.item].name,
          ITEMS[state.player.item].blurb + " — SPACE to use", 1.8);
        audio.pickup();
      }
    }
    // Bookmark demo mode drives itself so screenshots show a live race:
    // full throttle, steer for the racing line, hold the drift on #drift.
    const driveInput = state.demo ? {
      up: true, down: false,
      left: state.playerX > 0.28, right: state.playerX < -0.28,
      drift: state.demo === "drift",
    } : input;
    if (state.demo === "drift") {
      state.drifting = true; state.driftCharge = 1.85; state.driftTier = 2; state.steer = -1;
      state.playerX = 0.32; state.player.spin = 0;
      driveInput.left = true; driveInput.right = false;
    }
    if (state.demo) state.player.spin = 0;
    if (state.demo) state.player.boost = Math.max(state.player.boost, 0.6);
    updatePlayer(state, driveInput, dt, events);
    for (const rival of state.rivals) updateRival(state, rival, dt, events);
    tickItemBoxes(state, dt);
    placeRivalsOnSegments(state);
    updateStandings();
    handleEvents(events);
    if (state.player.boost > 0) {
      particles.flames(VIEW.w / 2 - 52, VIEW.h - 66);
      particles.flames(VIEW.w / 2 + 52, VIEW.h - 66);
    }
  } else if (state.phase === "results" || state.phase === "podium") {
    if (Math.random() < 0.06) particles.confetti(VIEW.w);
  }
  const speedRatio = clamp(Math.abs(state.speed) / RACE.maxSpeed, 0, 1.25);
  audio.setEngine(state.phase === "race" || state.phase === "countdown" ? speedRatio : 0,
    state.drifting, state.player && state.player.boost > 0);
}

function drawPlayerKart() {
  const bounce = Math.abs(state.speed) > 400 ? Math.sin(state.time * 22) * 2.2 : Math.sin(state.time * 5) * 1.4;
  const kartW = 272;
  const x = VIEW.w / 2 + state.steer * 26;
  const y = VIEW.h - 58 + bounce;
  if (state.player.spin > 0) {
    drawKart(ctx, x, y, kartW, state.player,
      { number: 1, spinAngle: (1.4 - state.player.spin) * 9, shield: state.player.shield > 0 });
  } else {
    drawKart(ctx, x, y, kartW, state.player, {
      number: 1,
      lean: state.steer * (state.drifting ? 1.7 : 0.8),
      shield: state.player.shield > 0,
    });
  }
  if (state.drifting) {
    hudText(ctx, state.driftTier >= 2 ? "»»" : state.driftTier === 1 ? "»" : "≈",
      x, y - 268, 30, state.driftTier ? "#ffc93c" : "#bfe9f7", "center");
  }
}
function draw() {
  drawBackdrop(ctx, state.track, state.skyOffset, state.hillOffset, state.time);
  if (state.phase === "title") {
    // slow attract-mode drive behind the title grid
    state.position = (state.position + 2600 / 60) % state.track.length;
    state.playerX = Math.sin(state.time * 0.24) * 0.4;
    placeRivalsOnSegments(state);
    renderRoad(ctx, state, state.time);
    drawTitle(ctx, state, state.time, input.mouse);
  } else {
    renderRoad(ctx, state, state.time);
    if (state.phase !== "podium") drawPlayerKart();
    particles.draw(ctx);
    if (state.phase === "countdown") { drawHud(ctx, state, state.time); drawMinimap(ctx, state); drawCountdown(ctx, state); }
    else if (state.phase === "race" || state.phase === "paused") {
      drawHud(ctx, state, state.time); drawMinimap(ctx, state);
      if (state.phase === "paused") drawPause(ctx, state);
    } else if (state.phase === "results") drawResults(ctx, state, state.time);
    else if (state.phase === "podium") drawPodium(ctx, state, state.time);
  }
  if (state.phase === "title") particles.draw(ctx);
}

// Screenshot bookmarks: real states, reached by playing the systems forward.
function applyBookmark() {
  const hash = location.hash.replace("#", "");
  if (!hash) return;
  if (hash === "grid") {
    startRace(0, false);
    state.countdown = 1.9; state.phase = "countdown";
  } else if (hash === "race" || hash === "drift") {
    startRace(hash === "drift" ? 1 : 0, false);
    state.demo = hash;
    state.phase = "race";
    state.player.lap = 2; state.raceTime = 74.6; state.lapStart = 38.2; state.bestLap = 38.2;
    state.position = state.track.length * 0.34;
    state.speed = RACE.maxSpeed * 0.97;
    state.player.coins = 7;
    state.player.item = hash === "drift" ? "comet" : "shield";
    if (hash === "race") state.player.shield = 6;
    state.rivals.forEach((rival, i) => {
      rival.lap = 2;
      rival.z = state.position + [5200, 3400, 1900, 800, -1600, -3400, -5600][i];
      rival.offset = [-0.5, 0.35, -0.15, 0.55, -0.6, 0.2, -0.35][i];
      rival.laneTarget = rival.offset + (i % 2 ? -0.4 : 0.4);
      rival.speed = RACE.maxSpeed * rival.skill;
      rival.intent = i % 2 ? "left" : "right";
    });
    state.rivals[1].item = "jelly";
    state.rivals[2].boost = 1.2;
    if (hash === "drift") {
      state.drifting = true; state.driftCharge = 1.85; state.driftTier = 2;
      state.steer = -1; state.playerX = 0.3;
      banner("» DRIFT BOOST ×2 READY", "release Shift to fire it", 9);
    } else {
      state.player.boost = 1.1; state.player.boostTier = 2;
      banner("LAP 2 / 3", "Boro ahead has a jelly slick — bubble up!", 9);
    }
    placeRivalsOnSegments(state);
    updateStandings();
  } else if (hash === "finish") {
    startRace(2, false);
    state.demo = "finish";
    state.phase = "race";
    state.player.lap = 3; state.raceTime = 121.4; state.bestLap = 39.8;
    state.position = state.track.length * 0.985;
    state.speed = RACE.boostSpeed * 0.94;
    state.player.coins = 11; state.player.item = "triple";
    state.player.boost = 1.4; state.player.boostTier = 2;
    state.rivals.forEach((rival, i) => {
      rival.lap = 3;
      rival.z = state.position + [2600, 900, -2200, -4800, -7600, -10800, -14200][i];
      rival.offset = [-0.45, 0.4, -0.2, 0.55, -0.55, 0.15, -0.3][i];
      rival.laneTarget = rival.offset;
      rival.speed = RACE.maxSpeed * rival.skill;
    });
    banner("★ FINAL LAP — FINISH IN SIGHT!", "cross it first", 9);
    placeRivalsOnSegments(state);
    updateStandings();
  }
}
applyBookmark();
window.addEventListener("hashchange", applyBookmark);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 1 / 30);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
