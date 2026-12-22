// Trackside scenery and sky backdrops, all drawn with canvas shapes:
// palms and boats at the harbor, torches on the volcano, aurora over snow.
import { VIEW } from "./config.js";
import { roundRect } from "./kart-art.js";

export function drawBackdrop(ctx, track, skyOffset, hillOffset, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h * 0.62);
  g.addColorStop(0, track.sky[0]); g.addColorStop(0.62, track.sky[1]); g.addColorStop(1, track.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (track.backdrop === "harbor") harborSky(ctx, skyOffset, hillOffset, time);
  else if (track.backdrop === "volcano") volcanoSky(ctx, skyOffset, hillOffset, time);
  else auroraSky(ctx, skyOffset, hillOffset, time);
}
function sun(ctx, x, y, r, color) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function cloud(ctx, x, y, s, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = "#ffffff";
  for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function ridge(ctx, offset, baseY, amp, color, seed) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = baseY - Math.abs(Math.sin((x + offset) * 0.004 + seed)) * amp
      - Math.sin((x + offset) * 0.013 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.h); ctx.closePath(); ctx.fill();
}
function harborSky(ctx, sky, hill, time) {
  sun(ctx, 1050 - (sky % 200), 120, 44, "rgba(255,214,120,0.85)");
  for (let i = 0; i < 6; i++) cloud(ctx, ((i * 280 - sky * 0.4) % 1500 + 1500) % 1500 - 110, 70 + (i % 3) * 46, 1 + (i % 2) * 0.5, 0.9);
  ridge(ctx, hill, 430, 120, "#4d8f7b", 1.7);
  // lighthouse on the headland
  const lx = 180 - (hill % 60);
  ctx.fillStyle = "#fff7e6"; ctx.fillRect(lx, 238, 34, 150);
  ctx.fillStyle = "#ff5d5d";
  ctx.fillRect(lx, 268, 34, 26); ctx.fillRect(lx, 322, 34, 26);
  ctx.fillStyle = "#17203d"; ctx.fillRect(lx - 4, 218, 42, 22);
  ctx.fillStyle = "#ffc93c"; ctx.fillRect(lx + 8, 222, 18, 14);
  const beam = 0.5 + Math.sin(time * 0.9) * 0.5;
  ctx.fillStyle = "rgba(255,220,130," + (0.10 + beam * 0.12) + ")";
  ctx.beginPath(); ctx.moveTo(lx + 26, 229); ctx.lineTo(lx + 420, 170); ctx.lineTo(lx + 420, 300); ctx.closePath(); ctx.fill();
  ridge(ctx, hill * 1.7, 478, 70, "#2f7d5c", 4.2);
}
function volcanoSky(ctx, sky, hill, time) {
  sun(ctx, 240 - (sky % 160), 150, 52, "rgba(255,150,90,0.9)");
  for (let i = 0; i < 5; i++) cloud(ctx, ((i * 330 - sky * 0.35) % 1500 + 1500) % 1500 - 110, 60 + (i % 2) * 52, 1.2, 0.35);
  // the volcano itself, lava seam pulsing
  const vx = 880 - (hill % 80);
  ctx.fillStyle = "#4a3358";
  ctx.beginPath(); ctx.moveTo(vx - 330, 470); ctx.lineTo(vx - 60, 190); ctx.lineTo(vx + 60, 190); ctx.lineTo(vx + 330, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff6b35";
  ctx.beginPath(); ctx.ellipse(vx, 192, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,140,60," + (0.65 + Math.sin(time * 2.2) * 0.3) + ")";
  ctx.lineWidth = 7; ctx.beginPath();
  ctx.moveTo(vx - 8, 200); ctx.quadraticCurveTo(vx + 40, 300, vx + 6, 430); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const px = vx + Math.sin(time * 0.7 + i * 2.1) * 26, py = 170 - ((time * 26 + i * 34) % 130);
    ctx.fillStyle = "rgba(240,225,220," + (0.5 - (170 - py) / 340) + ")";
    ctx.beginPath(); ctx.arc(px, py, 13 + (170 - py) * 0.16, 0, Math.PI * 2); ctx.fill();
  }
  ridge(ctx, hill, 462, 90, "#5d3a4a", 2.9);
  ridge(ctx, hill * 1.6, 500, 56, "#3f2a3a", 5.1);
}
function auroraSky(ctx, sky, hill, time) {
  ctx.fillStyle = "#f4f8ff";
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 - sky * 0.2) % VIEW.w, y = (i * 61) % 300;
    ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 16;
    ctx.fillRect((x + VIEW.w) % VIEW.w, y, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = "#f7f3df"; ctx.beginPath(); ctx.arc(1120 - (sky % 120), 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1d3a6e"; ctx.beginPath(); ctx.arc(1106 - (sky % 120), 86, 30, 0, Math.PI * 2); ctx.fill();
  // aurora ribbons
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 24) {
      const y = 92 + band * 44 + Math.sin(x * 0.006 + time * 0.55 + band * 1.7) * 34;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = VIEW.w; x >= 0; x -= 24) {
      const y = 168 + band * 44 + Math.sin(x * 0.006 + time * 0.55 + band * 1.7) * 34;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = ["rgba(80,255,190,0.20)", "rgba(90,200,255,0.15)", "rgba(190,120,255,0.12)"][band];
    ctx.fill();
  }
  ridge(ctx, hill, 452, 130, "#33507e", 3.3);
  ridge(ctx, hill * 1.6, 496, 66, "#223c66", 6.0);
}

