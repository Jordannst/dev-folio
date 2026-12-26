import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { caseSlugs } from "@/data/portfolio";
import { getCaseStudy } from "@/designs/classic/case-studies";
import { CaseVideo } from "@/designs/classic/components/case-video";
import { CommandMenu } from "@/designs/classic/components/command-menu";
import { Companion } from "@/designs/classic/components/companion";
import { HanddrawnRole } from "@/designs/classic/components/handdrawn-role";
import { Icon } from "@/designs/classic/components/icon";
import { PageTransition } from "@/designs/classic/components/page-transition";
import { BackLink } from "@/designs/classic/components/site-controls";
import { AwardLink } from "@/designs/classic/components/site-frame";
import { posterBlur } from "@/designs/classic/poster-blur";
import { socialPreview } from "@/lib/seo";
import styles from "@/designs/classic/components/case-study.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return caseSlugs.map(slug => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = getCaseStudy((await params).slug) ?? notFound();
  const url = `/projects/${study.slug}`;
  const title = `${study.title} Case Study`;
  return {
    title,
    description: study.overview,
    alternates: { canonical: url },
    openGraph: {
      ...socialPreview,
      title: `${title} | ${socialPreview.siteName}`,
      description: study.overview,
      url,
      images: study.image ? [{ url: study.image, alt: `${study.title} preview` }] : socialPreview.images,
    },
  };
}

function SiagaGallery() {
  const sizes = "(min-width: 976px) 409px, (min-width: 640px) 43vw, 92vw";
  return <section className={`${styles.rule} ${styles.gallery}`} aria-labelledby="workflow">
    <h2 id="workflow">From report to resolution</h2>
    <figure>
      <Image src="/images/siaga-report-map.webp" width={1024} height={576} sizes={sizes}
        alt="A photo of a damaged road and its location on a map of Airmadidi." />
      <figcaption><span>01</span> Pin the location</figcaption>
    </figure>
    <figure>
      <Image src="/images/siaga-resolution.webp" width={1024} height={576} sizes={sizes}
        alt="The report’s status history and before-and-after photos of the road." />
      <figcaption><span>02</span> Follow the response</figcaption>
    </figure>
  </section>;
}

export default async function CaseStudyPage({ params }: Props) {
  const study = getCaseStudy((await params).slug) ?? notFound();
  const next = getCaseStudy(caseSlugs[(caseSlugs.indexOf(study.slug) + 1) % caseSlugs.length]);
  const siaga = study.slug === "siaga";
  return <PageTransition>
    <main id="main" className={styles.shell}>
      <header className={styles.bar}>
        <div className={styles.trail}>
          <BackLink slug={study.slug} />
          <Link href="/projects" transitionTypes={["nav-back"]}>All projects</Link>
        </div>
        <div className={styles.companion}><Companion /></div>
        <CommandMenu />
      </header>

      <article>
        <header className={`${styles.rule} ${styles.intro}`}>
          <div className={styles.heading}>
            <div className={styles.title}>
              <h1 id="home" tabIndex={-1}>{study.title}</h1>
              <time>{study.year}</time>
            </div>
            {study.award && <p className={styles.note}>
              <svg viewBox="0 0 84 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M82 5C60 1 31 26 3 23m10-10L3 23l12 7" />
              </svg>
              <AwardLink award={study.award} />
            </p>}
          </div>
          <p className={styles.overview}>{study.overview}</p>
          {study.previewVideo && <ViewTransition name={`project-${study.slug}`} share="morph" default="none">
            <CaseVideo key={study.slug} src={study.previewVideo} poster={study.image} blur={study.image && posterBlur[study.image]} title={study.title} />
          </ViewTransition>}
          <div className={styles.facts}>
            <dl>
              <div><dt>My role</dt><dd>{siaga ? "Full-stack & AI integration" : study.role}</dd></div>
              <div><dt>Platform</dt><dd>{siaga ? "Mobile" : study.slug === "sorea-umkm-agent" ? "Chat\u00a0&\u00a0web" : "Web"}</dd></div>
            </dl>
            <div className={styles.sources}>
              {study.links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                {link.url.startsWith("https://github.com/") && <Icon name="github" width={20} height={20} />}
                {siaga ? "Team repositories" : link.label === "Live" ? "Visit site" : link.label}
                <Icon name="arrow" /><span className="sr-only"> (opens in new tab)</span>
              </a>)}
            </div>
          </div>
        </header>

        <div className={`${styles.rule} ${styles.story}`}>
          <h2>The problem</h2>
          <p>{study.problem}</p>
          <h2>My contribution</h2>
          <div>
            {study.contributions.map(([before, emphasis, after]) => (
              <p key={emphasis}>{before}<HanddrawnRole>{emphasis}</HanddrawnRole>{after}</p>
            ))}
            <ul className={styles.stack} aria-label="Technologies">
              {study.tags.map(tag => <li key={tag}>{tag}</li>)}
            </ul>
          </div>
        </div>
        {siaga && <SiagaGallery />}
      </article>

      {next && <footer className={`${styles.rule} ${styles.next}`}>
        <span>Next project</span>
        <Link href={`/projects/${next.slug}`} transitionTypes={["nav-forward"]}>{next.title} <Icon name="arrow" /></Link>
      </footer>}
    </main>
  </PageTransition>;
}
