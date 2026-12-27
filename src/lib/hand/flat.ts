// The same printed hand without WebGL 2: capsules around the bones, shaded dot by dot on the CPU.
import type { Ink } from "./render";

type Bone = [from: number, to: number, r1: number, r2: number];
const PALM: Bone[] = [[0, 5, 0.18, 0.13], [0, 9, 0.18, 0.13], [0, 13, 0.18, 0.13], [0, 17, 0.17, 0.12], [5, 17, 0.12, 0.11]];
const THUMB: Bone[] = [[0, 1, 0.17, 0.16], [1, 2, 0.155, 0.125], [2, 3, 0.125, 0.11], [3, 4, 0.11, 0.09]];
const FINGERS: Bone[][] = [5, 9, 13, 17].map((m) => {
  const s = m === 17 ? 0.86 : 1;
  return [[m, m + 1, 0.12 * s, 0.107 * s], [m + 1, m + 2, 0.107 * s, 0.098 * s], [m + 2, m + 3, 0.1 * s, 0.082 * s]];
});
const GROUPS = [PALM, THUMB, ...FINGERS];

export function drawFlat(cv: HTMLCanvasElement, pts: Float32Array, palm: number[], at: { x: number; y: number; unit: number }, ink: Ink) {
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const [w, h] = [cv.clientWidth, cv.clientHeight];
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const u = at.unit;
  const xy = Array.from({ length: 22 }, (_, i) => {
    if (i === 21) return [0, 0];
    const k = 6 / (6 - pts[i * 3 + 2]);
    return [at.x + (pts[i * 3] * k - palm[0]) * u, at.y - (pts[i * 3 + 1] * k - palm[1]) * u];
  });
  // Point 21 is the far end of the forearm, always somewhere below.
  xy[21] = [xy[0][0] - Math.max(-0.1, Math.min(1, pts[27]) * 0.5) * u, h + u];
  const arm: Bone = [0, 21, 0.19, 0.25];
  const depth = (g: Bone[]) => g.reduce((s, b) => s + pts[b[0] * 3 + 2] + pts[b[1] * 3 + 2], 0) / g.length;
  const groups = [[arm, ...PALM], ...GROUPS.slice(1).sort((a, b) => depth(a) - depth(b))];

  const hull = (g: Bone[], grow: number) => {
    ctx.beginPath();
    for (const [a, b, r1, r2] of g) {
      const [ax, ay] = xy[a];
      const [bx, by] = xy[b];
      const t = Math.atan2(by - ay, bx - ax);
      const [ra, rb] = [r1 * u + grow, r2 * u + grow];
      ctx.moveTo(ax + ra * Math.cos(t + Math.PI / 2), ay + ra * Math.sin(t + Math.PI / 2));
      ctx.arc(ax, ay, ra, t + Math.PI / 2, t - Math.PI / 2);
      ctx.arc(bx, by, rb, t - Math.PI / 2, t + Math.PI / 2);
      ctx.closePath();
    }
    if (g === groups[0]) {
      [0, 1, 5, 9, 13, 17].forEach((i, k) => (k ? ctx.lineTo(xy[i][0], xy[i][1]) : ctx.moveTo(xy[i][0], xy[i][1])));
      ctx.closePath();
    }
  };
  /** Distance to the edge in palm lengths and how much the surface turns away from the light. */
  const probe = (g: Bone[], x: number, y: number) => {
    let best = 1e9;
    let turn = 0;
    for (const [a, b, r1, r2] of g) {
      const [ax, ay] = xy[a];
      const [dx, dy] = [xy[b][0] - ax, xy[b][1] - ay];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const r = (r1 + (r2 - r1) * t) * u;
      const [ox, oy] = [x - ax - dx * t, y - ay - dy * t];
      const d = Math.hypot(ox, oy) - r;
      if (d < best) {
        best = d;
        turn = (ox * 0.72 + oy * 0.7) / r;
      }
    }
    return [best / u, turn];
  };

  const cell = Math.max(6, u / 34);
  const xs = xy.slice(0, 21).map((p) => p[0]);
  const x0 = Math.max(0, Math.min(...xs, xy[21][0]) - 0.4 * u);
  const x1 = Math.min(w, Math.max(...xs, xy[21][0]) + 0.6 * u);
  const y0 = Math.max(0, Math.min(...xy.slice(0, 21).map((p) => p[1])) - 0.3 * u);
  const grid = (f: (x: number, y: number) => number) => {
    ctx.beginPath();
    let row = 0;
    for (let y = y0; y < h; y += cell * 0.7071, row++) {
      for (let x = x0 + (row % 2) * cell * 0.7071; x < x1; x += cell * 1.4142) {
        const r = f(x, y) * cell;
        if (r < 0.4) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 7);
      }
    }
    ctx.fill();
  };

  ctx.fillStyle = ink.shadow;
  grid((x, y) => (groups.some((g) => probe(g, x - 0.17 * u, y - 0.12 * u)[0] < 0) ? 0.43 * ink.shadowSize : 0));
  for (const g of groups) {
    ctx.fillStyle = ink.dot;
    hull(g, 1.2);
    ctx.fill("nonzero");
    ctx.save();
    hull(g, -1.2);
    ctx.clip("nonzero");
    ctx.fillStyle = ink.fill;
    ctx.fillRect(x0, y0, x1 - x0, h - y0);
    ctx.fillStyle = ink.dot;
    const isPalm = g === groups[0];
    grid((x, y) => {
      const [d, turn] = probe(g, x, y);
      if (d > 0.03) return isPalm ? 0.18 : 0;
      return Math.max(0, Math.min(0.72, (turn + (isPalm ? 0.1 : 0.35)) * 0.55));
    });
    ctx.restore();
  }
}
