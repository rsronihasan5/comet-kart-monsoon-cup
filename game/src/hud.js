// Race HUD: big lap counter, position, item slot with roulette, speed,
// coin count, drift charge bar, live standings strip and message banners.
import { VIEW, RACE, PALETTE, clamp, formatTime, ordinal } from "./config.js";
import { ITEMS } from "./items.js";
import { roundRect } from "./kart-art.js";

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.save();
  ctx.fillStyle = "rgba(18,24,48," + alpha + ")";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,247,230,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size, color = PALETTE.paper, align = "left", weight = 900) {
  ctx.save();
  ctx.font = weight + " " + size + "px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = "rgba(18,24,48,0.9)";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawHud(ctx, state, time) {
  const player = state.player;
  // lap counter, top-left, impossible to miss
  panel(ctx, 22, 20, 252, 92);
  text(ctx, "LAP", 44, 48, 21, PALETTE.gold);
  text(ctx, Math.min(player.lap, RACE.laps) + " / " + RACE.laps, 44, 88, 46);
  text(ctx, state.track.name, 150, 48, 17, "#bfe9f7", "left", 700);
  text(ctx, formatTime(state.raceTime), 150, 82, 20, "#ffffff", "left", 700);
  if (state.bestLap) text(ctx, "best " + formatTime(state.bestLap), 150, 104, 14, PALETTE.gold, "left", 700);

  // position, top-right
  panel(ctx, VIEW.w - 274, 20, 252, 92);
  text(ctx, "POS", VIEW.w - 252, 48, 21, PALETTE.gold);
  text(ctx, ordinal(state.playerRank), VIEW.w - 252, 88, 46,
    state.playerRank === 1 ? PALETTE.gold : PALETTE.paper);
  text(ctx, "of " + RACE.racers + " racers", VIEW.w - 140, 82, 17, "#bfe9f7", "left", 700);
  text(ctx, "★ " + player.coins + " coins", VIEW.w - 140, 104, 15, PALETTE.gold, "left", 700);

  drawItemSlot(ctx, state, time);
  drawSpeed(ctx, state);
  drawStandings(ctx, state);
  if (state.drifting || state.driftCharge > 0) drawDriftBar(ctx, state);
  if (state.banner && state.bannerTimer > 0 && state.phase === "race") drawBanner(ctx, state);
  if (player.shield > 0) text(ctx, "◎ SHIELD UP", VIEW.w / 2, 132, 19, "#8ff5ec", "center");
  if (player.magnet > 0) text(ctx, "✦ MAGNET", VIEW.w / 2, 156, 17, PALETTE.gold, "center");
  if (state.onShortcut) text(ctx, "★ SHORTCUT! ★", VIEW.w / 2, 104, 24, PALETTE.gold, "center");
}

