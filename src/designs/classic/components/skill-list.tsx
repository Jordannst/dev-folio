"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./skill-list.module.css";

const icons = ["javascript", "typescript", "python", "go", "php", "react", "react", "nextjs", "tailwindcss", "nodejs", "express", "laravel", "mongodb", "postgresql", "git", "figma"];

type Label = { name: string; style: CSSProperties };

function positionLabel(name: string, button: HTMLButtonElement): Label {
  const grid = button.offsetParent as HTMLElement;
  const anchor = (button.offsetLeft + button.offsetWidth / 2) / grid.clientWidth * 100;
  const rect = button.getBoundingClientRect();
  // Stay next to the button, so a middle row's label never reads as the name of a skill in the last row.
  const above = rect.top >= 44 && (button.offsetTop === 0 || rect.bottom + 44 > innerHeight);
  const offset = 8 + (above ? grid.clientHeight - button.offsetTop : button.offsetTop + button.offsetHeight);
  return { name, style: {
    [above ? "bottom" : "top"]: offset, left: `${anchor}%`, translate: `${-anchor}%`,
    // Inside the grid the label overlaps another row: let taps and hover reach the skill underneath.
    pointerEvents: offset < grid.clientHeight ? "none" : undefined,
  } };
}

export function SkillList({ skills }: { skills: { name: string }[] }) {
  const list = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<Label | null>(null);
  const [selected, setSelected] = useState<Label | null>(null);
  const active = hovered ?? selected;

  useEffect(() => {
    const dismiss = () => { setHovered(null); setSelected(null); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!list.current?.contains(event.target as Node)) dismiss();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", dismiss);
    };
  }, []);

  return <div ref={list} className={`skill-list ${styles.list}`} role="list" aria-label="Tech stack">
    {skills.map(({ name }, index) => {
      const icon = icons[index];
      return <div key={name} role="listitem" data-skill={name} onPointerLeave={() => setHovered(null)}>
        <button type="button" className={styles.skill} aria-label={name} data-expanded={active?.name === name}
          onPointerEnter={event => {
            if (event.pointerType !== "touch") setHovered(positionLabel(name, event.currentTarget));
          }}
          onFocus={event => {
            if (!event.currentTarget.matches(":focus-visible")) return;
            setHovered(null);
            setSelected(positionLabel(name, event.currentTarget));
          }}
          onBlur={() => setSelected(null)}
          onClick={event => {
            setHovered(null);
            setSelected(selected?.name === name ? null : positionLabel(name, event.currentTarget));
          }}>
          <Image src={`/icons/${icon}.svg`} width={21} height={21} alt="" className={["nextjs", "express"].includes(icon) ? styles.monoIcon : undefined} />
        </button>
        {active?.name === name && <span className={styles.label} aria-hidden="true" style={active.style}>{name}</span>}
      </div>;
    })}
  </div>;
}
