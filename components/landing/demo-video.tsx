"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// The recording already shows its own browser window, so it is not framed again.
const SOURCE = "/video/app-demo-v2.mp4";
const POSTER = "/video/app-demo-poster.jpg";
const ALT = "The MarketMind app researching a product and showing its verdict";

const CONTROL =
  "grid size-11 place-items-center rounded-full bg-deepest/70 text-white backdrop-blur-sm transition-colors hover:bg-deepest focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/** Plays while it's on screen and stops when it isn't. People who avoid motion get the poster and a play button. */
export function DemoVideo() {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const pausedByUser = useRef(false);

  const start = () => void video.current?.play().catch(() => undefined);

  useEffect(() => {
    const element = frame.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!element) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) video.current?.pause();
        else if (!reducedMotion && !pausedByUser.current) start();
      },
      { threshold: 0.4 },
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  function toggle() {
    pausedByUser.current = playing;
    if (playing) video.current?.pause();
    else start();
  }

  function replay() {
    if (!video.current) return;
    video.current.currentTime = 0;
    pausedByUser.current = false;
    start();
  }

  return (
    <div
      ref={frame}
      className="relative aspect-video overflow-hidden rounded-[1.25rem] bg-deepest shadow-[0_30px_80px_-20px_rgb(26_4_9/0.55)] sm:rounded-[2rem]"
    >
      {failed ? (
        <Image src={POSTER} alt={ALT} fill sizes="(min-width: 1180px) 1100px, 100vw" className="object-cover" />
      ) : (
        <>
          <video
            ref={video}
            src={SOURCE}
            poster={POSTER}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={ALT}
            className="size-full object-cover"
            onPlay={() => {
              setPlaying(true);
              setStarted(true);
            }}
            onPause={() => setPlaying(false)}
            onError={() => setFailed(true)}
          />
          {!started && (
            <button
              type="button"
              aria-label="Play the demo"
              onClick={toggle}
              className="absolute inset-0 grid place-items-center bg-deepest/20 focus-visible:outline-3 focus-visible:-outline-offset-8 focus-visible:outline-white"
            >
              <span className="grid size-20 place-items-center rounded-full bg-paper text-ink shadow-lg">
                <Play aria-hidden className="size-8 translate-x-0.5 fill-current" />
              </span>
            </button>
          )}
          <div className="absolute right-3 bottom-3 flex gap-2 sm:right-4 sm:bottom-4">
            <button type="button" aria-label="Replay the demo" onClick={replay} className={CONTROL}>
              <RotateCcw aria-hidden className="size-5" />
            </button>
            <button type="button" aria-label={playing ? "Pause the demo" : "Play the demo"} onClick={toggle} className={CONTROL}>
              {playing ? <Pause aria-hidden className="size-5 fill-current" /> : <Play aria-hidden className="size-5 fill-current" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
