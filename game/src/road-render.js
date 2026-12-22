// Pseudo-3D road renderer: projects segments ahead of the camera, paints
// rumble strips, lanes, the gold shortcut, boost chevrons and the start
// chequer, then hangs scenery, item boxes, coins, slicks and rival karts
// on their segments, far to near.
import { ROAD, VIEW, clamp } from "./config.js";
import { drawSprite, drawItemBox, drawCoin, drawJellySlick } from "./scenery.js";
import { drawKart, drawIntentBubble, roundRect } from "./kart-art.js";
import { intentGlyph } from "./rivals.js";

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = ROAD.cameraDepth / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW.w / 2 + p.screen.scale * p.camera.x * VIEW.w / 2);
  p.screen.y = Math.round(VIEW.h / 2 - p.screen.scale * p.camera.y * VIEW.h / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD.roadWidth * VIEW.w / 2);
}
function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function fogRect(ctx, y, h, alpha, color) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 0.92); ctx.fillStyle = color;
  ctx.fillRect(0, y, VIEW.w, h); ctx.restore();
}

export function renderRoad(ctx, state, time) {
  const { track, position, playerX, skyOffset, hillOffset } = state;
  const segments = track.segments, total = segments.length;
  const baseSegment = segments[Math.floor(position / ROAD.segmentLength) % total];
  const basePercent = (position % ROAD.segmentLength) / ROAD.segmentLength;
  const playerSegment = segments[Math.floor((position + ROAD.playerZ) / ROAD.segmentLength) % total];
  const playerPercent = ((position + ROAD.playerZ) % ROAD.segmentLength) / ROAD.segmentLength;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  let maxY = VIEW.h;
  let x = 0, dx = -(baseSegment.curve * basePercent);

  for (let n = 0; n < ROAD.drawDistance; n++) {
    const seg = segments[(baseSegment.index + n) % total];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / ROAD.drawDistance, 2) * 0.85;
    seg.clip = maxY;
    const camZ = position - (seg.looped ? track.length : 0);
    project(seg.p1, playerX * ROAD.roadWidth - x, playerY + ROAD.cameraHeight, camZ);
    project(seg.p2, playerX * ROAD.roadWidth - x - dx, playerY + ROAD.cameraHeight, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= ROAD.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegment(ctx, track, seg, time);
    maxY = seg.p1.screen.y;
  }
  // far to near: scenery, pickups, slicks, rival karts
  for (let n = ROAD.drawDistance - 1; n > 0; n--) {
    const seg = segments[(baseSegment.index + n) % total];
    for (const sprite of seg.sprites) {
      if (sprite.type === "banner") { drawGantry(ctx, track, seg); continue; }
      if (sprite.type === "itemGhost") continue;
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * sprite.offset * ROAD.roadWidth * VIEW.w / 2;
      const destY = seg.p1.screen.y;
      const destW = scale * VIEW.w / 2 * 760 * sprite.scale;
      if (destY > seg.clip + destW) continue;
      drawSprite(ctx, sprite, destX, destY, Math.min(destW, 620), time);
    }
    if (seg.itemBox && seg.itemBox.taken <= 0) {
      const scale = seg.p1.screen.scale;
      const bx = seg.p1.screen.x + scale * seg.itemBox.offset * ROAD.roadWidth * VIEW.w / 2;
      const bw = clamp(scale * VIEW.w / 2 * 300, 4, 130);
      if (seg.p1.screen.y <= seg.clip + bw) drawItemBox(ctx, bx, seg.p1.screen.y - bw * 0.75, bw, time);
    }
    for (const coin of seg.coins) {
      if (coin.taken) continue;
      const scale = seg.p1.screen.scale;
      const cx = seg.p1.screen.x + scale * coin.offset * ROAD.roadWidth * VIEW.w / 2;
      const cw = clamp(scale * VIEW.w / 2 * 150, 3, 70);
      if (seg.p1.screen.y <= seg.clip + cw) drawCoin(ctx, cx, seg.p1.screen.y - cw * 0.7, cw, time);
    }
    for (const slick of seg.slicks) {
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + scale * slick.offset * ROAD.roadWidth * VIEW.w / 2;
      const sw = clamp(scale * VIEW.w / 2 * 340, 4, 170);
      if (seg.p1.screen.y <= seg.clip + sw) drawJellySlick(ctx, sx, seg.p1.screen.y, sw, time);
    }
    for (const rival of seg.karts) {
      const scale = seg.p1.screen.scale;
      const kx = seg.p1.screen.x + scale * rival.offset * ROAD.roadWidth * VIEW.w / 2;
      const kw = clamp(scale * VIEW.w / 2 * 580, 6, 460);
      const ky = seg.p1.screen.y + Math.sin(time * 9 + rival.wobble) * kw * 0.012;
      if (ky > seg.clip + kw * 0.4) continue;
      drawKart(ctx, kx, ky, kw, rival, {
        lean: rival.laneTarget - rival.offset,
        shield: rival.shield > 0,
        number: rival.number,
        spinAngle: rival.spin > 0 ? (1.4 - rival.spin) * 9 : 0,
      });
      if (kw > 52) drawIntentBubble(ctx, kx, ky - kw * 0.92, intentGlyph(rival), clamp(kw / 150, 0.7, 1.25));
      if (kw > 90) {
        ctx.save();
        ctx.font = "900 " + clamp(kw * 0.11, 11, 20) + "px 'Trebuchet MS', sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4; ctx.strokeStyle = "rgba(23,32,61,0.85)";
        ctx.strokeText(rival.name, kx, ky + kw * 0.16);
        ctx.fillStyle = "#fff7e6"; ctx.fillText(rival.name, kx, ky + kw * 0.16);
        ctx.restore();
      }
    }
    fogRect(ctx, seg.p1.screen.y, seg.p2.screen.y - seg.p1.screen.y + 2, seg.fog * 0.55, track.fog);
  }
  return { playerSegment, playerY };
}

