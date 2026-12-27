import Link from "next/link";
import { getProject, tones } from "@/content";
import { Title } from "./Title";

type Props = {
  slug: string;
  /** Title split into the lines it should be set on. */
  title: string[];
  lead: string;
  facts?: { value: string; label: string }[];
  children: React.ReactNode;
  className?: string;
};

/** One project on the home page: a coloured room with something to play with. */
export function Room({ slug, title, lead, facts, children, className = "" }: Props) {
  const p = getProject(slug)!;
  return (
    <section className={`room tone-${tones[slug]} ${className}`} id={slug} data-room aria-labelledby={`${slug}-h`}>
      <div className="wrap room__head">
        <Title id={`${slug}-h`} lines={title} />
        <p className="lead">{lead}</p>
      </div>
      {children}
      <div className="wrap room__foot">
        {facts ? (
          <dl className="facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="room__links">
          <Link href={`/projects/${slug}/`} aria-label={`How ${p.title} works`}>
            How it works
          </Link>
          <a href={p.repo} aria-label={`${p.title} source code on GitHub`}>
            Code
          </a>
          {p.live ? <a href={p.live.url}>{p.live.label}</a> : null}
        </p>
      </div>
    </section>
  );
}