// One trackside sprite, drawn at screen x/y with pixel width w.
export function drawSprite(ctx, sprite, x, y, w, time) {
  const h = w;
  ctx.save(); ctx.translate(x, y);
  switch (sprite.type) {
    case "palm": {
      ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = w * 0.07; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w * 0.1, -h * 0.55, w * 0.24, -h * 0.86); ctx.stroke();
      ctx.strokeStyle = "#2e9e5b"; ctx.lineWidth = w * 0.055;
      for (let i = 0; i < 6; i++) {
        const a = -0.4 - i * 0.5;
        ctx.beginPath(); ctx.moveTo(w * 0.24, -h * 0.86);
        ctx.quadraticCurveTo(w * 0.24 + Math.cos(a) * w * 0.4, -h * 0.86 + Math.sin(a) * h * 0.34 - h * 0.12,
          w * 0.24 + Math.cos(a) * w * 0.62, -h * 0.86 + Math.sin(a) * h * 0.4 + h * 0.16);
        ctx.stroke();
      }
      ctx.fillStyle = "#6b4423";
      ctx.beginPath(); ctx.arc(w * 0.18, -h * 0.8, w * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.3, -h * 0.79, w * 0.055, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "pine": {
      ctx.fillStyle = "#5a3d26"; ctx.fillRect(-w * 0.045, -h * 0.2, w * 0.09, h * 0.2);
      for (let i = 0; i < 3; i++) {
        const tw = w * (0.78 - i * 0.2), ty = -h * (0.16 + i * 0.26);
        ctx.fillStyle = ["#1f6e4a", "#26855a", "#2f9e6a"][i];
        ctx.beginPath(); ctx.moveTo(-tw / 2, ty); ctx.lineTo(0, ty - h * 0.42); ctx.lineTo(tw / 2, ty); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath(); ctx.moveTo(-tw * 0.2, ty - h * 0.3); ctx.lineTo(0, ty - h * 0.42); ctx.lineTo(tw * 0.2, ty - h * 0.3); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case "boat": {
      ctx.fillStyle = "#b8523a";
      ctx.beginPath(); ctx.moveTo(-w * 0.5, -h * 0.16); ctx.lineTo(w * 0.5, -h * 0.16);
      ctx.lineTo(w * 0.34, 0); ctx.lineTo(-w * 0.34, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#6b4423"; ctx.lineWidth = w * 0.045;
      ctx.beginPath(); ctx.moveTo(0, -h * 0.16); ctx.lineTo(0, -h * 0.92); ctx.stroke();
      ctx.fillStyle = "#fff7e6";
      ctx.beginPath(); ctx.moveTo(w * 0.04, -h * 0.9); ctx.lineTo(w * 0.04, -h * 0.24); ctx.lineTo(w * 0.42, -h * 0.24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#19c2b8";
      ctx.beginPath(); ctx.moveTo(-w * 0.04, -h * 0.82); ctx.lineTo(-w * 0.04, -h * 0.24); ctx.lineTo(-w * 0.34, -h * 0.24); ctx.closePath(); ctx.fill();
      break;
    }
    case "lamp": {
      ctx.strokeStyle = "#2b3350"; ctx.lineWidth = w * 0.06;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.9); ctx.stroke();
      const glow = ctx.createRadialGradient(0, -h * 0.94, 2, 0, -h * 0.94, w * 0.4);
      glow.addColorStop(0, "rgba(255,220,140,0.95)"); glow.addColorStop(1, "rgba(255,220,140,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.09, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "torch": {
      ctx.strokeStyle = "#4a3220"; ctx.lineWidth = w * 0.07;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.62); ctx.stroke();
      const flick = Math.sin(time * 11 + x) * w * 0.03;
      const flame = ctx.createRadialGradient(flick, -h * 0.78, 2, flick, -h * 0.78, w * 0.34);
      flame.addColorStop(0, "rgba(255,230,160,1)"); flame.addColorStop(0.5, "rgba(255,140,60,0.85)");
      flame.addColorStop(1, "rgba(255,90,40,0)");
      ctx.fillStyle = flame;
      ctx.beginPath(); ctx.ellipse(flick, -h * 0.78, w * 0.2, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "rock": {
      ctx.fillStyle = "#7a7f92";
      ctx.beginPath(); ctx.moveTo(-w * 0.5, 0); ctx.lineTo(-w * 0.3, -h * 0.52); ctx.lineTo(w * 0.05, -h * 0.72);
      ctx.lineTo(w * 0.42, -h * 0.4); ctx.lineTo(w * 0.5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#9aa0b5";
      ctx.beginPath(); ctx.moveTo(-w * 0.3, -h * 0.52); ctx.lineTo(w * 0.05, -h * 0.72); ctx.lineTo(w * 0.1, -h * 0.2); ctx.lineTo(-w * 0.2, -h * 0.1); ctx.closePath(); ctx.fill();
      break;
    }
    case "cactus": {
      ctx.fillStyle = "#2e9e5b"; ctx.strokeStyle = "#2e9e5b"; ctx.lineCap = "round";
      ctx.lineWidth = w * 0.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.8); ctx.stroke();
      ctx.lineWidth = w * 0.13;
      ctx.beginPath(); ctx.moveTo(0, -h * 0.5); ctx.lineTo(-w * 0.3, -h * 0.5); ctx.lineTo(-w * 0.3, -h * 0.72); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -h * 0.62); ctx.lineTo(w * 0.3, -h * 0.62); ctx.lineTo(w * 0.3, -h * 0.86); ctx.stroke();
      ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.arc(0, -h * 0.86, w * 0.07, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "crate": {
      ctx.fillStyle = "#b07a45"; ctx.fillRect(-w * 0.34, -h * 0.55, w * 0.68, h * 0.55);
      ctx.strokeStyle = "#7d5327"; ctx.lineWidth = w * 0.045;
      ctx.strokeRect(-w * 0.34, -h * 0.55, w * 0.68, h * 0.55);
      ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.55); ctx.lineTo(w * 0.34, 0);
      ctx.moveTo(w * 0.34, -h * 0.55); ctx.lineTo(-w * 0.34, 0); ctx.stroke();
      break;
    }
    case "buoy": {
      ctx.fillStyle = "#ff5d5d";
      ctx.beginPath(); ctx.moveTo(-w * 0.3, 0); ctx.lineTo(0, -h * 0.66); ctx.lineTo(w * 0.3, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff7e6"; ctx.fillRect(-w * 0.17, -h * 0.36, w * 0.34, h * 0.13);
      break;
    }
    case "snowman": {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(0, -h * 0.2, w * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -h * 0.58, w * 0.21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff8c42";
      ctx.beginPath(); ctx.moveTo(0, -h * 0.58); ctx.lineTo(w * 0.3, -h * 0.53); ctx.lineTo(0, -h * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#17203d";
      ctx.beginPath(); ctx.arc(-w * 0.07, -h * 0.64, w * 0.03, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.07, -h * 0.64, w * 0.03, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff5d5d"; ctx.fillRect(-w * 0.16, -h * 0.44, w * 0.32, h * 0.09);
      break;
    }
    case "sign": {
      ctx.fillStyle = "#5a3d26"; ctx.fillRect(-w * 0.04, -h * 0.55, w * 0.08, h * 0.55);
      ctx.fillStyle = "#ffc93c";
      roundRect(ctx, -w * 0.52, -h * 0.98, w * 1.04, h * 0.46, w * 0.08); ctx.fill();
      ctx.strokeStyle = "#17203d"; ctx.lineWidth = Math.max(2, w * 0.035); ctx.stroke();
      ctx.fillStyle = "#17203d";
      ctx.font = "900 " + w * 0.3 + "px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(sprite.text || "▶", 0, -h * 0.75);
      break;
    }
    case "banner": {
      // overhead gantry handled by the road renderer (needs road width)
      break;
    }
    default: {
      ctx.fillStyle = "#3fae6a";
      ctx.beginPath(); ctx.arc(0, -h * 0.4, w * 0.36, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
export function drawItemBox(ctx, x, y, w, time) {
  const bob = Math.sin(time * 3.4 + x * 0.01) * w * 0.08;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(time * 2.2) * 0.14);
  const g = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
  g.addColorStop(0, "#8ff5ec"); g.addColorStop(0.5, "#19c2b8"); g.addColorStop(1, "#7b5cff");
  ctx.fillStyle = g;
  roundRect(ctx, -w / 2, -w / 2, w, w, w * 0.18); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = Math.max(2, w * 0.05); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 " + w * 0.72 + "px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("?", 0, w * 0.03);
  ctx.restore();
}
export function drawCoin(ctx, x, y, w, time) {
  const squash = Math.abs(Math.cos(time * 4 + x * 0.02));
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "#ffc93c";
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5 * (0.25 + squash * 0.75), w * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#d99a16"; ctx.lineWidth = Math.max(1.5, w * 0.07); ctx.stroke();
  ctx.fillStyle = "#fff3cf";
  ctx.font = "900 " + w * 0.55 + "px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (squash > 0.4) ctx.fillText("★", 0, 1);
  ctx.restore();
}
export function drawJellySlick(ctx, x, y, w, time) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(140,70,220,0.88)";
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(220,180,255,0.9)";
  ctx.beginPath(); ctx.ellipse(-w * 0.18, -w * 0.05, w * 0.16, w * 0.06, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "900 " + w * 0.3 + "px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("●", w * 0.16, w * 0.08 + Math.sin(time * 6) * 1.5);
  ctx.restore();
}