function drawSegment(ctx, track, seg, time) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const band = Math.floor(seg.index / ROAD.rumbleLength) % 2;
  // ground
  ctx.fillStyle = track.ground[band];
  ctx.fillRect(0, p2.y, VIEW.w, p1.y - p2.y);
  // shortcut surface: a gold ribbon on one side, clearly drivable
  if (seg.shortcut) {
    const s = seg.shortcut;
    const inner1 = p1.x + s * p1.w * 0.98, outer1 = p1.x + s * p1.w * 1.62;
    const inner2 = p2.x + s * p2.w * 0.98, outer2 = p2.x + s * p2.w * 1.62;
    polygon(ctx, inner1, p1.y, outer1, p1.y, outer2, p2.y, inner2, p2.y,
      band ? "#e8a93c" : "#f4bc4e");
  }
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, track.rumble[band]);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, track.rumble[band]);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, track.road[band]);
  if (seg.startLine) drawChequer(ctx, p1, p2, seg.index);
  if (band === 0) {
    const lw1 = p1.w / 46, lw2 = p2.w / 46;
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        p1.x + laneX * p1.w - lw1, p1.y, p1.x + laneX * p1.w + lw1, p1.y,
        p2.x + laneX * p2.w + lw2, p2.y, p2.x + laneX * p2.w - lw2, p2.y, track.lane);
    }
  }
  if (seg.boostPad) {
    const bx1 = p1.x + seg.boostPad.offset * p1.w, bx2 = p2.x + seg.boostPad.offset * p2.w;
    const bw1 = p1.w * 0.3, bw2 = p2.w * 0.3;
    const pulse = 0.72 + Math.sin(time * 8 + seg.index) * 0.28;
    ctx.save(); ctx.globalAlpha = pulse;
    polygon(ctx, bx1 - bw1, p1.y, bx1 + bw1, p1.y, bx2 + bw2, p2.y, bx2 - bw2, p2.y, "#19c2b8");
    polygon(ctx, bx1 - bw1 * 0.55, p1.y, bx1, p1.y - (p1.y - p2.y) * 0.0, bx2, p2.y, bx2 - bw2 * 0.55, p2.y, "#b8fff4");
    ctx.restore();
  }
}
function drawChequer(ctx, p1, p2, index) {
  const cols = 10;
  for (let c = 0; c < cols; c++) {
    const x1 = p1.x - p1.w + (2 * p1.w * c) / cols, x1b = p1.x - p1.w + (2 * p1.w * (c + 1)) / cols;
    const x2 = p2.x - p2.w + (2 * p2.w * c) / cols, x2b = p2.x - p2.w + (2 * p2.w * (c + 1)) / cols;
    polygon(ctx, x1, p1.y, x1b, p1.y, x2b, p2.y, x2, p2.y,
      (c + index) % 2 ? "#17203d" : "#fff7e6");
  }
}
function drawGantry(ctx, track, seg) {
  const p = seg.p1.screen;
  if (p.w < 26 || p.w > 760 || p.y > seg.clip + p.w) return;
  const top = p.y - p.w * 1.05, postW = Math.max(3, p.w * 0.045);
  ctx.fillStyle = "#232a52";
  ctx.fillRect(p.x - p.w * 1.18, top, postW, p.y - top);
  ctx.fillRect(p.x + p.w * 1.18 - postW, top, postW, p.y - top);
  ctx.fillStyle = track.accent;
  roundRect(ctx, p.x - p.w * 1.22, top - p.w * 0.3, p.w * 2.44, p.w * 0.34, p.w * 0.05); ctx.fill();
  ctx.strokeStyle = "#17203d"; ctx.lineWidth = Math.max(1.5, p.w * 0.012); ctx.stroke();
  ctx.fillStyle = "#17203d";
  ctx.font = "900 " + clamp(p.w * 0.19, 8, 44) + "px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("★ " + track.banner + " ★", p.x, top - p.w * 0.13);
  // pennant flags under the beam
  const cols = ["#ff5d5d", "#ffc93c", "#19c2b8", "#7b5cff"];
  for (let i = 0; i < 12; i++) {
    const fx = p.x - p.w * 1.1 + (p.w * 2.2 * i) / 11;
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath(); ctx.moveTo(fx, top + p.w * 0.05); ctx.lineTo(fx + p.w * 0.13, top + p.w * 0.05);
    ctx.lineTo(fx + p.w * 0.065, top + p.w * 0.2); ctx.closePath(); ctx.fill();
  }
}
