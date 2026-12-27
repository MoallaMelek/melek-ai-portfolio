"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { hand } from "@/lib/hand/engine";
import { GESTURES } from "@/lib/hand/model";
import { profile } from "@/content/profile";
import { CameraButton, CameraStatus, GestureButtons } from "./Controls";
import { useHand } from "./useHand";
import { mountStage } from "./stage";

const NAME = ["M", "E", "L", "E", "K"];
const FINGERS = ["thumb", "index finger", "middle finger", "ring finger", "little finger"];

/** The middle finger reaches the letters, whatever the shape of the window. */
const layout = (w: number, h: number) => {
  if (w <= 900) return { x: w * 0.5, y: h * 0.76, unit: Math.min(h * 0.27, w * 0.42) };
  const unit = Math.min(h * 0.335, w * (w < 1200 ? 0.2 : 0.225));
  const name = Math.min(92, Math.max(58, h * 0.085)) + 0.68 * Math.min(w * 0.184, h * 0.47);
  return { x: w * 0.5, y: Math.min(h * 0.74, name + 1.3 * unit), unit };
};

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const letters = useRef<(HTMLButtonElement | null)[]>([]);
  const s = useHand();

  useEffect(() => {
    const widths: number[] = [];
    const unmount = mountStage({
      root: root.current,
      wipe: wipe.current,
      canvas: canvas.current,
      layout,
      onFrame: () =>
        hand.ext.forEach((e, i) => {
          const v = Math.round((50 + 100 * e) * 5) / 5;
          const el = letters.current[i];
          if (el && widths[i] !== v) {
            widths[i] = v;
            el.style.fontStretch = `${v}%`;
          }
        }),
    });
    hand.intro(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return unmount;
  }, []);

  return (
    <section className="hero" ref={root} data-room data-dark="true">
      <div className="wipe" ref={wipe} aria-hidden />
      <h1 className="sr-only">Melek Moalla, AI engineering student</h1>
      <div className="hero__name" role="presentation">
        {NAME.map((l, i) => (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            aria-hidden
            title={`Fold the ${FINGERS[i]}`}
            ref={(el) => {
              letters.current[i] = el;
            }}
            onClick={() => hand.toggleFinger(i)}
          >
            {l}
          </button>
        ))}
      </div>
      <canvas className="hero__hand" ref={canvas} aria-hidden />

      <div className="hero__left">
        <p className="hero__lead">I&apos;m an AI engineering student in Tunis, ranked first in my year. I build AI you can play with.</p>
        <p>Looking for a summer 2027 internship.</p>
        <p className="row">
          <a className="btn" href={`mailto:${profile.email}`}>
            Email me
          </a>
          <a className="btn" href={profile.cv!}>
            Open my CV
          </a>
        </p>
      </div>

      <div className="hero__right">
        <p className="hero__read" aria-live="off">
          <b>{GESTURES[s.cls]}</b>
          <span>{s.conf}% sure</span>
        </p>
        <p>
          A neural network with 407 parameters is reading this hand and lighting the page. I trained it for an Arduino.
        </p>
        <GestureButtons />
        <div className="row">
          <CameraButton />
          <button type="button" className="btn" disabled={s.mode === "camera"} onClick={() => (s.mode === "tour" ? hand.pause() : hand.resumeTour())}>
            {s.mode === "tour" ? "Pause" : "Play"}
          </button>
        </div>
        <CameraStatus />
      </div>
      <Link href="#work" className="sr-only">
        Skip to the projects
      </Link>
    </section>
  );
}
