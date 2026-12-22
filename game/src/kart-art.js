// Kart drawing: one chunky rear-view kart, recoloured per racer, with a
// helmeted driver, spinning wheels, exhausts and a readable intent bubble.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const h = w * 0.72;
  const lean = opts.lean || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean * 0.06);
  if (opts.spinAngle) ctx.rotate(opts.spinAngle);
  // shadow
  ctx.fillStyle = "rgba(10,14,30,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // rear wheels
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#1c1f2b";
    roundRect(ctx, side * w * 0.42 - w * 0.11, -h * 0.34, w * 0.22, h * 0.36, w * 0.06); ctx.fill();
    ctx.fillStyle = "#cfd6e4";
    ctx.beginPath(); ctx.arc(side * w * 0.42, -h * 0.16, w * 0.055, 0, Math.PI * 2); ctx.fill();
    // front wheels peeking out
    ctx.fillStyle = "#262a38";
    roundRect(ctx, side * w * 0.34 - w * 0.07, -h * 0.52, w * 0.14, h * 0.24, w * 0.04); ctx.fill();
  }
  // body shell
  const grad = ctx.createLinearGradient(0, -h, 0, 0);
  grad.addColorStop(0, lighten(racer.color, 46));
  grad.addColorStop(0.55, racer.color);
  grad.addColorStop(1, darken(racer.color, 38));
  ctx.fillStyle = grad;
  roundRect(ctx, -w * 0.4, -h * 0.62, w * 0.8, h * 0.5, w * 0.14); ctx.fill();
  // nose cone + stripe
  ctx.fillStyle = darken(racer.color, 18);
  roundRect(ctx, -w * 0.2, -h * 0.78, w * 0.4, h * 0.24, w * 0.1); ctx.fill();
  ctx.fillStyle = "rgba(255,247,230,0.92)";
  roundRect(ctx, -w * 0.055, -h * 0.78, w * 0.11, h * 0.62, w * 0.04); ctx.fill();
  // seat + driver torso
  ctx.fillStyle = "#232a52";
  roundRect(ctx, -w * 0.21, -h * 0.98, w * 0.42, h * 0.42, w * 0.09); ctx.fill();
  ctx.fillStyle = darken(racer.color, 55);
  roundRect(ctx, -w * 0.16, -h * 0.94, w * 0.32, h * 0.3, w * 0.08); ctx.fill();
  // arms to the wheel
  ctx.strokeStyle = darken(racer.color, 55);
  ctx.lineWidth = Math.max(2, w * 0.07); ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.15, -h * 0.86);
    ctx.lineTo(side * w * 0.24, -h * 0.66 + lean * side * h * 0.03);
    ctx.stroke();
  }
  // helmet with visor stripe and comet tail
  const hy = -h * 1.02, hr = w * 0.15;
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.color;
  ctx.beginPath(); ctx.arc(0, hy, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillRect(-hr * 0.18, hy - hr, hr * 0.36, hr * 0.7);
  ctx.fillStyle = darken(racer.helmet, 34);
  ctx.beginPath(); ctx.arc(0, hy, hr, Math.PI * 0.08, Math.PI * 0.92); ctx.fill();
  ctx.fillStyle = "#17203d";
  roundRect(ctx, -hr * 0.78, hy - hr * 0.12, hr * 1.56, hr * 0.34, hr * 0.16); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  roundRect(ctx, -hr * 0.6, hy - hr * 0.05, hr * 0.5, hr * 0.12, hr * 0.06); ctx.fill();
  // exhausts
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#8b93a8";
    roundRect(ctx, side * w * 0.17 - w * 0.045, -h * 0.2, w * 0.09, h * 0.16, w * 0.03); ctx.fill();
    ctx.fillStyle = "#3a4054";
    ctx.beginPath(); ctx.ellipse(side * w * 0.17, -h * 0.05, w * 0.035, h * 0.045, 0, 0, Math.PI * 2); ctx.fill();
  }
  // number roundel
  ctx.fillStyle = "#fff7e6";
  ctx.beginPath(); ctx.arc(0, -h * 0.4, w * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#17203d";
  ctx.font = "900 " + Math.max(9, w * 0.13) + "px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(opts.number || ""), 0, -h * 0.4);
  ctx.restore();
  if (opts.shield) drawShieldBubble(ctx, x, y - h * 0.55, w * 0.58);
}
export function drawShieldBubble(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "rgba(190,255,248,0.10)");
  g.addColorStop(0.8, "rgba(25,194,184,0.16)");
  g.addColorStop(1, "rgba(25,194,184,0.55)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(140,255,244,0.9)"; ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.45, r * 0.2, r * 0.1, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawIntentBubble(ctx, x, y, glyph, scale = 1) {
  if (!glyph) return;
  const w = Math.max(30, glyph.length * 17) * scale, h = 30 * scale;
  ctx.save();
  ctx.fillStyle = "rgba(255,247,230,0.96)";
  ctx.strokeStyle = "#17203d"; ctx.lineWidth = 2.5 * scale;
  roundRect(ctx, x - w / 2, y - h, w, h, 9 * scale); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6 * scale, y - 1); ctx.lineTo(x + 6 * scale, y - 1); ctx.lineTo(x, y + 9 * scale);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#17203d";
  ctx.font = "900 " + 17 * scale + "px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(glyph, x, y - h / 2 + 1);
  ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return "rgb(" + c(n >> 16) + "," + c((n >> 8) & 255) + "," + c(n & 255) + ")";
}
export const lighten = (hex, amt) => shade(hex, amt);
export const darken = (hex, amt) => shade(hex, -amt);
