"use client";

import { useEffect, useRef } from "react";
import { hand } from "@/lib/hand/engine";
import { GESTURES, LAMPS, MODEL } from "@/lib/hand/model";
import { drawSkeleton } from "./skeleton";

const LAMP = ["#ff4b33", "#ffc21a", "#1fbd70"];

/** The classifier as it runs: 21 points, 42 numbers, 8 hidden units, 7 answers. */
export function Network() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const [A, B] = MODEL.layers;

    const paint = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr);
      if (cv.height !== Math.round(h * dpr)) cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const small = w < 700;
      const { x, result } = hand;

      const box = small ? w * 0.27 : w * 0.24;
      const pts = drawSkeleton(ctx, hand.points, hand.palm(), box / 2, h / 2, Math.min(box * 0.36, h * 0.27), "#000");

      const cell = Math.min(small ? 13 : 19, (h - 20) / 21);
      const ix = box + (small ? 14 : w * 0.05);
      const top = (h - cell * 21) / 2;
      const hx = small ? w * 0.56 : w * 0.58;
      const hy = (i: number) => h * 0.11 + (i * h * 0.78) / 7;
      const ox = small ? w * 0.72 : w * 0.79;
      const oy = (i: number) => h * 0.08 + (i * h * 0.84) / 6;
      const cy = (i: number) => top + (i + 0.5) * cell;

      ctx.lineWidth = 1;
      for (let i = 0; i < 21; i++) {
        ctx.strokeStyle = "rgba(0,0,0,.13)";
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(ix, cy(i));
        ctx.stroke();
      }
      for (let o = 0; o < 8; o++) {
        for (let i = 0; i < 42; i++) {
          const c = (x[i] * A.w[o * 42 + i]) / 16129;
          const a = Math.min(0.9, Math.abs(c) * 2.4) * (0.15 + 0.85 * result.hidden[o]);
          if (a < 0.03) continue;
          ctx.strokeStyle = c > 0 ? `rgba(240,56,31,${a})` : `rgba(20,27,77,${a})`;
          ctx.lineWidth = 0.6 + a * 1.8;
          ctx.beginPath();
          ctx.moveTo(ix + 2 * cell, cy(i >> 1));
          ctx.bezierCurveTo(ix + 2 * cell + (hx - ix) * 0.4, cy(i >> 1), hx - (hx - ix) * 0.35, hy(o), hx, hy(o));
          ctx.stroke();
        }
      }
      for (let o = 0; o < 7; o++) {
        for (let i = 0; i < 8; i++) {
          const c = (result.hidden[i] * B.w[o * 8 + i]) / 127;
          const a = Math.min(0.95, Math.abs(c) * 1.6);
          if (a < 0.03) continue;
          ctx.strokeStyle = c > 0 ? `rgba(240,56,31,${a})` : `rgba(20,27,77,${a * 0.7})`;
          ctx.lineWidth = 0.6 + a * 3;
          ctx.beginPath();
          ctx.moveTo(hx, hy(i));
          ctx.bezierCurveTo(hx + (ox - hx) * 0.5, hy(i), hx + (ox - hx) * 0.5, oy(o), ox, oy(o));
          ctx.stroke();
        }
      }
      for (let i = 0; i < 42; i++) {
        const v = x[i] / 127;
        const t = Math.min(1, Math.abs(v) * 1.5);
        ctx.fillStyle = "#fff";
        ctx.fillRect(ix + (i % 2) * cell, cy(i >> 1) - cell / 2, cell - 1.5, cell - 1.5);
        ctx.fillStyle = v > 0 ? `rgba(240,56,31,${t})` : `rgba(20,27,77,${t})`;
        ctx.fillRect(ix + (i % 2) * cell, cy(i >> 1) - cell / 2, cell - 1.5, cell - 1.5);
      }
      const R = small ? 11 : 19;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy(i), R, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc(hx, hy(i), Math.max(0, (R - 4) * Math.sqrt(result.hidden[i])), 0, 7);
        ctx.fill();
      }
      const family = getComputedStyle(cv).fontFamily;
      for (let o = 0; o < 7; o++) {
        const on = o === result.cls;
        const p = result.probs[o] / 255;
        ctx.fillStyle = on ? "#000" : "#fff";
        ctx.strokeStyle = "#000";
        ctx.beginPath();
        ctx.arc(ox, oy(o), small ? 6 : 9, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = on ? "#000" : "rgba(0,0,0,.62)";
        ctx.font = `${on ? 800 : 500} ${small ? 12 : on ? 22 : 18}px ${family}`;
        ctx.textBaseline = "middle";
        ctx.fillText(GESTURES[o], ox + (small ? 12 : 22), oy(o) - (small ? 0 : 5));
        if (!small) {
          ctx.fillStyle = "rgba(0,0,0,.12)";
          ctx.fillRect(ox + 22, oy(o) + 11, 120, 5);
          ctx.fillStyle = "#000";
          ctx.fillRect(ox + 22, oy(o) + 11, 120 * p, 5);
          for (let b = 0; b < 3; b++) {
            if (LAMPS[o] < 0) break;
            ctx.fillStyle = (LAMPS[o] >> b) & 1 ? LAMP[b] : "rgba(0,0,0,.14)";
            ctx.beginPath();
            ctx.arc(ox + 158 + b * 15, oy(o) + 13, 5, 0, 7);
            ctx.fill();
          }
        }
      }
    };

    let stop: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) {
        stop = hand.onFrame(paint);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced && hand.getSnapshot().mode === "rest") hand.resumeTour();
      } else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(cv);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="network"
      role="img"
      aria-label="Live drawing of the network: 21 hand points become 42 numbers, then 8 hidden units, then a score for each of 7 gestures"
    />
  );
}
