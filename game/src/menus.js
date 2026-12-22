// Menus: title scene with the grid of karts, three track cards, pause,
// race results with cup points, and the final cup podium.
import { VIEW, PALETTE, KEYS_HELP, ordinal, formatTime } from "./config.js";
import { drawKart, roundRect } from "./kart-art.js";
import { hudText, hudPanel } from "./hud.js";
import { RIVALS, PLAYER } from "./rivals.js";

export const TRACK_CARDS = [
  { x: 92, y: 398, w: 348, h: 196 },
  { x: 466, y: 398, w: 348, h: 196 },
  { x: 840, y: 398, w: 348, h: 196 },
];
export function drawTitle(ctx, state, time, mouse) {
  // chequer ribbon
  for (let i = 0; i < 40; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? "#17203d" : "#fff7e6";
    ctx.fillRect(i * 32, j * 18, 32, 18);
  }
  hudText(ctx, "» COMET KART", VIEW.w / 2, 118, 92, "#ffffff", "center");
  hudText(ctx, "M O N S O O N   C U P", VIEW.w / 2, 182, 34, PALETTE.gold, "center");
  hudText(ctx, "8 racers · 3 tracks · drift boosts · comeback items · one gold shortcut per track",
    VIEW.w / 2, 222, 19, "#ffffff", "center", 700);
  // the whole grid, idling under the title
  const racers = [{ ...PLAYER, number: 1 }, ...RIVALS.map((r, i) => ({ ...r, number: i + 2 }))];
  racers.forEach((racer, i) => {
    const x = 150 + i * 140;
    const bob = Math.sin(time * 6 + i * 1.3) * 3;
    drawKart(ctx, x, 372 + bob, 118, racer, { number: racer.number, lean: Math.sin(time * 2 + i) * 0.4 });
    hudText(ctx, racer.name, x, 392, 15, "#ffffff", "center", 800);
  });
  state.tracks.forEach((track, i) => {
    const card = TRACK_CARDS[i];
    const hover = mouse.x > card.x && mouse.x < card.x + card.w && mouse.y > card.y && mouse.y < card.y + card.h;
    ctx.save();
    ctx.fillStyle = hover ? "rgba(255,247,230,0.97)" : "rgba(18,24,48,0.88)";
    roundRect(ctx, card.x, card.y, card.w, card.h, 18); ctx.fill();
    ctx.strokeStyle = track.accent; ctx.lineWidth = hover ? 5 : 3; ctx.stroke();
    ctx.fillStyle = track.accent;
    roundRect(ctx, card.x, card.y, card.w, 46, 18); ctx.fill();
    ctx.fillRect(card.x, card.y + 28, card.w, 18);
    hudText(ctx, track.cup.toUpperCase(), card.x + 20, card.y + 24, 15, "#17203d", "left", 900);
    hudText(ctx, (i + 1) + "", card.x + card.w - 30, card.y + 24, 26, "#17203d", "center");
    hudText(ctx, track.name, card.x + 20, card.y + 82, 30, hover ? "#17203d" : "#ffffff", "left");
    wrapText(ctx, track.blurb, card.x + 20, card.y + 118, card.w - 40, 18,
      hover ? "#3a4054" : "#bfe9f7", 16.5);
    hudText(ctx, track.lapsNote, card.x + 20, card.y + 168, 15.5, track.accent, "left", 800);
    const pts = state.cupPoints && state.cupPoints[i];
    if (pts != null) hudText(ctx, "cup pts so far: " + pts, card.x + card.w - 20, card.y + 168, 14,
      hover ? "#3a4054" : "#ffc93c", "right", 800);
    ctx.restore();
  });
  hudText(ctx, "Click a track (or press 1 · 2 · 3) to race the cup from there",
    VIEW.w / 2, 632, 19, "#ffffff", "center", 800);
  hudText(ctx, KEYS_HELP.map(([k, v]) => k + " " + v.split(" — ")[0]).join("   ·   "),
    VIEW.w / 2, 668, 15.5, "#dff4ff", "center", 700);
  hudText(ctx, "Watch the bubble over each rival: ◀ ▶ lane change · ★ item ready · ●! jelly coming · » boosting",
    VIEW.w / 2, 696, 15, PALETTE.gold, "center", 700);
}
function wrapText(ctx, str, x, y, maxW, lineH, color, size) {
  ctx.save();
  ctx.font = "700 " + size + "px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const words = str.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, yy); line = ""; yy += lineH;
    }
    line += word + " ";
  }
  if (line) ctx.fillText(line, x, yy);
  ctx.restore();
}
export function drawPause(ctx, state) {
  ctx.fillStyle = "rgba(10,14,30,0.62)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  hudPanel(ctx, VIEW.w / 2 - 300, 150, 600, 420, 0.94);
  hudText(ctx, "PAUSED", VIEW.w / 2, 208, 48, PALETTE.gold, "center");
  KEYS_HELP.forEach(([k, v], i) => {
    hudText(ctx, k, VIEW.w / 2 - 250, 272 + i * 34, 18, PALETTE.gold, "left", 800);
    hudText(ctx, v, VIEW.w / 2 - 90, 272 + i * 34, 18, "#ffffff", "left", 700);
  });
  hudText(ctx, "P resume · R restart race · M mute", VIEW.w / 2, 532, 17, "#bfe9f7", "center", 700);
}
export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
export function drawResults(ctx, state, time) {
  ctx.fillStyle = "rgba(10,14,30,0.45)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const isFinal = state.trackIndex >= 2;
  hudPanel(ctx, VIEW.w / 2 - 360, 74, 720, 560, 0.94);
  hudText(ctx, state.playerRank === 1 ? "★ YOU WIN " + state.track.name.toUpperCase() + "!"
    : ordinal(state.playerRank).toUpperCase() + " — " + state.track.name.toUpperCase(),
    VIEW.w / 2, 126, 38, PALETTE.gold, "center");
  hudText(ctx, "your time " + formatTime(state.finishTime) + " · best lap " + formatTime(state.bestLap)
    + " · ★ " + state.player.coins + " coins",
    VIEW.w / 2, 164, 18, "#bfe9f7", "center", 700);
  state.standings.forEach((racer, i) => {
    const y = 208 + i * 44;
    if (racer.isPlayer) {
      ctx.fillStyle = "rgba(255,201,60,0.25)";
      roundRect(ctx, VIEW.w / 2 - 330, y - 20, 660, 40, 10); ctx.fill();
    }
    hudText(ctx, ordinal(i + 1), VIEW.w / 2 - 300, y, 22, i === 0 ? PALETTE.gold : "#ffffff", "left");
    drawKart(ctx, VIEW.w / 2 - 196, y + 16, 52, racer, { number: racer.number });
    hudText(ctx, racer.name, VIEW.w / 2 - 150, y, 21, racer.isPlayer ? PALETTE.gold : "#ffffff", "left",
      racer.isPlayer ? 900 : 700);
    hudText(ctx, racer.finished ? formatTime(racer.finishTime) : "lap " + racer.lap,
      VIEW.w / 2 + 120, y, 18, "#bfe9f7", "left", 700);
    hudText(ctx, "+" + CUP_POINTS[i] + " pts", VIEW.w / 2 + 300, y, 19, PALETTE.gold, "right", 800);
  });
  const bob = Math.sin(time * 4) * 3;
  hudText(ctx, isFinal ? "ENTER — cup podium" : "ENTER — next track: " + state.tracks[state.trackIndex + 1].name,
    VIEW.w / 2, 592 + bob, 23, "#ffffff", "center");
}
export function drawPodium(ctx, state, time) {
  ctx.fillStyle = "rgba(10,14,30,0.5)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  hudText(ctx, "» MONSOON CUP CHAMPION »", VIEW.w / 2, 110, 46, PALETTE.gold, "center");
  const order = state.cupOrder;
  const podium = [order[1], order[0], order[2]];
  const heights = [150, 220, 110];
  podium.forEach((racer, i) => {
    if (!racer) return;
    const x = VIEW.w / 2 + (i - 1) * 270, baseY = 560, h = heights[i];
    ctx.fillStyle = ["#c0c8d8", "#ffc93c", "#e09a5a"][i];
    roundRect(ctx, x - 105, baseY - h, 210, h, 12); ctx.fill();
    ctx.strokeStyle = "#17203d"; ctx.lineWidth = 3; ctx.stroke();
    hudText(ctx, String([2, 1, 3][i]), x, baseY - h / 2, 64, "#17203d", "center");
    const bounce = i === 1 ? Math.abs(Math.sin(time * 5)) * 16 : Math.sin(time * 3 + i) * 4;
    drawKart(ctx, x, baseY - h - 6 - bounce, 170, racer, { number: racer.number, shield: i === 1 });
    hudText(ctx, racer.name + " · " + racer.cupPoints + " pts", x, baseY - h - 150 - bounce, 24,
      racer.isPlayer ? PALETTE.gold : "#ffffff", "center");
  });
  hudText(ctx, "ENTER — back to the title grid", VIEW.w / 2, 648, 22, "#ffffff", "center");
}
