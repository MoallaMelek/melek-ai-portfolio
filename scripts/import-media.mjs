// Converts screenshots from the project repositories into the site's WebP files.
// Usage: node scripts/import-media.mjs <folder holding the cloned repositories>
import { existsSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const from = process.argv[2];
if (!from) throw new Error("Give the folder that holds the cloned repositories.");
const to = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "projects");
const V = "Declic-AI-Music-Learning/docs/assets/visite/";
const H = "Hydra-Agent-Orchestrator/docs/media/";
const jobs = [
  [V + "r-audio.jpg", "declic/transcription"],
  [V + "r-piano.jpg", "declic/fingering"],
  [V + "r-scan.jpg", "declic/score"],
  [V + "r-ensemble.jpg", "declic/ensemble"],
  [V + "prediction.jpg", "declic/prediction"],
  [V + "r-guitare.jpg", "declic/guitar"],
  [H + "mission-network.png", "hydra/mission"],
  [H + "check-explained.png", "hydra/check"],
  [H + "ready-to-accept.png", "hydra/accept"],
  [H + "acceptance-blocked.png", "hydra/blocked"],
  [H + "home-explain.png", "hydra/home"],
  ["GestBot/docs/images/studio_live.png", "gestbot/live"],
  ["GestBot/docs/images/studio_apprendre.png", "gestbot/learn"],
  ["agent-crash-lab/docs/assets/viewer-matrix-light.png", "agent-crash-lab/matrix"],
  ["agent-crash-lab/docs/assets/viewer-timeline-h2.png", "agent-crash-lab/timeline"],
];
const save = (src, name) => sharp(src).resize({ width: 1500, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(to, `${name}.webp`));
for (const [src, name] of jobs) await save(join(from, src), name);
for (const name of ["declic/tour-poster", "hydra/replay-poster", "gestbot/studio-poster"]) {
  const png = join(to, `${name}.png`);
  if (!existsSync(png)) continue;
  await save(png, name);
  unlinkSync(png);
}
