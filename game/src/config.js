// Comet Kart — shared constants: screen, road geometry, race rules, palette.
export const VIEW = { w: 1280, h: 720 };
export const ROAD = {
  segmentLength: 200,      // world units per road segment
  rumbleLength: 3,         // segments per red/white rumble band
  roadWidth: 2100,         // half-width of the drivable surface
  lanes: 3,
  drawDistance: 110,       // segments projected each frame
  cameraHeight: 1150,
  cameraDepth: 0.84,       // 1 / tan(fov/2), tuned so karts read big
  playerZ: 0,              // filled in by physics from cameraDepth
  fogDensity: 5,
};
ROAD.playerZ = ROAD.cameraHeight * ROAD.cameraDepth;
export const RACE = {
  laps: 3,
  racers: 8,
  countdownSeconds: 3.6,
  maxSpeed: 12200,         // world units / second at full throttle
  offRoadLimit: 3600,
  boostSpeed: 15600,
  driftBoostSpeed: 14300,
};
export const KEYS_HELP = [
  ["↑ / W", "accelerate"], ["↓ / S", "brake / reverse"],
  ["← → / A D", "steer"], ["SHIFT", "drift — hold through a bend, release for boost"],
  ["SPACE", "use item"], ["P", "pause"], ["M", "mute"], ["R", "restart race"],
];
export const PALETTE = {
  ink: "#17203d", paper: "#fff7e6", gold: "#ffc93c", coral: "#ff5d5d",
  teal: "#19c2b8", violet: "#7b5cff", sky: "#79c7e3",
};
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const half1 = (w1 * pct) / 2, half2 = (w2 * pct) / 2;
  return !(x1 + half1 < x2 - half2 || x1 - half1 > x2 + half2);
}
export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return "--:--.-";
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}
export function ordinal(n) {
  return n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4)] || "th");
}
