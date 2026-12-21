"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./skill-list.module.css";

const icons = ["javascript", "typescript", "python", "go", "php", "react", "react", "nextjs", "tailwindcss", "nodejs", "express", "laravel", "mongodb", "postgresql", "git", "figma"];

type Label = { name: string; anchor: number; above: boolean };

function positionLabel(name: string, button: HTMLButtonElement): Label {
  const grid = button.offsetParent as HTMLElement;
  const anchor = (button.offsetLeft + button.offsetWidth / 2) / grid.clientWidth;
  const { top, bottom } = grid.getBoundingClientRect();
  // Use the nearest free edge of the grid so a label never covers another skill.
  const above = top >= 44 && (button.offsetTop === 0 || bottom + 44 > innerHeight);
  return { name, anchor, above };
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
        {active?.name === name && <span className={styles.label} aria-hidden="true" data-above={active.above}
          style={{ left: `${active.anchor * 100}%`, translate: `${-active.anchor * 100}%` }}>
          {name}
        </span>}
      </div>;
    })}
  </div>;
}
