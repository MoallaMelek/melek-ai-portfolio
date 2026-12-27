"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { hand } from "@/lib/hand/engine";
import { useHand } from "@/components/hand/useHand";

// A tiny desktop with Vector's rules: release while moving fast to throw a window to an edge.
// With the camera on, thumb and index pinch to grab (closed under 0.28, open over 0.42).
type Box = { x: number; y: number; w: number; h: number };
type Win = { id: string; title: string; color: string; box: Box; free: Box; z: number; state: "free" | "left" | "right" | "max" | "min" };

const FREE: Win[] = [
  { id: "throw", title: "Throw me", color: "#ff4b33", box: { x: 0.06, y: 0.1, w: 0.4, h: 0.46 }, free: { x: 0.06, y: 0.1, w: 0.4, h: 0.46 }, z: 1, state: "free" },
  { id: "rules", title: "Rules", color: "#1fbd70", box: { x: 0.54, y: 0.07, w: 0.38, h: 0.42 }, free: { x: 0.54, y: 0.07, w: 0.38, h: 0.42 }, z: 2, state: "free" },
  { id: "tests", title: "Tests", color: "#93a3ff", box: { x: 0.36, y: 0.44, w: 0.36, h: 0.4 }, free: { x: 0.36, y: 0.44, w: 0.36, h: 0.4 }, z: 3, state: "free" },
];
const SNAP = {
  left: { x: 0, y: 0, w: 0.5, h: 1 },
  right: { x: 0.5, y: 0, w: 0.5, h: 1 },
  max: { x: 0, y: 0, w: 1, h: 1 },
  min: { x: 0.35, y: 1.05, w: 0.3, h: 0.2 },
};
const FAST = 0.9; // desktop widths per second

