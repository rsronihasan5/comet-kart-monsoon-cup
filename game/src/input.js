// Keyboard + mouse input. Keys are tracked as held state; one-shot actions
// (item, pause, mute, restart) are queued for the game loop to consume.
export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.queue = [];
    this.mouse = { x: 0, y: 0, clicked: false };
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === " ") this.queue.push("item");
        if (k === "p" || k === "escape") this.queue.push("pause");
        if (k === "m") this.queue.push("mute");
        if (k === "r") this.queue.push("restart");
        if (k === "enter") this.queue.push("confirm");
        if (k === "1" || k === "2" || k === "3") this.queue.push("track" + k);
      }
      this.held.add(k);
    });
    window.addEventListener("keyup", (e) => this.held.delete(e.key.toLowerCase()));
    canvas.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener("mousedown", () => { this.mouse.clicked = true; this.queue.push("click"); });
  }
  get up() { return this.held.has("arrowup") || this.held.has("w"); }
  get down() { return this.held.has("arrowdown") || this.held.has("s"); }
  get left() { return this.held.has("arrowleft") || this.held.has("a"); }
  get right() { return this.held.has("arrowright") || this.held.has("d"); }
  get drift() { return this.held.has("shift"); }
  take(action) {
    const i = this.queue.indexOf(action);
    if (i < 0) return false;
    this.queue.splice(i, 1);
    return true;
  }
  drain() { const q = this.queue; this.queue = []; return q; }
}
