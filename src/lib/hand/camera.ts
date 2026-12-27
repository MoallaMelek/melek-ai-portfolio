// Webcam hand tracking with MediaPipe. Loaded only when the visitor asks for it; frames are
// processed in the browser and never leave it.
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { hand } from "./engine";
import { toHandFrame, type Landmark } from "./pose";

const VERSION = "1.5.0";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let stream: MediaStream | null = null;
let tracker: HandLandmarker | null = null;
let run = 0;

const REASONS: Record<string, string> = {
  NotAllowedError: "Camera access was refused. Allow it in the address bar and try again.",
  NotFoundError: "No camera found on this device.",
  NotReadableError: "Another app is using the camera. Close it and try again.",
};

export async function startCamera() {
  const id = ++run;
  hand.cameraState("starting");
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    if (!tracker) {
      const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks(WASM);
      tracker = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
        runningMode: "VIDEO",
        numHands: 1,
      });
    }
    if (id !== run) return;
    hand.cameraState("searching");
    let seen = -1;
    const loop = () => {
      if (id !== run || !tracker) return;
      if (video.currentTime !== seen && video.videoWidth) {
        seen = video.currentTime;
        const lm = tracker.detectForVideo(video, performance.now()).landmarks[0];
        if (lm) {
          const cx = (lm[0].x + lm[5].x + lm[17].x) / 3;
          const cy = (lm[0].y + lm[5].y + lm[17].y) / 3;
          hand.track(toHandFrame(lm, video.videoWidth, video.videoHeight), [0.5 - cx, 0.6 - cy]);
          hand.cursor = { x: 1 - lm[8].x, y: lm[8].y, pinch: pinch(lm, video.videoWidth, video.videoHeight) };
        } else {
          hand.track(null, [0, 0]);
          hand.cursor = null;
        }
      }
      requestAnimationFrame(loop);
    };
    loop();
  } catch (e) {
    if (id !== run) return;
    release();
    const name = e instanceof DOMException ? e.name : "";
    hand.cameraState("error", REASONS[name] ?? "Hand tracking could not load. The buttons still work.");
  }
}

function pinch(lm: Landmark[], w: number, h: number) {
  const d = (a: number, b: number) => Math.hypot((lm[a].x - lm[b].x) * w, (lm[a].y - lm[b].y) * h, (lm[a].z - lm[b].z) * w);
  return d(4, 8) / (d(0, 9) || 1);
}

function release() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  hand.cursor = null;
}

export function stopCamera() {
  run++;
  release();
  hand.cameraState("off");
}
