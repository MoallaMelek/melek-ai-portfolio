"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// A small rebuild of one DÉCLIC exercise: hear a melody, play it back, see each note's timing.
const BEAT = 0.56;
const TUNE = [64, 64, 65, 67, 67, 65, 64, 62]; // Ode to Joy, Beethoven, 1824
const OK = 0.09;
const FIRST = 60;
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const NAMES = ["C", "C sharp", "D", "D sharp", "E", "F", "F sharp", "G", "G sharp", "A", "A sharp", "B"];
const KEYS: Record<string, number> = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ";": 76 };

const whites = Array.from({ length: 15 }, (_, i) => FIRST + 12 * Math.floor(i / 7) + WHITE[i % 7]);
const sharpAfter = (n: number) => [0, 2, 5, 7, 9].includes(n % 12);

type Hit = { note: number; at: number };
type Phase = "idle" | "listen" | "play" | "done";

export function Piano() {
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);
  const start = useRef(0);
  const visible = useRef(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lit, setLit] = useState<number | null>(null);
  const [cursor, setCursor] = useState(-1);
  const [hits, setHits] = useState<Hit[]>([]);

  const sound = useCallback((note: number, when = 0) => {
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    const t = ctx.currentTime + when;
    const f = 440 * 2 ** ((note - 69) / 12);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.32, t + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0008, t + 1.5);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(f * 7, t);
    tone.frequency.exponentialRampToValueAtTime(f * 2, t + 0.9);
    tone.connect(out).connect(ctx.destination);
    [1, 2.001, 3.003].forEach((m, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i ? "sine" : "triangle";
      o.frequency.value = f * m;
      g.gain.value = [1, 0.28, 0.1][i];
      o.connect(g).connect(tone);
      o.start(t);
      o.stop(t + 1.6);
    });
  }, []);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const listen = () => {
    clear();
    setHits([]);
    setPhase("listen");
    TUNE.forEach((n, i) => {
      sound(n, 0.15 + i * BEAT);
      timers.current.push(
        window.setTimeout(() => {
          setLit(n);
          setCursor(i);
        }, 150 + i * BEAT * 1000),
        window.setTimeout(() => setLit(null), 150 + (i + 0.72) * BEAT * 1000),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setPhase("play");
          setCursor(0);
        },
        250 + TUNE.length * BEAT * 1000,
      ),
    );
  };

  const press = useCallback(
    (note: number) => {
      sound(note);
      setLit(note);
      timers.current.push(window.setTimeout(() => setLit((x) => (x === note ? null : x)), 220));
      if (phase !== "play") return;
      const now = performance.now() / 1000;
      if (!hits.length) start.current = now;
      const next = [...hits, { note, at: now - start.current }];
      setHits(next);
      setCursor(next.length);
      if (next.length === TUNE.length) setPhase("done");
    },
    [phase, hits, sound],
  );

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      clear();
    };
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!visible.current || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const n = KEYS[e.key.toLowerCase()];
      if (n) press(n);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [press]);

  const late = hits.map((h, i) => h.at - i * BEAT);
  const right = hits.filter((h, i) => h.note === TUNE[i]).length;
  const drift = late.length > 1 ? late.slice(1).reduce((a, b) => a + b, 0) / (late.length - 1) : 0;
  const verdict = (i: number) => (hits[i].note !== TUNE[i] ? "wrong" : Math.abs(late[i]) <= OK ? "good" : late[i] < 0 ? "early" : "late");
  const ms = Math.round(Math.abs(drift) * 1000);

  const text =
    phase === "idle"
      ? "Hear eight notes, then play them back. You can also just play."
      : phase === "listen"
        ? "Listen."
        : phase === "play"
          ? hits.length
            ? `${TUNE.length - hits.length} to go.`
            : "Your turn. Start on the marked key."
          : `${right} of 8 notes right. ${ms < 45 ? "Your timing is spot on." : drift < 0 ? `You rush: ${ms} ms early on average.` : `You drag: ${ms} ms late on average.`}`;

  return (
    <div className="piano" ref={root}>
      <div className="piano__top wrap">
        <button type="button" className="btn btn--solid" onClick={listen} disabled={phase === "listen"}>
          {phase === "idle" ? "Play me the melody" : "Play it again"}
        </button>
        <p role="status">{text}</p>
      </div>
      <div className="roll wrap" aria-hidden>
        {TUNE.map((n, i) => (
          <div key={i} className="roll__beat" data-now={cursor === i && phase !== "done"}>
            <i className="roll__note" style={{ bottom: `${(n - 60) * 9 + 12}%` }} />
            {hits[i] ? (
              <b
                className={`roll__hit roll__hit--${verdict(i)}`}
                style={{
                  bottom: `${Math.max(0, Math.min(88, (hits[i].note - 60) * 9 + 12))}%`,
                  left: `${8 + Math.max(-60, Math.min(90, (late[i] / BEAT) * 100))}%`,
                }}
              >
                <span>{verdict(i) === "good" ? "on time" : verdict(i) === "wrong" ? "wrong key" : verdict(i)}</span>
              </b>
            ) : null}
          </div>
        ))}
      </div>
      <div className="keys">
        {whites.map((n) => (
          <div className="keys__slot" key={n}>
            <button
              type="button"
              className="key"
              data-lit={lit === n}
              data-hint={phase === "play" && !hits.length && n === TUNE[0]}
              aria-label={`${NAMES[n % 12]} ${Math.floor(n / 12) - 1}`}
              onPointerDown={(e) => {
                e.preventDefault();
                press(n);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (!e.repeat) press(n);
                }
              }}
            />
            {sharpAfter(n) && n !== whites[whites.length - 1] ? (
              <button
                type="button"
                className="key key--sharp"
                data-lit={lit === n + 1}
                aria-label={`${NAMES[(n + 1) % 12]} ${Math.floor(n / 12) - 1}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  press(n + 1);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!e.repeat) press(n + 1);
                  }
                }}
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
