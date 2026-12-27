// The room colours are the lamp combinations of GestBot: red left, yellow centre, green right.
import type { Ink } from "./hand/render";

export type Room = { bg: string; fg: string; ink: Ink };

const room = (bg: string, fg: string, fill: string, dot: string, shadowSize = 1): Room => ({
  bg,
  fg,
  ink: { fill, dot, shadow: "#000000", shadowSize },
});

export const ROOMS: Record<number, Room> = {
  0b111: room("#f1f3f6", "#000000", "#ffc21a", "#f0381f", 0.8),
  0b000: room("#141b4d", "#ffffff", "#2a3590", "#93a3ff", 1),
  0b001: room("#ff4b33", "#000000", "#ffffff", "#000000"),
  0b010: room("#ffc21a", "#000000", "#ff4b33", "#5a0d02"),
  0b100: room("#1fbd70", "#000000", "#ffffff", "#000000"),
  0b101: room("#ff8b1f", "#000000", "#ffffff", "#141b4d"),
};
