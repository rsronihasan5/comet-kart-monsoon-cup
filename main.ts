// Comet Kart hand-in program: copies game/ and screenshots/ into the
// output directory and writes dossier.json with the kit's buildDossier.
// The output directory itself is never removed — only its contents.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function cleanContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}
function copyTree(from: string, to: string): void {
  if (!existsSync(from)) throw new Error("missing " + from);
  cpSync(from, to, { recursive: true, dereference: false });
}

cleanContents(outputDir);
copyTree(join(root, "game"), join(outputDir, "game"));
copyTree(join(root, "screenshots"), join(outputDir, "screenshots"));

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Comet Kart dossier written:", dossier.length, "bytes");
