"use client";

import { hand } from "@/lib/hand/engine";
import { startCamera, stopCamera } from "@/lib/hand/camera";
import { GESTURES, LAMPS } from "@/lib/hand/model";
import { useHand } from "./useHand";

export function Lamps({ value }: { value: number }) {
  return (
    <span className="lamps" aria-hidden>
      {[1, 2, 4].map((bit) => (
        <i key={bit} data-on={(value & bit) > 0} />
      ))}
    </span>
  );
}

export function GestureButtons() {
  const s = useHand();
  return (
    <div className="gestures" role="group" aria-label="Change the gesture">
      {GESTURES.slice(0, 6).map((g, i) => (
        <button key={g} type="button" aria-pressed={s.cls === i} disabled={s.mode === "camera"} onClick={() => hand.play(i)}>
          <Lamps value={LAMPS[i]} />
          {g}
        </button>
      ))}
    </div>
  );
}

export function CameraButton() {
  const s = useHand();
  const on = s.camera !== "off" && s.camera !== "error";
  return (
    <button type="button" className="btn btn--solid" onClick={() => (on ? stopCamera() : void startCamera())}>
      {on ? "Turn the camera off" : "Use my own hand"}
    </button>
  );
}

const STATUS = {
  off: "Needs a webcam. The video never leaves your browser.",
  starting: "Starting the camera and loading the hand tracker.",
  searching: "Show your open palm to the camera.",
  tracking: "That's your hand. Change its shape and watch the letters.",
  error: "",
} as const;

export function CameraStatus() {
  const s = useHand();
  return (
    <p className="small" role="status">
      {s.camera === "error" ? s.message : STATUS[s.camera]}
    </p>
  );
}
