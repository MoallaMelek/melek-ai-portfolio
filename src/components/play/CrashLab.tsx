"use client";

import { useEffect, useRef, useState } from "react";

// Replays cells recorded by agent-crash-lab (docs/evidence/latest/results.json). Nothing is
// simulated here: each kill moment and setting maps to one recorded run.
type Event = { attempt: number; event: string; effect_id?: string; replayed?: boolean };
type Cell = { id: string; verdict: string; charges: number; events: Event[] };
type Data = { cells: Record<string, Cell> };

const STOPS = [
  { id: "before", label: "Before the card is charged", keyed: false },
  { id: "after", label: "Right after the card is charged", keyed: true },
  { id: "answer", label: "While it writes its answer", keyed: true },
];

const SAY: Record<string, string> = {
  attempt_started: "Agent starts",
  model_invoked: "Asks the model what to do",
  tool_started: "Calls the payment tool",
  effect_committed: "Card charged",
  kill: "Killed",
  run_completed: "Done, tells the customer it worked",
};

const line = (e: Event) => {
  if (e.event === "attempt_started" && e.attempt === 2) return "Agent restarts from its saved history";
  if (e.event === "effect_committed" && e.replayed) return "Provider recognises the order, no new charge";
  return SAY[e.event];
};

export function CrashLab() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [keyed, setKeyed] = useState(false);
  const [run, setRun] = useState<{ stop: string; keyed: boolean; n: number } | null>(null);
  const [shown, setShown] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        fetch("/data/crash.json")
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then(setData)
          .catch(() => setFailed(true));
      },
      { rootMargin: "600px" },
    );
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const cell = run && data ? data.cells[run.stop + (run.keyed ? "-key" : "")] : null;
  const events = cell?.events.filter((e) => SAY[e.event]) ?? [];
  const total = events.length;

  useEffect(() => {
    if (!run || !total) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setShown((x) => (x >= total ? x : x + 1)), 430);
    return () => window.clearInterval(id);
  }, [run, total]);

  const kill = (stop: string, withKey = keyed) => {
    setRun((r) => ({ stop, keyed: withKey, n: (r?.n ?? 0) + 1 }));
    setShown(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 99 : 1);
  };

  const seen = events.slice(0, shown);
  const charges = seen.filter((e) => e.event === "effect_committed" && !e.replayed);
  const done = !!cell && shown >= total;

  return (
    <div className="crash" ref={root}>
      <div className="crash__pick">
        <h3>When do you kill the agent?</h3>
        {STOPS.map((s) => (
          <button key={s.id} type="button" className="kill" aria-pressed={run?.stop === s.id} disabled={!data || (keyed && !s.keyed)} onClick={() => kill(s.id)}>
            {s.label}
          </button>
        ))}
        <label className="check">
          <input
            type="checkbox"
            checked={keyed}
            onChange={(e) => {
              setKeyed(e.target.checked);
              const s = STOPS.find((x) => x.id === run?.stop);
              if (run && s?.keyed) kill(run.stop, e.target.checked);
              else setRun(null);
            }}
          />
          Send the order number with every payment
        </label>
        {failed ? <p>The recorded runs could not load. They are in the repository.</p> : null}
      </div>

      <ol className="crash__log" aria-label="What the agent did">
        {(cell ? seen : []).map((e, i) => (
          <li key={i} data-kind={e.event === "kill" ? "kill" : e.event === "effect_committed" && !e.replayed ? "charge" : undefined}>
            {line(e)}
          </li>
        ))}
        {!cell ? <li className="crash__empty">The agent is about to charge a card for order 1001.</li> : null}
      </ol>

      <div className="receipt" aria-live="polite">
        <p className="receipt__head">
          FakePay
          <span>Order 1001</span>
        </p>
        {charges.map((c) => (
          <p className="receipt__row" key={c.effect_id}>
            Charge {c.effect_id}
          </p>
        ))}
        <p className="receipt__total">
          <b>{charges.length}</b> {charges.length === 1 ? "charge" : "charges"}
        </p>
        {done ? (
          <p className="receipt__verdict">
            {cell.charges > 1 ? "The customer paid twice. Tick the box and kill it again." : run?.keyed ? "The same crash, one charge." : "Safe this time. Try a later moment."}
          </p>
        ) : null}
      </div>
    </div>
  );
}