function drawItemSlot(ctx, state, time) {
  const x = 26, y = VIEW.h - 148, w = 196, h = 122;
  panel(ctx, x, y, w, h, 0.85);
  text(ctx, "ITEM · SPACE", x + 16, y + 22, 14, PALETTE.gold, "left", 800);
  const player = state.player;
  if (player.roulette > 0) {
    const keys = Object.keys(ITEMS);
    const key = keys[Math.floor(time * 14) % keys.length];
    text(ctx, ITEMS[key].icon, x + w / 2, y + 66, 44, ITEMS[key].color, "center");
    text(ctx, "rolling…", x + w / 2, y + 102, 15, "#bfe9f7", "center", 700);
  } else if (player.item) {
    const item = ITEMS[player.item];
    const pulse = 1 + Math.sin(time * 5) * 0.05;
    ctx.save(); ctx.translate(x + w / 2, y + 62); ctx.scale(pulse, pulse);
    text(ctx, item.icon, 0, 0, 42, item.color, "center");
    ctx.restore();
    text(ctx, item.name, x + w / 2, y + 100, 16, PALETTE.paper, "center", 800);
  } else {
    text(ctx, "?", x + w / 2, y + 64, 40, "rgba(255,247,230,0.35)", "center");
    text(ctx, "drive through a ? box", x + w / 2, y + 100, 13.5, "#bfe9f7", "center", 700);
  }
}
function drawSpeed(ctx, state) {
  const kmh = Math.round(Math.abs(state.speed) / RACE.maxSpeed * 168);
  const x = VIEW.w - 248, y = VIEW.h - 148;
  panel(ctx, x, y, 222, 122, 0.85);
  text(ctx, String(kmh), x + 108, y + 58, 58, state.player.boost > 0 ? PALETTE.gold : PALETTE.paper, "center");
  text(ctx, "km/h", x + 108, y + 100, 16, "#bfe9f7", "center", 700);
  // speed arc
  ctx.save();
  ctx.strokeStyle = "rgba(255,247,230,0.25)"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x + 108, y + 62, 52, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  ctx.strokeStyle = state.player.boost > 0 ? "#ff8c42" : PALETTE.teal;
  ctx.beginPath();
  ctx.arc(x + 108, y + 62, 52, Math.PI * 0.85,
    Math.PI * 0.85 + clamp(Math.abs(state.speed) / 15600, 0, 1) * Math.PI * 1.3);
  ctx.stroke(); ctx.restore();
}
function drawStandings(ctx, state) {
  const x = VIEW.w - 196, y = 132;
  panel(ctx, x, y, 174, 8 * 27 + 34, 0.66);
  text(ctx, "STANDINGS", x + 14, y + 18, 13, PALETTE.gold, "left", 800);
  state.standings.forEach((racer, i) => {
    const ry = y + 44 + i * 27;
    if (racer.isPlayer) {
      ctx.fillStyle = "rgba(255,201,60,0.28)";
      roundRect(ctx, x + 6, ry - 12, 162, 24, 7); ctx.fill();
    }
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(x + 24, ry, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#17203d"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, (i + 1) + " " + racer.name, x + 40, ry, 15.5,
      racer.isPlayer ? PALETTE.gold : PALETTE.paper, "left", racer.isPlayer ? 900 : 700);
    if (racer.finished) text(ctx, "★", x + 156, ry, 14, PALETTE.paper, "center");
  });
}
function drawDriftBar(ctx, state) {
  const w = 340, x = VIEW.w / 2 - w / 2, y = VIEW.h - 52;
  panel(ctx, x - 12, y - 26, w + 24, 52, 0.8);
  text(ctx, state.driftTier >= 2 ? "DRIFT BOOST ×2 — RELEASE!" : state.driftTier === 1 ? "DRIFT BOOST — RELEASE!" : "DRIFTING…",
    VIEW.w / 2, y - 12, 16, state.driftTier ? PALETTE.gold : "#bfe9f7", "center", 800);
  ctx.fillStyle = "rgba(255,247,230,0.22)";
  roundRect(ctx, x, y + 2, w, 13, 7); ctx.fill();
  const fill = clamp(state.driftCharge / 1.7, 0, 1);
  ctx.fillStyle = state.driftTier >= 2 ? "#ff5d5d" : state.driftTier === 1 ? "#ff8c42" : PALETTE.teal;
  roundRect(ctx, x, y + 2, w * fill, 13, 7); ctx.fill();
}
function drawBanner(ctx, state) {
  const a = clamp(state.bannerTimer / 0.5, 0, 1);
  ctx.save(); ctx.globalAlpha = Math.min(1, a + 0.25);
  text(ctx, state.banner, VIEW.w / 2, 196, 52, PALETTE.gold, "center");
  if (state.bannerSub) text(ctx, state.bannerSub, VIEW.w / 2, 238, 21, PALETTE.paper, "center", 700);
  ctx.restore();
}
export function drawCountdown(ctx, state) {
  const t = state.countdown;
  const lights = t > 2.6 ? 1 : t > 1.8 ? 2 : t > 1.0 ? 3 : 0;
  panel(ctx, VIEW.w / 2 - 170, 120, 340, 128, 0.85);
  text(ctx, state.track.name.toUpperCase(), VIEW.w / 2, 152, 24, PALETTE.paper, "center");
  text(ctx, RACE.laps + " laps · 8 racers · items on", VIEW.w / 2, 180, 16, "#bfe9f7", "center", 700);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = lights > i ? "#ff5d5d" : "rgba(255,247,230,0.25)";
    ctx.beginPath(); ctx.arc(VIEW.w / 2 - 56 + i * 56, 218, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#17203d"; ctx.lineWidth = 3; ctx.stroke();
  }
  if (t <= 1.0) text(ctx, "GO!", VIEW.w / 2, 320, 84, "#3fae6a", "center");
}
export { text as hudText, panel as hudPanel };
