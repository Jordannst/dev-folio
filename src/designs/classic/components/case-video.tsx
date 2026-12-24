"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import styles from "./case-study.module.css";

export function CaseVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  // Not the autoplay attribute: it would ignore reduced motion and Data Saver.
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData: boolean } };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData) return;
    player.current!.play().catch(() => { /* Blocked, such as by iOS Low Power Mode: the button still offers Play. */ });
  }, []);

  function toggle(event: MouseEvent<HTMLAnchorElement>) {
    const video = player.current;
    if (!video || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (video.paused) video.play().catch(() => { /* The button still offers Play for a retry. */ });
    else video.pause();
  }

  return <div className={styles.video}>
    <video ref={player} muted loop playsInline preload="none" poster={poster} src={src}
      aria-label={`${title} video overview`} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    {/* A direct media link also works before hydration or without JavaScript. */}
    <a className={styles.play} href={src} role="button" aria-label={`${playing ? "Pause" : "Play"} ${title} video`}
      onClick={toggle} onKeyDown={event => {
        if (event.key === " ") { event.preventDefault(); event.currentTarget.click(); }
      }}>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="17" fill="#00121c99" stroke="white" strokeWidth="1.7" />
        <path d={playing ? "M12.5 11.5h4v13h-4zM19.5 11.5h4v13h-4z" : "M14 11.5 25 18 14 24.5Z"} fill="white" />
      </svg>
    </a>
  </div>;
}
