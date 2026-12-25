"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { preload as fetchAhead } from "react-dom";
import { attach, createFeed, pump } from "./video-feed";
import styles from "./projects.module.css";

type PreviewProps = {
  src: string;
  poster: string;
  title: string;
  href: string;
  sizes: string;
  active: boolean;
  preload?: boolean;
  demo?: {
    warm: () => void;
    open: (origin: HTMLButtonElement) => void;
    suspended: boolean;
  };
};

export function ProjectPreview({ src, poster, title, href, sizes, active, preload = false, demo }: PreviewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const pointed = useRef(false);
  const [canAutoPlay, setCanAutoPlay] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [manual, setManual] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const feed = useRef(createFeed());
  // Explicit play/stop wins over hover until focus and pointer both leave the card.
  const shouldPlay = !demo?.suspended && !failed && visible && pageVisible && (manual ?? (active && canAutoPlay));
  useEffect(() => { if (!active) setManual(null); }, [active]);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = matchMedia("(hover: hover) and (pointer: fine)");
    const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
    const policy = () => setCanAutoPlay(!reduced.matches && pointer.matches && !connection?.saveData);
    const visibility = () => { setPageVisible(!document.hidden); if (document.hidden) setManual(null); };
    policy(); visibility();
    reduced.addEventListener("change", policy); pointer.addEventListener("change", policy);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) setManual(null);
    }, { threshold: .1 });
    observer.observe(frame.current!);
    const current = feed.current;
    current.closed = false;
    return () => {
      current.closed = true; current.active = false;
      observer.disconnect();
      reduced.removeEventListener("change", policy); pointer.removeEventListener("change", policy);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    const element = video.current!;
    feed.current.active = shouldPlay;
    if (!shouldPlay) {
      element.pause();
      setPlaying(false);
      if (element.readyState > 0) element.currentTime = 0;
      return;
    }
    // Load on demand and start at once; the poster stays until frames flow. Warming nearby previews
    // made their downloads starve the hovered one. Leaving pauses and stops asking for chunks; what is
    // already appended stays for the next hover. A play() interrupted by a quick leave rejects with
    // AbortError, which is expected.
    if (!element.src) attach(element, src, feed.current);
    else void pump(element, src, feed.current);
    element.play().catch(() => {});
    return () => element.pause();
  }, [shouldPlay, src]);

  // The case study opens on this frame, unoptimized, as its video poster. Fetch it once the pointer shows
  // intent, behind the first chunks of the preview, so the box is not empty as the thumbnail morphs into it.
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData: boolean } };
    if (active && (playing || !shouldPlay) && !connection?.saveData) fetchAhead(poster, { as: "image" });
  }, [active, playing, shouldPlay, poster]);

  const image = <Image src={poster} alt={`${title} application preview`} width={1920} height={1080} preload={preload} sizes={sizes} />;
  return <div ref={frame} className={styles.frame} data-playing={playing && shouldPlay}>
    {demo
      ? <button type="button" className={styles.thumbnail} aria-haspopup="dialog" aria-label={`Try ${title} interactive demo`}
          onPointerMove={event => {
            // A scrolling page can enter a stationary pointer. Wait for intent before loading the map.
            if (event.pointerType === "mouse" && !pointed.current) {
              pointed.current = true;
              demo.warm();
            }
          }}
          onFocus={demo.warm} onClick={event => demo.open(event.currentTarget)}>{image}</button>
      : <Link className={styles.thumbnail} href={href} transitionTypes={["nav-forward"]} aria-label={`Open ${title} case study`}>
          {image}
        </Link>}
    <video ref={video} preload="none"
      width={1280} height={720} muted loop playsInline disablePictureInPicture aria-hidden="true"
      onPlaying={event => setPlaying(!event.currentTarget.paused)} onError={() => setFailed(true)}
      onTimeUpdate={event => { if (feed.current.active) void pump(event.currentTarget, src, feed.current); }} />
    {!failed && <button type="button" className={styles.playback} onClick={() => setManual(!shouldPlay)}
      aria-label={`Video preview: ${title}`} aria-pressed={shouldPlay} title={shouldPlay ? "Stop preview" : "Play preview"}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        {shouldPlay ? <rect x="3" y="3" width="10" height="10" rx="1.5" /> : <path d="M4 2.5 14 8 4 13.5Z" />}
      </svg>
    </button>}
  </div>;
}
