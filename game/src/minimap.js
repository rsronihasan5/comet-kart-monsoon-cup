// Minimap: the track outline traced from its own curves, with every racer
// as a coloured dot so gaps and comebacks are visible at a glance.
import { VIEW } from "./config.js";
import { roundRect } from "./kart-art.js";

export function traceTrackOutline(track) {
  let heading = -Math.PI / 2, x = 0, y = 0;
  const points = [];
  for (const seg of track.segments) {
    heading += seg.curve * 0.0021;
    x += Math.cos(heading) * 1.6;
    y += Math.sin(heading) * 1.6;
    points.push({ x, y });
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of points) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { points, minX, maxX, minY, maxY };
}
export function drawMinimap(ctx, state) {
  const outline = state.outline;
  const boxW = 196, boxH = 196, boxX = 26, boxY = 132;
  ctx.save();
  ctx.fillStyle = "rgba(18,24,48,0.66)";
  roundRect(ctx, boxX, boxY, boxW, boxH, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,247,230,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  const scale = Math.min((boxW - 34) / (outline.maxX - outline.minX || 1),
    (boxH - 34) / (outline.maxY - outline.minY || 1));
  const toScreen = (p) => ({
    x: boxX + boxW / 2 + (p.x - (outline.minX + outline.maxX) / 2) * scale,
    y: boxY + boxH / 2 + (p.y - (outline.minY + outline.maxY) / 2) * scale,
  });
  ctx.strokeStyle = "rgba(255,247,230,0.9)"; ctx.lineWidth = 7; ctx.lineJoin = "round";
  ctx.beginPath();
  outline.points.forEach((p, i) => {
    const s = toScreen(p);
    i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = state.track.accent; ctx.lineWidth = 3;
  ctx.stroke();
  const start = toScreen(outline.points[0]);
  ctx.fillStyle = "#fff"; ctx.fillRect(start.x - 6, start.y - 3, 12, 6);
  const dotAt = (z, color, r, ring) => {
    const idx = Math.floor(((z % state.track.length) + state.track.length) % state.track.length
      / state.track.length * outline.points.length) % outline.points.length;
    const s = toScreen(outline.points[idx]);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
    if (ring) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke(); }
  };
  for (const rival of state.rivals) dotAt(rival.z, rival.color, 5, false);
  dotAt(state.position, "#2f6bff", 7.5, true);
  ctx.fillStyle = "#ffc93c";
  ctx.font = "800 12px 'Trebuchet MS', sans-serif"; ctx.textAlign = "left";
  ctx.fillText("TRACK MAP", boxX + 14, boxY + 20);
  ctx.restore();
}
