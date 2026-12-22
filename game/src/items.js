// Item system: position-weighted roulette so trailing racers get comebacks.
// Every item reads at a glance — icon, colour and a one-line promise.
export const ITEMS = {
  comet:  { name: "Comet Boost", icon: "»", color: "#ff8c42", blurb: "a long, loud shove of speed" },
  shield: { name: "Bubble Shield", icon: "◎", color: "#19c2b8", blurb: "blocks one hit, then pops" },
  jelly:  { name: "Jelly Slick", icon: "●", color: "#b565ff", blurb: "dropped behind you; spinners beware" },
  magnet: { name: "Magnet Fruit", icon: "✦", color: "#ffc93c", blurb: "pulls coins in and hums faster" },
  gust:   { name: "Monsoon Gust", icon: "≈", color: "#5fb6e8", blurb: "everyone ahead gets rained slow" },
  triple: { name: "Triple Comet", icon: "»»", color: "#ff5d5d", blurb: "three boosts, one glorious comeback" },
};

// Weights by race position (1st .. 8th): leaders defend, trailers attack.
const TABLE = [
  { jelly: 5, shield: 4, comet: 1 },
  { jelly: 3, shield: 3, comet: 3, magnet: 1 },
  { comet: 4, shield: 2, jelly: 2, magnet: 2 },
  { comet: 4, magnet: 3, shield: 1, jelly: 1, gust: 1 },
  { comet: 3, magnet: 2, gust: 3, triple: 2 },
  { triple: 4, gust: 3, comet: 3 },
  { triple: 5, gust: 3, comet: 2 },
  { triple: 6, gust: 4 },
];
export function rollItem(position, rand = Math.random) {
  const row = TABLE[Math.max(0, Math.min(7, position - 1))];
  let total = 0;
  for (const k in row) total += row[k];
  let pick = rand() * total;
  for (const k in row) { pick -= row[k]; if (pick <= 0) return k; }
  return "comet";
}
export function itemLabel(key) {
  const item = ITEMS[key];
  return item ? item.icon + " " + item.name : "—";
}
