type Props = { id?: string; lines: string[]; as?: "h1" | "h2" };

/** Very wide title, one word or line per row, sized so its longest line always fits. */
export function Title({ id, lines, as: Tag = "h2" }: Props) {
  const len = Math.max(5, ...lines.map((l) => l.length));
  return (
    <Tag id={id} className="title" aria-label={lines.join(" ")} style={{ "--len": len } as React.CSSProperties}>
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </Tag>
  );
}
