// Seven named rivals. Each has a colour, a driving habit and a telegraphed
// intent bubble, so the player can read the plan and counter it.
export const RIVALS = [
  { name: "Pippa",  color: "#ff5d5d", helmet: "#fff7e6", skill: 0.965, habit: "apex",    taunt: "Pippa hugs the apex" },
  { name: "Boro",   color: "#19c2b8", helmet: "#17203d", skill: 0.945, habit: "blocker", taunt: "Boro guards the middle" },
  { name: "Suki",   color: "#ffc93c", helmet: "#ff5d5d", skill: 0.955, habit: "drifter", taunt: "Suki drifts early" },
  { name: "Mango",  color: "#ff8c42", helmet: "#19c2b8", skill: 0.925, habit: "coins",   taunt: "Mango chases coins" },
  { name: "Vesper", color: "#7b5cff", helmet: "#ffc93c", skill: 0.975, habit: "apex",    taunt: "Vesper never lifts" },
  { name: "Tillo",  color: "#3fae6a", helmet: "#fff7e6", skill: 0.915, habit: "slick",   taunt: "Tillo drops jelly" },
  { name: "Nixie",  color: "#5fb6e8", helmet: "#7b5cff", skill: 0.935, habit: "drifter", taunt: "Nixie loves the cut" },
];
export const PLAYER = { name: "You", color: "#2f6bff", helmet: "#ffc93c" };

export function makeRival(def, gridSlot) {
  return {
    ...def, isPlayer: false,
    z: -gridSlot * 900,            // staggered grid behind the line
    offset: (gridSlot % 2 === 0 ? -0.45 : 0.45),
    speed: 0, lap: 1, finished: false, finishTime: null,
    laneTarget: 0, intent: "ready", intentTimer: 0,
    item: null, itemTimer: 0, shield: 0, spin: 0, boost: 0, slow: 0,
    coins: 0, wobble: Math.random() * Math.PI * 2,
  };
}
// The bubble over a rival kart: what it is about to do, in one glyph.
export function intentGlyph(rival) {
  if (rival.spin > 0) return "✶";
  if (rival.boost > 0) return "»";
  if (rival.shield > 0) return "◎";
  if (rival.item === "jelly") return "●!";
  if (rival.item) return "★";
  if (rival.intent === "left") return "◀";
  if (rival.intent === "right") return "▶";
  if (rival.intent === "drift") return "≈";
  return "";
}
export function progressOf(racer, trackLength) {
  return (racer.lap - 1) * trackLength + racer.z;
}
export function rankRacers(racers, trackLength) {
  return [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return progressOf(b, trackLength) - progressOf(a, trackLength);
  });
}
