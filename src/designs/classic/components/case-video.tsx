"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { attach, createFeed, pump } from "./video-feed";
import styles from "./case-study.module.css";

export function CaseVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const player = useRef<HTMLVideoElement>(null);
  // Two chunks, about two seconds of video, so playback has a reserve when it starts.
  const feed = useRef(createFeed(256 * 1024));
  const [playing, setPlaying] = useState(false);
  // Chunk URLs of its own: the card this page opened from may still be reading the same chunk from the
  // cache, and Chrome refuses that overlap (see video-feed.ts).
  const chunks = `${src}?case`;

  function play() {
    const video = player.current!;
    feed.current.active = true;
    if (!video.src) attach(video, chunks, feed.current);
    else void pump(video, chunks, feed.current);
    // Blocked, such as by iOS Low Power Mode: the button still offers Play, and nothing downloads until then.
    video.play().catch(() => { feed.current.active = false; });
  }

  // Not the autoplay attribute: it would ignore reduced motion and Data Saver.
  useEffect(() => {
    const current = feed.current;
    current.closed = false;
    const { connection } = navigator as Navigator & { connection?: { saveData: boolean } };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !connection?.saveData) play();
    return () => { current.closed = true; current.active = false; };
  }, []);

  function toggle(event: MouseEvent<HTMLAnchorElement>) {
    const video = player.current;
    if (!video || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (video.paused) play();
    else video.pause();
  }

  return <div className={styles.video}>
    {/* No src here: play() attaches the chunked feed, which starts without reading the whole file. */}
    <video ref={player} muted loop playsInline preload="none" poster={poster}
      aria-label={`${title} video overview`} onPlay={() => setPlaying(true)}
      onPause={() => { feed.current.active = false; setPlaying(false); }}
      onTimeUpdate={event => { if (feed.current.active) void pump(event.currentTarget, chunks, feed.current); }} />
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
