// GestBot's deployed classifier: 42 int8 inputs, 8 hidden units, 7 gestures, 407 parameters.
// Weights come from GestBot/models/selected (model id 0x5895DB6C). The integer arithmetic follows
// firmware/inference/gb_model.c; tests/hand-model.test.mjs checks it against the Python reference.
import raw from "./model.json" with { type: "json" };

type Layer = { nIn: number; nOut: number; zpIn: number; zpOut: number; relu: boolean; w: number[]; b: number[]; m0: number[]; sh: number[] };
export const MODEL = raw as {
  id: string;
  params: number;
  inputScale: number;
  clip: number;
  threshold: number;
  lut: number[];
  layers: Layer[];
};

/** Index = class id used by the model. */
export const GESTURES = ["Open hand", "Fist", "Point left", "Point right", "V sign", "Thumb up", "Something else"] as const;
/** Bit 0 red, bit 1 yellow, bit 2 green. "Something else" leaves the lamps as they are. */
export const LAMPS = [0b111, 0b000, 0b001, 0b100, 0b010, 0b101, -1];
export const OTHER = 6;

/** acc * m0 stays below 2^53 for this model, so doubles reproduce the 64-bit product exactly. */
function requant(acc: number, m0: number, sh: number, zp: number) {
  const n = 31 + sh;
  const y = Math.floor((acc * m0 + 2 ** (n - 1)) / 2 ** n) + zp;
  return Math.max(-128, Math.min(127, y));
}

export type Result = { cls: number; conf: number; probs: number[]; hidden: number[]; logits: number[] };

export function infer(x: ArrayLike<number>): Result {
  let a: ArrayLike<number> = x;
  const acts: number[][] = [];
  for (const L of MODEL.layers) {
    const out = new Array<number>(L.nOut);
    for (let o = 0; o < L.nOut; o++) {
      let acc = L.b[o];
      for (let i = 0; i < L.nIn; i++) acc += (a[i] - L.zpIn) * L.w[o * L.nIn + i];
      const y = requant(acc, L.m0[o], L.sh[o], L.zpOut);
      out[o] = L.relu ? Math.max(y, L.zpOut) : y;
    }
    acts.push(out);
    a = out;
  }
  const logits = acts[acts.length - 1];
  let cls = 0;
  for (let i = 1; i < logits.length; i++) if (logits[i] > logits[cls]) cls = i;
  const e = logits.map((q) => MODEL.lut[logits[cls] - q]);
  const sum = e.reduce((s, v) => s + v, 0);
  const probs = e.map((v) => Math.floor((v * 255 + Math.floor(sum / 2)) / sum));
  return { cls, conf: probs[cls], probs, hidden: acts[0].map((v) => (v + 128) / 255), logits };
}

/** pts: 21 (x, y) pairs, x to the user's right and y up, any unit. Returns int8 features, or null. */
export function features(pts: ArrayLike<number>, stride = 3): Int8Array | null {
  const x0 = pts[0];
  const y0 = pts[1];
  const scale = Math.hypot(pts[9 * stride] - x0, pts[9 * stride + 1] - y0);
  if (!(scale > 1e-6)) return null;
  const q = new Int8Array(42);
  for (let i = 0; i < 21; i++) {
    for (let k = 0; k < 2; k++) {
      const v = (pts[i * stride + k] - (k ? y0 : x0)) / scale;
      const c = Math.max(-MODEL.clip, Math.min(MODEL.clip, v));
      q[i * 2 + k] = Math.max(-127, Math.min(127, Math.round(c / MODEL.inputScale)));
    }
  }
  return q;
}

/** A gesture switches the lamps after two identical confident predictions in a row, as in the firmware. */
export class Decision {
  lamps: number;
  private last = -1;
  private streak = 0;
  constructor(lamps: number) {
    this.lamps = lamps;
  }
  feed(cls: number, conf: number) {
    if (conf < MODEL.threshold) {
      this.last = -1;
      this.streak = 0;
      return false;
    }
    this.streak = cls === this.last ? this.streak + 1 : 1;
    this.last = cls;
    if (cls === OTHER || this.streak < 2 || LAMPS[cls] === this.lamps) return false;
    this.lamps = LAMPS[cls];
    return true;
  }
}
