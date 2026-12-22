// Screen-space particles: drift smoke, boost flames, coin sparkles,
// shield pops and finish confetti. Capped so the frame stays cheap.
export class Particles {
  constructor() { this.list = []; }
  spawn(kind, x, y, n, color) {
    for (let i = 0; i < n && this.list.length < 420; i++) {
      const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 160;
      this.list.push({
        kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, ttl: 0.45 + Math.random() * 0.7,
        size: kind === "confetti" ? 5 + Math.random() * 6 : kind === "flame" ? 3 + Math.random() * 5 : 4 + Math.random() * 9,
        color: color || ["#ffc93c", "#ff5d5d", "#19c2b8", "#7b5cff"][i % 4],
        spin: Math.random() * Math.PI,
      });
    }
  }
  smoke(x, y) { this.spawn("smoke", x, y, 2, "rgba(240,240,245,0.75)"); }
  flames(x, y) { this.spawn("flame", x, y, 1, "#ff8c42"); }
  sparkle(x, y) { this.spawn("spark", x, y, 10, "#ffc93c"); }
  confetti(w) {
    for (let i = 0; i < 90; i++)
      this.list.push({ kind: "confetti", x: Math.random() * w, y: -20 - Math.random() * 180,
        vx: -40 + Math.random() * 80, vy: 90 + Math.random() * 130, life: 0, ttl: 3.2,
        size: 5 + Math.random() * 7, spin: Math.random() * Math.PI,
        color: ["#ffc93c", "#ff5d5d", "#19c2b8", "#7b5cff", "#3fae6a"][i % 5] });
  }
  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === "confetti") { p.vy += 60 * dt; p.spin += dt * 6; p.x += Math.sin(p.life * 5 + p.spin) * 40 * dt; }
      else if (p.kind === "smoke") { p.vy -= 90 * dt; p.size += 26 * dt; }
      else p.vy += 320 * dt;
    }
    this.list = this.list.filter((p) => p.life < p.ttl);
  }
  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.life / p.ttl;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a) * (p.kind === "smoke" ? 0.5 : 1);
      ctx.fillStyle = p.color;
      if (p.kind === "confetti") {
        ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
}
