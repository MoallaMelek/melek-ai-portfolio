"use client";

import { useEffect, useRef } from "react";
import { CopyButton } from "@/components/CopyButton";
import { profile } from "@/content/profile";
import { hand } from "@/lib/hand/engine";
import { mountStage } from "./stage";

const layout = (w: number, h: number) =>
  w > 900 ? { x: w * 0.76, y: h * 0.56, unit: Math.min(h * 0.4, w * 0.2) } : { x: w * 0.55, y: h * 0.72, unit: Math.min(h * 0.38, w * 0.36) };

export function Outro() {
  const root = useRef<HTMLElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(
    () => mountStage({ root: root.current, wipe: wipe.current, canvas: canvas.current, layout, onEnter: () => hand.play(5) }),
    [],
  );

  return (
    <section className="outro" id="contact" ref={root} data-room aria-labelledby="contact-h">
      <div className="wipe" ref={wipe} aria-hidden />
      <canvas className="hero__hand" ref={canvas} aria-hidden />
      <div className="outro__text wrap">
        <h2 id="contact-h" className="title">
          <span>Let&apos;s</span>
          <span>talk</span>
        </h2>
        <p className="lead">I&apos;m looking for a summer 2027 internship in AI engineering, machine learning or software.</p>
        <p className="outro__mail">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <CopyButton text={profile.email} label="Copy" />
        </p>
        <p className="row">
          <a className="btn" href={profile.cv!}>
            Open my CV
          </a>
          <a className="btn" href={profile.linkedin!}>
            LinkedIn
          </a>
          <a className="btn" href={profile.github}>
            GitHub
          </a>
        </p>
      </div>
    </section>
  );
}
