"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { attach, createFeed, pump } from "./video-feed";
import styles from "./case-study.module.css";

export function CaseVideo({ src, poster, blur, title }: { src: string; poster?: string; blur?: string; title: string }) {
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

  // A poster that arrives after the box is on screen fades in over the blurred copy. Only after a click from
  // another page: on a first load the unfinished poster keeps the document from "complete", and the browser
  // paints it as it downloads, before this code runs.
  useLayoutEffect(() => {
    const video = player.current!;
    if (!poster || document.readyState !== "complete") return;
    const image = new Image();
    image.src = poster;
    if (image.complete) return;
    const reveal = () => { video.style.opacity = ""; };
    video.style.opacity = "0";
    image.decode().then(reveal, reveal);
    // The first frame can beat a slow or missing poster.
    video.addEventListener("loadeddata", reveal, { once: true });
  }, [poster]);

  // Not the autoplay attribute: it would ignore reduced motion and Data Saver.
  useEffect(() => {
    const current = feed.current;
    current.closed = false;
    const { connection } = navigator as Navigator & { connection?: { saveData: boolean } };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !connection?.saveData) {
      // A click on a project card slides this page in while the thumbnail morphs into this box. Starting the
      // video on top of that made Chrome drop frames on a 144 Hz display, so it waits for the transition to
      // end. The poster fills the box until then.
      const start = () => { if (!current.closed) play(); };
      const transition = (document as Document & { activeViewTransition?: ViewTransition | null }).activeViewTransition;
      if (transition) transition.finished.then(start, start);
      else start();
    }
    return () => { current.closed = true; current.active = false; };
  }, []);

  function toggle(event: MouseEvent<HTMLAnchorElement>) {
    const video = player.current;
    if (!video || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (video.paused) play();
    else video.pause();
  }

  // The poster is a file of its own. Until it arrives the box shows this small blurred copy, sent with the
  // page, in place of an empty frame.
  return <div className={styles.video} style={blur ? { backgroundImage: `url("${blur}")` } : undefined}>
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
