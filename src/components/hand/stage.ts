import { hand } from "@/lib/hand/engine";
import { HandRenderer } from "@/lib/hand/render";
import { ROOMS } from "@/lib/rooms";

type Layout = (w: number, h: number) => { x: number; y: number; unit: number };
type Stage = {
  root: HTMLElement | null;
  /** Layer that carries the next colour while it spreads. */
  wipe: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  layout: Layout;
  onFrame?: () => void;
  onEnter?: () => void;
};

/** Draws the shared hand in a section and floods the section with the colour its lamps ask for. */
export function mountStage({ root: el, wipe: paint, canvas: cv, layout, onFrame, onEnter }: Stage) {
    if (!el || !paint || !cv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: HandRenderer | null | undefined;
    let place = { x: 0, y: 0, unit: 1 };
    let last = 0;
    let lamps = -1;
    let shown = "";
    let anim: Animation | null = null;

    const flood = (first: boolean) => {
      const room = ROOMS[hand.getSnapshot().lamps];
      if (hand.getSnapshot().lamps === lamps) return;
      lamps = hand.getSnapshot().lamps;
      anim?.cancel();
      if (shown) el.style.backgroundColor = shown;
      shown = room.bg;
      el.style.color = room.fg;
      el.dataset.dark = room.fg === "#ffffff" ? "true" : "false";
      if (first || reduced) {
        el.style.backgroundColor = room.bg;
        return;
      }
      paint.style.backgroundColor = room.bg;
      const at = `${place.x}px ${place.y}px`;
      const r = Math.hypot(Math.max(place.x, el.clientWidth - place.x), Math.max(place.y, el.clientHeight - place.y));
      anim = paint.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${r}px at ${at})` }], {
        duration: 620,
        easing: "cubic-bezier(.3,0,.2,1)",
      });
      anim.onfinish = () => {
        el.style.backgroundColor = room.bg;
      };
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      place = layout(w, h);
      // A hand pointing sideways needs more room: lift it, shrink it and move it off the text.
      const lean = hand.points[27] / (Math.hypot(hand.points[27], hand.points[28]) || 1);
      const side = lean * lean;
      place.unit *= 1 - 0.2 * side;
      place.x += 0.28 * lean * side * place.unit;
      place.y -= 0.8 * side * place.unit;
      place.x += hand.offset[0] * place.unit * 1.4;
      place.y -= hand.offset[1] * place.unit * 0.8;
      if (renderer === undefined) renderer = HandRenderer.create(cv);
      const ink = ROOMS[hand.getSnapshot().lamps].ink;
      if (renderer) renderer.draw(hand.points, hand.palm(), place.x, place.y, place.unit, ink, dt);
      else sketch(cv, place, ink.fill);
      onFrame?.();
    };

    let stop: (() => void) | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !stop) {
          last = 0;
          onEnter?.();
          stop = hand.onFrame(frame);
        } else if (!e.isIntersecting && stop) {
          stop();
          stop = null;
        }
      },
      { threshold: 0.02 },
    );
    io.observe(el);
    flood(true);
    const off = hand.subscribe(() => flood(false));
    const look = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hand.look = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1];
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      io.disconnect();
      stop?.();
      off();
      anim?.cancel();
      window.removeEventListener("pointermove", look);
    };
}

const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]];

/** Plain line drawing for browsers without WebGL 2. */
function sketch(cv: HTMLCanvasElement, at: { x: number; y: number; unit: number }, color: string) {
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  cv.width = cv.clientWidth;
  cv.height = cv.clientHeight;
  const [px, py] = hand.palm();
  const X = (i: number) => at.x + (hand.points[i * 3] - px) * at.unit;
  const Y = (i: number) => at.y - (hand.points[i * 3 + 1] - py) * at.unit;
  ctx.strokeStyle = color;
  ctx.lineWidth = at.unit * 0.22;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const b of BONES) {
    ctx.beginPath();
    b.forEach((i, k) => (k ? ctx.lineTo(X(i), Y(i)) : ctx.moveTo(X(i), Y(i))));
    ctx.stroke();
  }
}
