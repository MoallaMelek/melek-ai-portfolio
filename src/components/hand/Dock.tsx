"use client";

import { useEffect, useRef, useState } from "react";
import { stopCamera } from "@/lib/hand/camera";
import { hand } from "@/lib/hand/engine";
import { GESTURES, MODEL } from "@/lib/hand/model";
import { drawSkeleton } from "./skeleton";
import { useHand } from "./useHand";

const HOLD = 650;
const REST = 1300;

/** While the camera is on, pointing right or left walks through the page. */
export function Dock() {
  const s = useHand();
  const on = s.mode === "camera";
  const cv = useRef<HTMLCanvasElement>(null);
  const [past, setPast] = useState(false);

  useEffect(() => {
    if (!on) return;
    const scroll = () => setPast(window.scrollY > window.innerHeight * 0.6);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    let since = 0;
    let dir = 0;
    let until = 0;
    const stop = hand.onFrame((now) => {
      const c = cv.current;
      const ctx = c?.getContext("2d");
      if (c && ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        drawSkeleton(ctx, hand.points, hand.palm(), c.width / 2, c.height / 2, 46, "#fff");
      }
      const { cls, conf } = hand.result;
      const want = hand.getSnapshot().camera === "tracking" && conf >= MODEL.threshold ? (cls === 3 ? 1 : cls === 2 ? -1 : 0) : 0;
      if (want !== dir) {
        dir = want;
        since = now;
      }
      if (!dir || now < until || now - since < HOLD) return;
      until = now + REST;
      since = now;
      const rooms = [...document.querySelectorAll<HTMLElement>("[data-room]")];
      const y = window.scrollY + window.innerHeight * 0.4;
      const here = rooms.findLastIndex((r) => r.offsetTop <= y);
      rooms[Math.max(0, Math.min(rooms.length - 1, here + dir))]?.scrollIntoView({ behavior: "smooth" });
    });
    return () => {
      stop();
      window.removeEventListener("scroll", scroll);
    };
  }, [on]);

  if (!on) return null;
  return (
    <aside className="dock" data-show={past} aria-label="Hand control">
      <canvas ref={cv} width={150} height={150} aria-hidden />
      <div>
        <b>{s.camera === "tracking" ? GESTURES[s.cls] : "No hand in view"}</b>
        <p>Point right for the next project, left to go back.</p>
        <button type="button" onClick={stopCamera}>
          Turn the camera off
        </button>
      </div>
    </aside>
  );
}