export function Desktop() {
  const [wins, setWins] = useState(FREE);
  const [held, setHeld] = useState<string | null>(null);
  const [said, setSaid] = useState("Grab a window by its bar and flick it left, right, up or down.");
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const grab = useRef<{ id: string; dx: number; dy: number; trail: [number, number, number][] } | null>(null);
  const live = useRef(wins);
  const camera = useHand().camera === "tracking";

  useEffect(() => {
    live.current = wins;
  }, [wins]);

  const patch = (id: string, f: (w: Win) => Partial<Win>) => setWins((all) => all.map((w) => (w.id === id ? { ...w, ...f(w) } : w)));
  const top = () => Math.max(...live.current.map((w) => w.z)) + 1;

  const down = (id: string, x: number, y: number) => {
    const w = live.current.find((k) => k.id === id);
    if (!w) return;
    const box = w.state === "free" ? w.box : { ...w.free, x: x - w.free.w / 2, y: Math.max(0, y - 0.04) };
    grab.current = { id, dx: x - box.x, dy: y - box.y, trail: [[x, y, performance.now()]] };
    setHeld(id);
    patch(id, () => ({ box, state: "free", z: top() }));
  };
  const move = (x: number, y: number) => {
    const g = grab.current;
    if (!g) return;
    g.trail = [...g.trail.filter((p) => performance.now() - p[2] < 110), [x, y, performance.now()]];
    patch(g.id, (w) => ({ box: { ...w.box, x: x - g.dx, y: Math.max(0, y - g.dy) } }));
  };
  const snap = (id: string, state: keyof typeof SNAP) => {
    const name = live.current.find((w) => w.id === id)?.title;
    patch(id, () => ({ state, box: SNAP[state], z: top() }));
    setSaid(`"${name}" ${{ left: "snapped to the left half", right: "snapped to the right half", max: "is full screen", min: "is in the dock" }[state]}.`);
  };
  const up = () => {
    const g = grab.current;
    grab.current = null;
    setHeld(null);
    if (!g) return;
    const [a, b] = [g.trail[0], g.trail[g.trail.length - 1]];
    const dt = Math.max(0.016, (performance.now() - a[2]) / 1000);
    const ratio = (root.current?.clientHeight ?? 1) / (root.current?.clientWidth ?? 1);
    const vx = (b[0] - a[0]) / dt;
    const vy = ((b[1] - a[1]) * ratio) / dt;
    if (Math.max(Math.abs(vx), Math.abs(vy)) > FAST) {
      snap(g.id, Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "right" : "left") : vy > 0 ? "min" : "max");
      return;
    }
    patch(g.id, (w) => {
      const box = { ...w.box, x: Math.max(-0.1, Math.min(0.9, w.box.x)), y: Math.max(0, Math.min(0.8, w.box.y)) };
      return { box, free: box };
    });
  };

  // The webcam hand acts as the pointer.
  const act = useRef({ down, move, up });
  useEffect(() => {
    act.current = { down, move, up };
  });
  useEffect(() => {
    if (!camera || !root.current) return;
    let pinched = false;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.4 });
    io.observe(root.current);
    const stop = hand.onFrame(() => {
      const c = hand.cursor;
      const dot = cursor.current;
      if (dot) dot.style.opacity = c && seen ? "1" : "0";
      if (!c || !seen) {
        if (pinched) act.current.up();
        pinched = false;
        return;
      }
      const x = Math.max(0, Math.min(1, (c.x - 0.15) / 0.7));
      const y = Math.max(0, Math.min(1, (c.y - 0.15) / 0.6));
      if (dot) {
        dot.style.left = `${x * 100}%`;
        dot.style.top = `${y * 100}%`;
        dot.dataset.pinch = String(pinched);
      }
      if (!pinched && c.pinch < 0.28) {
        pinched = true;
        const hit = live.current
          .filter((w) => x >= w.box.x && x <= w.box.x + w.box.w && y >= w.box.y && y <= w.box.y + w.box.h)
          .sort((a, b) => b.z - a.z)[0];
        if (hit) act.current.down(hit.id, x, y);
      } else if (pinched && c.pinch > 0.42) {
        pinched = false;
        act.current.up();
      } else if (pinched) act.current.move(x, y);
    });
    return () => {
      io.disconnect();
      stop();
    };
  }, [camera]);

  const at = (e: RPointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const;
  };

  return (
    <div>
      <div className="desk" ref={root}>
        {wins.map((w) => (
          <div
            key={w.id}
            className="win"
            data-held={held === w.id}
            data-min={w.state === "min"}
            inert={w.state === "min"}
            style={{ left: `${w.box.x * 100}%`, top: `${w.box.y * 100}%`, width: `${w.box.w * 100}%`, height: `${w.box.h * 100}%`, zIndex: w.z, backgroundColor: w.color }}
          >
            <div
              className="win__bar"
              onPointerDown={(e) => {
                if (e.target instanceof HTMLButtonElement) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                down(w.id, ...at(e));
              }}
              onPointerMove={(e) => move(...at(e))}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <b>{w.title}</b>
              <span>
                <button type="button" aria-label={`Snap ${w.title} left`} onClick={() => snap(w.id, "left")}>
                  <i className="ico ico--l" />
                </button>
                <button type="button" aria-label={`Make ${w.title} full screen`} onClick={() => snap(w.id, "max")}>
                  <i className="ico ico--m" />
                </button>
                <button type="button" aria-label={`Snap ${w.title} right`} onClick={() => snap(w.id, "right")}>
                  <i className="ico ico--r" />
                </button>
              </span>
            </div>
            <div className="win__body">
              {w.id === "throw" ? <p className="win__big">Flick me at an edge</p> : null}
              {w.id === "rules" ? <p>A throw needs a firm grab, speed and a steady direction. Waving does nothing.</p> : null}
              {w.id === "tests" ? (
                <p>
                  <span className="win__big">146</span> tests, including ones that move real Windows windows.
                </p>
              ) : null}
            </div>
          </div>
        ))}
        <div className="desk__cursor" ref={cursor} aria-hidden />
        <div className="desk__dock">
          {wins
            .filter((w) => w.state === "min")
            .map((w) => (
              <button key={w.id} type="button" onClick={() => patch(w.id, (k) => ({ state: "free", box: k.free, z: top() }))}>
                {w.title}
              </button>
            ))}
        </div>
      </div>
      <p className="small desk__said" role="status">
        {camera ? "Your hand is the pointer. Pinch thumb and index to grab, let go while moving to throw." : said}
      </p>
    </div>
  );
}
