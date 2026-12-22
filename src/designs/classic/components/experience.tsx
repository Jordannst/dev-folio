"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Experience as ExperienceItem } from "@/data/portfolio";
import { Icon } from "./icon";

const dateLabel = (value: string) => new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}-01T00:00:00Z`));

export function Experience({ items }: { items: ExperienceItem[] }) {
  const [expanded, setExpanded] = useState<number[]>(() => items.flatMap((item, i) => item.systems ? [i] : []));
  const reduced = useReducedMotion();
  return <div className="experience-list">{items.map((item, index) => {
    const open = expanded.includes(index);
    return <article className="experience-row cross-line" key={item.organization}>
      <h3><button className="experience-toggle" aria-expanded={open} aria-controls={`experience-detail-${index}`} onClick={() => setExpanded(prev => open ? prev.filter(i => i !== index) : [...prev, index])}>
        <span className={`organization-mark organization-${index}${item.logo ? " organization-logo" : ""}`} aria-hidden="true">{item.logo ? <Image src={item.logo.src} width={item.logo.width} height={item.logo.height} sizes="128px" alt="" /> : ["LXVI", "KD", "UV"][index]}</span>
        <span className="experience-title"><span>{item.organization}</span><span className="experience-role">{item.role}</span></span>
        <span className="experience-date">{dateLabel(item.startDate)} – {item.endDate ? dateLabel(item.endDate) : "Present"}</span>
        <Icon name="chevron" className={open ? "chevron expanded" : "chevron"} />
      </button></h3>
      {item.systems && <dl className="system-list">
        {item.systems.map(system => <div key={system.name}>
          <dt>{system.name}</dt>
          <dd><span>{system.description}</span><span>{system.short}</span></dd>
        </div>)}
      </dl>}
      <div id={`experience-detail-${index}`} inert={!open}>
        <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : .25 }} className="experience-detail-wrap">
          {item.contributions ? <div className="experience-evidence">
            <span><Icon name="merge" />{item.contributions.merged} merged pull requests · <time dateTime={item.contributions.asOf}>as of {dateLabel(item.contributions.asOf)}</time></span>
            <div className="experience-links">
              <Link href="/projects/simpeg" transitionTypes={["nav-forward"]}>Internship summary <Icon name="arrow" /></Link>
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                LLDIKTI article <Icon name="arrow" /><span className="sr-only"> about SIMPEG and SAKIP (opens in a new tab)</span>
              </a>
            </div>
          </div> : <div className="experience-detail"><p>{item.summary}</p><ul>{item.highlights.map(line => <li key={line}>{line}</li>)}</ul><div className="tags">{item.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div>}
        </motion.div>}</AnimatePresence>
      </div>
    </article>;
  })}</div>;
}
