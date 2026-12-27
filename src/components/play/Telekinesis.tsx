"use client";

import { useEffect, useRef, useState } from "react";

// Frames from Telekinesis-CV/tools/fixture_demo.py: real EdgeSAM + app logic, synthetic desk and hand.
const STEPS = [
  "The desk, as the camera sees it.",
  "Touch the mug. A segmentation model finds its outline.",
  "Pinch and drag. It lifts, and the desk behind it is rebuilt.",
  "Let go. It floats.",
  "Pinch with a second hand to stretch and turn it.",
  "Close your fist and it disappears.",
  "Bring it back, then make a copy.",
  "Open your palm and everything resets.",
];

export function Telekinesis() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const visible = useRef(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (visible.current) setI((x) => (x + 1) % STEPS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [auto]);

  return (
    <div className="tk" ref={root}>
      <div className="tk__stage">
        {STEPS.map((s, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={k}
            src={`/projects/telekinesis/step-${k + 1}.webp`}
            alt={s}
            width={640}
            height={458}
            loading="lazy"
            decoding="async"
            data-on={k === i}
            aria-hidden={k !== i}
          />
        ))}
      </div>
      <ol className="tk__steps">
        {STEPS.map((s, k) => (
          <li key={k}>
            <button
              type="button"
              aria-current={k === i ? "step" : undefined}
              onClick={() => {
                setAuto(false);
                setI(k);
              }}
            >
              {s}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
