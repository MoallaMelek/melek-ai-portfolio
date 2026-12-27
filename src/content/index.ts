import { crashLab } from "./projects/agent-crash-lab";
import { declic } from "./projects/declic";
import { gestbot } from "./projects/gestbot";
import { hydra } from "./projects/hydra";
import { memoryDungeon } from "./projects/memory-dungeon";
import { rewardGoblin } from "./projects/reward-goblin";
import { telekinesis } from "./projects/telekinesis";
import { vector } from "./projects/vector";
import type { Project } from "./types";

/** In the order they appear on the home page. */
export const projects: Project[] = [gestbot, declic, rewardGoblin, crashLab, memoryDungeon, vector, telekinesis, hydra];

export type Tone = "white" | "red" | "green" | "yellow" | "navy" | "orange" | "blue";

/** Background of each project's room. */
export const tones: Record<string, Tone> = {
  gestbot: "white",
  declic: "red",
  "reward-goblin": "green",
  "agent-crash-lab": "yellow",
  "memory-dungeon": "navy",
  vector: "white",
  telekinesis: "orange",
  hydra: "blue",
};

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
