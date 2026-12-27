import type { Block } from "@/content/types";
import { Network } from "./hand/Network";
import { MediaFigure } from "./Media";
import { CrashLab } from "./play/CrashLab";
import { Desktop } from "./play/Desktop";
import { Dungeon } from "./play/Dungeon";
import { Goblin } from "./play/Goblin";
import { Piano } from "./play/Piano";
import { Telekinesis } from "./play/Telekinesis";

const EXHIBITS = { network: Network, piano: Piano, goblin: Goblin, crash: CrashLab, dungeon: Dungeon, desktop: Desktop, telekinesis: Telekinesis };

/** Percent cells get a bar so the eye can compare without reading every number. */
function Cell({ value, numeric }: { value: string; numeric: boolean }) {
  if (!numeric) return <td>{value}</td>;
  const pct = /^(\d+(?:\.\d+)?)%$/.exec(value.trim());
  return (
    <td className="n">
      {value}
      {pct ? <i className="bar" style={{ "--w": `${Math.min(100, Number(pct[1]))}%` } as React.CSSProperties} aria-hidden /> : null}
    </td>
  );
}

export function RenderBlock({ block, tone }: { block: Block; tone: string }) {
  switch (block.type) {
    case "prose":
      return (
        <div className="prose">
          {block.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      );
    case "media":
      return <MediaFigure media={block.media} />;
    case "gallery":
      return (
        <div className="gallery">
          {block.items.map((x) => (
            <MediaFigure key={x.src} media={x} />
          ))}
        </div>
      );
    case "metrics":
      return (
        <div className="metrics">
          {block.items.map((x) => (
            <div key={x.label}>
              <b>{x.value}</b>
              <span>{x.label}</span>
              {x.note ? <small>{x.note}</small> : null}
            </div>
          ))}
        </div>
      );
    case "table":
      return (
        <div className="table-wrap" tabIndex={0} role="region" aria-label={block.caption ?? "Table"}>
          <table>
            {block.caption ? <caption>{block.caption}</caption> : null}
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, ri) => (
                <tr key={ri}>
                  <th scope="row">{r[0]}</th>
                  {r.slice(1).map((c, ci) => (
                    <Cell key={ci} value={c} numeric={!!block.numeric?.includes(ci + 1)} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "flow":
      return (
        <div>
          <ol className="flow" aria-label="Pipeline, in order">
            {block.flow.stages.map((s) => (
              <li key={s.label}>
                <b>{s.label}</b>
                {s.lanes ? (
                  <ul>
                    {s.lanes.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                ) : null}
                {s.note ? <p>{s.note}</p> : null}
              </li>
            ))}
          </ol>
          {block.caption ? <p className="cap">{block.caption}</p> : null}
        </div>
      );
    case "spec":
      return (
        <dl className="spec">
          {block.items.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      );
    case "notes":
      return (
        <div className="notes">
          {block.items.map((n) => (
            <div key={n.title}>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
            </div>
          ))}
        </div>
      );
    case "quote":
      return (
        <blockquote className="pull">
          <p>{block.text}</p>
        </blockquote>
      );
    case "exhibit": {
      const Exhibit = EXHIBITS[block.id];
      return (
        <div className={`exhibit tone-${tone}`}>
          <Exhibit />
        </div>
      );
    }
  }
}
