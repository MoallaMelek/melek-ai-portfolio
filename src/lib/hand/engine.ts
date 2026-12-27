// One hand for the whole page. It is either animated, driven by the visitor, or tracked from the
// webcam; in every case the same classifier reads it and the lamps follow the classifier.
import { Decision, features, infer, LAMPS, type Result } from "./model";
import { extension, flatten, landmarks, POSES, project, THUMB_IN, THUMB_OUT, THUMB_UP, unflatten } from "./pose";

export type Mode = "tour" | "rest" | "manual" | "camera";
export type CameraState = "off" | "starting" | "searching" | "tracking" | "error";
export type Snapshot = { lamps: number; cls: number; conf: number; mode: Mode; camera: CameraState; message: string };

const TOUR = [0, 4, 2, 3, 5, 0];
const TOUR_MS = 3000;
const ANCHORS = [0, 5, 9, 13, 17];

class HandEngine {
  /** 21 x, y, z landmarks as drawn. */
  points = landmarks(POSES[1]);
  ext = extension(this.points);
  x: Int8Array = new Int8Array(42);
  result: Result = infer(this.x);
  /** Offset of the hand on screen, in palm lengths. */
  offset = [0, 0];
  /** Index fingertip in the camera image (0 to 1) and thumb to index distance in palm lengths. */
  cursor: { x: number; y: number; pinch: number } | null = null;
  /** Pointer parallax, -1 to 1. */
  look = [0, 0];

  private target = flatten(POSES[1]);
  private value = Float32Array.from(this.target);
  private velocity = new Float32Array(14);
  private decision = new Decision(0);
  private snap: Snapshot = { lamps: 0, cls: 1, conf: 255, mode: "rest", camera: "off", message: "" };
  private subs = new Set<() => void>();
  private frames = new Set<(now: number) => void>();
  private raf = 0;
  private last = 0;
  private lastRead = 0;
  private tourAt = 0;
  private tourStep = -1;
  private tracked: { pts: Float32Array; at: number } | null = null;
  private still = false;

  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => {
      this.subs.delete(f);
    };
  };
  getSnapshot = () => this.snap;

  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.subs.forEach((f) => f());
  }

  /** Runs f on every frame while something needs the hand. */
  onFrame(f: (now: number) => void) {
    this.frames.add(f);
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    return () => {
      this.frames.delete(f);
    };
  }

  /** Opening: the hand waits closed in the dark, then opens and the lights come on. */
  intro(reduced: boolean) {
    this.still = reduced;
    if (reduced) {
      this.jump(0);
      return;
    }
    this.tourStep = -1;
    this.tourAt = performance.now() + 700;
    this.set({ mode: "tour" });
  }

  private jump(i: number) {
    this.target = flatten(POSES[i]);
    this.value.set(this.target);
    this.velocity.fill(0);
    this.read(true);
    this.read(true);
  }

  play(i: number) {
    if (this.snap.mode === "camera") return;
    this.set({ mode: "manual" });
    if (this.still) this.jump(i);
    else this.target = flatten(POSES[i]);
  }

  pause() {
    this.set({ mode: "rest" });
  }

  resumeTour() {
    this.tourStep = 0;
    this.tourAt = performance.now();
    this.set({ mode: "tour" });
  }

  /** finger 0 is the thumb. */
  toggleFinger(finger: number) {
    if (this.snap.mode === "camera") return;
    const p = unflatten(this.target);
    if (finger === 0) {
      const folded = p.thumb[0] === THUMB_IN[0];
      p.thumb = folded ? (Math.abs(p.roll) > 45 ? THUMB_UP : THUMB_OUT) : THUMB_IN;
    } else p.curl[finger - 1] = p.curl[finger - 1] > 0.5 ? 0 : 1;
    this.set({ mode: "manual" });
    this.target = flatten(p);
    if (this.still) {
      this.value.set(this.target);
      this.read(true);
      this.read(true);
    }
  }

  cameraState(camera: CameraState, message = "") {
    this.set({ camera, message, mode: camera === "off" || camera === "error" ? "rest" : "camera" });
    if (camera === "off" || camera === "error") {
      this.tracked = null;
      this.offset = [0, 0];
    }
  }

  /** Landmarks from the webcam in the same frame as the generated ones, plus the palm position. */
  track(pts: Float32Array | null, at: [number, number]) {
    const now = performance.now();
    if (!pts) {
      if (this.snap.camera === "tracking" && this.tracked && now - this.tracked.at > 500) this.set({ camera: "searching" });
      return;
    }
    this.tracked = { pts, at: now };
    this.offset = at;
    if (this.snap.camera !== "tracking") this.set({ camera: "tracking" });
  }

  private tick = (now: number) => {
    if (!this.frames.size) {
      this.raf = 0;
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    if (this.snap.mode === "tour" && now >= this.tourAt) {
      this.tourStep++;
      this.target = flatten(POSES[TOUR[this.tourStep]]);
      this.tourAt = now + (this.tourStep === 0 ? 4200 : TOUR_MS);
      if (this.tourStep === TOUR.length - 1) this.set({ mode: "rest" });
    }

    const cam = this.snap.mode === "camera" ? this.tracked : null;
    if (cam) {
      const k = 1 - Math.exp(-dt * 26);
      for (let i = 0; i < 63; i++) this.points[i] += (cam.pts[i] - this.points[i]) * k;
    } else {
      // Springs, slightly under-damped, with the little finger lagging behind the index.
      for (let i = 0; i < 14; i++) {
        const w = i < 4 ? 15 - i * 1.6 : 11;
        const a = (this.target[i] - this.value[i]) * w * w - this.velocity[i] * 2 * w * 0.74;
        this.velocity[i] += a * dt;
        this.value[i] += this.velocity[i] * dt;
      }
      const p = unflatten(this.value);
      if (!this.still) {
        const breathe = Math.sin(now / 1100);
        p.pitch += breathe * 2.5 - this.look[1] * 9;
        p.yaw += Math.sin(now / 1700) * 3 + this.look[0] * 14;
        p.curl = p.curl.map((c, i) => c + 0.025 * Math.sin(now / 900 + i * 0.7) * (1 - c));
      }
      landmarks(p, this.points);
    }
    this.ext = extension(this.points);
    if (now - this.lastRead > 66) {
      this.lastRead = now;
      if (!cam || now - cam.at < 200) this.read(false);
    }
    this.frames.forEach((f) => f(now));
  };

  private read(force: boolean) {
    if (force) {
      landmarks(unflatten(this.value), this.points);
      this.ext = extension(this.points);
    }
    const x = features(project(this.points), 2);
    if (!x) return;
    this.x = x;
    this.result = infer(x);
    const changed = this.decision.feed(this.result.cls, this.result.conf);
    const conf = Math.round(this.result.conf / 2.55);
    if (changed || this.result.cls !== this.snap.cls || Math.abs(conf - this.snap.conf) > 4)
      this.set({ lamps: this.decision.lamps, cls: this.result.cls, conf });
  }

  /** Palm centre after projection, used to keep the hand anchored on screen. */
  palm() {
    const p = project(this.points);
    let x = 0;
    let y = 0;
    for (const a of ANCHORS) {
      x += p[a * 2] / ANCHORS.length;
      y += p[a * 2 + 1] / ANCHORS.length;
    }
    return [x, y];
  }
}

export const hand = new HandEngine();
export { LAMPS };
