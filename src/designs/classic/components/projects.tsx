"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { filterProjects, type Project, type ProjectFilter } from "@/data/portfolio";
import { Icon, NoteArrow } from "./icon";
import { ProjectPreview } from "./project-preview";
import { SiagaDemo, type DemoHandle } from "./siaga-demo";
import { AwardLink, SectionHeading } from "./site-frame";
import styles from "./projects.module.css";

const filters: { id: ProjectFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ai", label: "AI" },
  { id: "business", label: "Business" },
];

export function Projects({ projects, archive = false }: { projects: Project[]; archive?: boolean }) {
  const [active, setActive] = useState<ProjectFilter>("all");
  const [focused, setFocused] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const visible = filterProjects(active, projects);

  return <>
    <div className={styles.header}>
      {!archive && <SectionHeading id="projects">Selected Projects</SectionHeading>}
      <div className={`project-tabs ${styles.tabs}`} role="tablist" aria-label="Project category">
        {filters.map(({ id, label }, index) => (
          <button type="button" key={id} ref={node => { tabs.current[index] = node; }} role="tab" id={`tab-${id}`}
            aria-controls="project-panel" aria-selected={active === id} tabIndex={focused === index ? 0 : -1}
            onFocus={() => setFocused(index)} onClick={() => { setFocused(index); setActive(id); }} onKeyDown={event => {
              const last = filters.length - 1;
              const next = event.key === "ArrowRight" ? (index + 1) % filters.length
                : event.key === "ArrowLeft" ? (index + last) % filters.length
                : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
              if (next >= 0) { event.preventDefault(); tabs.current[next]?.focus(); }
            }}>
            <span>{label}</span>
          </button>
        ))}
        {!archive && visible[0]?.award && <NoteArrow />}
      </div>
    </div>
    <div id="project-panel" role="tabpanel" aria-labelledby={`tab-${active}`} tabIndex={0} className={styles.grid} key={active}>
      {visible.map((project, index) => (
        <ProjectCard key={project.slug} project={project} archive={archive} preload={archive && index === 0 && active === "all"} />
      ))}
    </div>
  </>;
}

function ProjectCard({ project, archive, preload }: { project: Project; archive: boolean; preload: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const card = useRef<HTMLElement>(null);
  const demo = useRef<DemoHandle>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const featured = project.slug === "siaga";
  const href = `/projects/${project.slug}`;
  const sizes = featured
    ? "(min-width: 1640px) 820px, (min-width: 1280px) 50vw, (min-width: 696px) 640px, 92vw"
    : "(min-width: 1640px) 400px, (min-width: 1280px) 25vw, (min-width: 1024px) 310px, (min-width: 696px) 640px, 92vw";
  const Heading = archive ? "h2" : "h3";

  // A pointer that entered before hydration never fires onPointerEnter.
  useEffect(() => { if (card.current?.matches(":hover")) setHovered(true); }, []);

  return <article ref={card} className={`project-card ${styles.card}`} data-project={project.slug}
    onPointerEnter={event => { if (event.pointerType !== "touch") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={event => { if (event.target.matches(":focus-visible")) setFocused(true); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
      {project.previewVideo
        ? <ProjectPreview src={project.previewVideo} poster={project.image} title={project.title} href={href}
            demo={featured ? {
              warm: () => demo.current?.warm(),
              open: origin => demo.current?.open(origin),
              suspended: demoOpen,
            } : undefined}
            active={hovered || focused} preload={preload} sizes={sizes} />
        : <Link className={styles.frame} href={href} transitionTypes={["nav-forward"]}>
            <Image src={project.image} alt={`Read the ${project.title} case study`} width={project.imageWidth} height={project.imageHeight} preload={preload} sizes={sizes} />
          </Link>}
    </ViewTransition>
    <div className={styles.details}>
      <div className={styles.title}>
        <Heading>{project.title}</Heading>
        <time>{project.year}</time>
        {project.award && <p className={styles.award}><NoteArrow /><AwardLink award={project.award} /></p>}
      </div>
      {featured
        ? <p className={styles.contribution}>
            <span>I worked on full-stack development and AI integration for a civic reporting app.</span>
            <span>Full-stack development &amp; AI integration</span>
          </p>
        : <p className={styles.role}>{project.role}</p>}
      {(!featured || archive) && <p className={styles.description}>{project.description}</p>}
      {archive && <div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
      <div className={styles.actions}>
        {featured && <SiagaDemo ref={demo} poster={project.image} onOpenChange={setDemoOpen} />}
        <Link href={href} className={styles.read} transitionTypes={["nav-forward"]} aria-label={`Read case study: ${project.title}`}>
          Read case study <Icon name="arrow" />
        </Link>
        {project.links.map(link => {
          const github = link.label === "GitHub";
          const label = github && featured ? "Team repos" : link.label;
          return <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
            aria-label={`${label}: ${project.title} (opens in new tab)`}>
            {github && <Icon name="github" />}{label} <Icon name="arrow" />
          </a>;
        })}
      </div>
    </div>
  </article>;
}
