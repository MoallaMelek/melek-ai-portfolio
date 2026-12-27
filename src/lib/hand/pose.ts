// Hand kinematics ported from GestBot/src/gestbot/data/synthetic.py: 21 MediaPipe landmarks,
// wrist at the origin, unit = wrist to middle knuckle, x to the user's right, y up, z to the camera.
const MCP = [[-0.27, 0.93], [0, 1], [0.23, 0.94], [0.42, 0.8]];
const SEG = [[0.45, 0.27, 0.22], [0.5, 0.3, 0.23], [0.46, 0.28, 0.22], [0.36, 0.21, 0.19]];
const SPREAD = [-10, 0, 8, 16];
const THUMB = { base: [-0.24, 0.22], seg: [0.36, 0.3, 0.25] };
const CAM = 6;
const rad = Math.PI / 180;

/** curl[0..3] index to pinky, 0 straight and 1 folded. thumb = azimuth, elevation, flexion in degrees. */
export type Pose = { curl: number[]; fan: number[]; thumb: number[]; roll: number; yaw: number; pitch: number };

export const THUMB_OUT = [-52, 10, 5];
export const THUMB_UP = [-80, 5, 4];
export const THUMB_IN = [25, 45, 40];

const pose = (curl: number[], thumb: number[], roll = 0, yaw = 0, fan = [0, 0, 0, 0]): Pose => ({ curl, fan, thumb, roll, yaw, pitch: 0 });

/** One pose per class of the model, in the same order. */
export const POSES: Pose[] = [
  pose([0, 0, 0, 0], THUMB_OUT),
  pose([1, 1, 1, 1], THUMB_IN),
  pose([0, 1, 1, 1], THUMB_IN, 90),
  pose([0, 1, 1, 1], THUMB_IN, -90),
  pose([0, 0, 1, 1], THUMB_IN, 0, 0, [-10, 10, 0, 0]),
  pose([1, 1, 1, 1], THUMB_UP, -90, 44),
];

export const flatten = (p: Pose) => [...p.curl, ...p.fan, ...p.thumb, p.roll, p.yaw, p.pitch];
export const unflatten = (v: ArrayLike<number>): Pose => {
  const a = Array.from(v);
  return { curl: a.slice(0, 4), fan: a.slice(4, 8), thumb: a.slice(8, 11), roll: a[11], yaw: a[12], pitch: a[13] };
};

function chain(out: Float32Array, at: number, base: number[], az: number, flex: number[], len: number[]) {
  let [x, y, z] = [base[0], base[1], 0];
  let th = 0;
  for (let i = 0; i < 3; i++) {
    th += flex[i] * rad;
    x += len[i] * Math.sin(az * rad) * Math.cos(th);
    y += len[i] * Math.cos(az * rad) * Math.cos(th);
    z += len[i] * Math.sin(th);
    out.set([x, y, z], (at + i) * 3);
  }
}

export function landmarks(p: Pose, out = new Float32Array(63)) {
  out.set([0, 0, 0], 0);
  out.set([...THUMB.base, 0], 3);
  chain(out, 2, THUMB.base, p.thumb[0], [p.thumb[1], p.thumb[2] * 0.6, p.thumb[2] * 0.4], THUMB.seg);
  for (let k = 0; k < 4; k++) {
    const c = p.curl[k];
    out.set([...MCP[k], 0], (5 + 4 * k) * 3);
    chain(out, 6 + 4 * k, MCP[k], SPREAD[k] * (1.6 - c) + p.fan[k], [5 + 75 * c, 4 + 96 * c, 3 + 52 * c], SEG[k]);
  }
  const [cr, sr] = [Math.cos(p.roll * rad), Math.sin(p.roll * rad)];
  const [cy, sy] = [Math.cos(p.yaw * rad), Math.sin(p.yaw * rad)];
  const [cp, sp] = [Math.cos(p.pitch * rad), Math.sin(p.pitch * rad)];
  for (let i = 0; i < 21; i++) {
    const x = out[i * 3];
    const y = out[i * 3 + 1];
    const z = out[i * 3 + 2];
    const y1 = cp * y - sp * z;
    const z1 = sp * y + cp * z;
    const x2 = cy * x + sy * z1;
    out[i * 3] = cr * x2 - sr * y1;
    out[i * 3 + 1] = sr * x2 + cr * y1;
    out[i * 3 + 2] = -sy * x + cy * z1;
  }
  return out;
}

/** The same pinhole projection as the training data generator and the renderer. */
export function project(p: ArrayLike<number>, out = new Float32Array(42)) {
  for (let i = 0; i < 21; i++) {
    const k = CAM / (CAM - p[i * 3 + 2]);
    out[i * 2] = p[i * 3] * k;
    out[i * 2 + 1] = p[i * 3 + 1] * k;
  }
  return out;
}

const dist = (p: ArrayLike<number>, a: number, b: number) =>
  Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** How extended each finger is, thumb first, 0 to 1. Works on generated and tracked hands. */
export function extension(p: ArrayLike<number>) {
  const palm = dist(p, 0, 9) || 1;
  const out = [clamp((dist(p, 4, 17) / palm - 0.96) / 0.4)];
  for (let k = 0; k < 4; k++) {
    const m = 5 + 4 * k;
    const len = dist(p, m, m + 1) + dist(p, m + 1, m + 2) + dist(p, m + 2, m + 3) || 1;
    out.push(clamp((dist(p, m, m + 3) / len - 0.45) / 0.5));
  }
  return out;
}

export type Landmark = { x: number; y: number; z: number };

/** Image landmarks to the page's hand frame: wrist origin, palm length 1, mirrored like a selfie. */
export function toHandFrame(lm: Landmark[], w: number, h: number) {
  const o = lm[0];
  const m = lm[9];
  const scale = Math.hypot((m.x - o.x) * w, (m.y - o.y) * h, (m.z - o.z) * w) || 1;
  const pts = new Float32Array(63);
  lm.forEach((p, i) => pts.set([(-(p.x - o.x) * w) / scale, (-(p.y - o.y) * h) / scale, (-(p.z - o.z) * w) / scale], i * 3));
  return pts;
}
