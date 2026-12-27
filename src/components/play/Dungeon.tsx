"use client";

import { useEffect, useMemo, useRef, useState } from "react";

// Verified replay from Reinforcement-Learning-Memory-Dungeon/results/ablation/showcase_episode.json.
type Step = { step: number; action: string; hidden: number[] };
type Side = { success: boolean; timeline: Step[] };
type Data = { resetAfter: number; cue: string; control: Side; treatment: Side };
type Choice = null | "control" | "treatment";

const ramp = (v: number) => {
  const a = Math.min(1, Math.abs(v));
  const to = v >= 0 ? [255, 194, 26] : [147, 163, 255];
  return `rgb(${to.map((c, i) => Math.round([28, 38, 104][i] + (c - [28, 38, 104][i]) * a)).join(",")})`;
};

const nice = (a?: string) => (a ?? "").replace(/_/g, " ").toLowerCase();

export function Dungeon() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState<Choice>(null);
  const [t, setT] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { threshold: 0.25 });
    if (root.current) io.observe(root.current);
    fetch("/data/dungeon.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch(() => setFailed(true));
    return () => io.disconnect();
  }, []);

  const steps = useMemo(() => data?.[choice ?? "control"].timeline ?? [], [data, choice]);
  const n = steps.length;
  const stop = choice ? n : (data?.resetAfter ?? 8);

  useEffect(() => {
    if (!near || !n || t >= stop) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setT((x) => (still ? stop : x + 1)), still ? 0 : choice ? 130 : 210);
    return () => window.clearTimeout(id);
  }, [near, n, t, stop, choice]);

  useEffect(() => {
    const c = cv.current;
    if (!c || !steps.length) return;
    const paint = () => {
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.scale(dpr, dpr);
      const cw = w / steps.length;
      const rh = h / 64;
      const r = Math.min(cw, rh) / 2;
      for (let s = 0; s < steps.length; s++) {
        for (let d = 0; d < 64; d++) {
          const v = s < t ? steps[s].hidden[d] : 0;
          ctx.fillStyle = ramp(v);
          ctx.beginPath();
          ctx.ellipse((s + 0.5) * cw, (d + 0.5) * rh, Math.max(1, cw / 2 - 1) * (0.25 + 0.75 * Math.abs(v)), Math.max(1, r * 0.92) * (0.35 + 0.65 * Math.abs(v)), 0, 0, 7);
          ctx.fill();
        }
      }
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, [steps, t]);

  const pick = (c: Exclude<Choice, null>) => {
    setChoice(c);
    setT(data?.resetAfter ?? 8);
  };
  const waiting = !choice && t >= stop && n > 0;
  const over = !!choice && t >= n;
  const last = steps[Math.max(0, t - 1)];

  if (failed) return <p>The replay could not load. It is in the repository.</p>;
  return (
    <div className="dungeon" ref={root}>
      <canvas ref={cv} role="img" aria-label="The agent's 64 memory cells over 34 decisions" />
      <div className="dungeon__bar" aria-live="polite">
        {waiting ? (
          <>
            <p>
              Decision {t}. The torch went out at the start and the agent is still carrying what it saw: <b>{nice(data?.cue)}</b>.
            </p>
            <div className="row">
              <button type="button" className="btn btn--alarm" onClick={() => pick("treatment")}>
                Erase its memory
              </button>
              <button type="button" className="btn" onClick={() => pick("control")}>
                Let it remember
              </button>
            </div>
          </>
        ) : over ? (
          <>
            <p>
              Final choice: <b>{nice(last?.action)}</b>. {data?.[choice].success ? "It escaped." : "Wrong seal. It never got out."}
            </p>
            <div className="row">
              <button type="button" className="btn" onClick={() => pick(choice === "control" ? "treatment" : "control")}>
                {choice === "control" ? "Now erase its memory" : "Now let it remember"}
              </button>
            </div>
          </>
        ) : (
          <p>
            Decision {t} of {n || 34}. {nice(last?.action)}
          </p>
        )}
      </div>
    </div>
  );
}
