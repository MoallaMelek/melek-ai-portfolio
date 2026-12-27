import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RenderBlock } from "@/components/Blocks";
import { MediaFigure } from "@/components/Media";
import { Title } from "@/components/Title";
import { Toc } from "@/components/Toc";
import { getProject, projects, tones } from "@/content";
import { SITE_URL } from "@/content/profile";

/** Titles break after their first word: "Agent / Crash Lab". */
const titleLines = (t: string) => (t.includes(" ") ? [t.slice(0, t.indexOf(" ")), t.slice(t.indexOf(" ") + 1)] : [t]);

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  const title = `${p.title}: ${p.headline.value}`;
  return {
    title: p.title,
    description: p.oneLiner,
    alternates: { canonical: `/projects/${p.slug}/` },
    openGraph: { type: "article", title, description: p.oneLiner, url: `/projects/${p.slug}/` },
    twitter: { card: "summary_large_image", title, description: p.oneLiner },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();

  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const tone = tones[p.slug];
  const toc = [...p.sections.map((s) => ({ id: s.id, title: s.title })), { id: "limits", title: "What it can't do yet" }];

  const ld = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: p.title,
    description: p.oneLiner,
    codeRepository: p.repo,
    programmingLanguage: p.stack.filter((s) => ["Python", "TypeScript", "JavaScript", "C (AVR)"].includes(s)),
    author: { "@id": `${SITE_URL}/#person` },
    url: `${SITE_URL}/projects/${p.slug}/`,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <header className={`case__head tone-${tone}`}>
        <div className="wrap">
          <Title as="h1" lines={titleLines(p.title)} />
          <div className="case__grid">
            <div className="case__intro">
              <p className="case__q">{p.question}</p>
              <p>{p.oneLiner}</p>
            </div>
            <dl className="case__meta">
              <div>
                <dt>{p.headline.value}</dt>
                <dd>{p.headline.label}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{p.status}</dd>
              </div>
              <div>
                <dt>Built with</dt>
                <dd>{p.stack.join(", ")}</dd>
              </div>
              <div className="row">
                <a className="btn" href={p.repo}>
                  Code on GitHub
                </a>
                {p.live ? (
                  <a className="btn" href={p.live.url}>
                    {p.live.label}
                  </a>
                ) : null}
              </div>
            </dl>
          </div>
        </div>
      </header>

      <div className="wrap">
        {p.cover?.kind === "video" ? (
          <div className="case__cover">
            <MediaFigure media={p.cover} priority caption={false} />
          </div>
        ) : null}
        <div className="case__body">
          <Toc items={toc} />
          <div>
            {p.sections.map((s) => (
              <section className="csec" id={s.id} key={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>{s.title}</h2>
                {s.blocks.map((b, i) => (
                  <RenderBlock key={i} block={b} tone={tone} />
                ))}
              </section>
            ))}
            <section className="csec" id="limits" aria-labelledby="limits-h">
              <h2 id="limits-h">What it can&apos;t do yet</h2>
              <ul className="limits">
                {p.limits.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>

      <Link className={`next tone-${tones[next.slug]}`} href={`/projects/${next.slug}/`}>
        <div className="wrap">
          <span>Next project</span>
          <Title lines={titleLines(next.title)} />
        </div>
      </Link>
    </article>
  );
}
