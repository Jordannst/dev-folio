"use client";

import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import styles from "./case-study.module.css";

export function CaseVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function play(event: MouseEvent<HTMLAnchorElement>) {
    const video = player.current;
    if (!video || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Expose the native controls before transferring keyboard focus.
    flushSync(() => setStarted(true));
    video.focus({ preventScroll: true });
    void video.play().catch(() => { /* The native player remains available for a retry. */ });
  }

  return <div className={styles.video}>
    <video ref={player} controls={started} playsInline preload="none" poster={poster} src={src}
      aria-hidden={!started} aria-label={`${title} video overview`} />
    {/* A direct media link also works before hydration or without JavaScript. */}
    {!started && <a className={styles.play} href={src} role="button" aria-label={`Play ${title} video`}
      onClick={play} onKeyDown={event => {
        if (event.key === " ") { event.preventDefault(); event.currentTarget.click(); }
      }}>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="17" fill="#00121c99" stroke="white" strokeWidth="1.7" />
        <path d="M14 11.5 25 18 14 24.5Z" fill="white" />
      </svg>
    </a>}
  </div>;
}
