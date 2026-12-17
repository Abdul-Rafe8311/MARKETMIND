"use client";

import { Play, VideoOff, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const SOURCE = "/video/explainer.mp4";
const POSTER = "/video/explainer-poster.jpg";
const CAPTIONS = "/video/explainer.vtt";

/** Opens the explainer in a modal. The browser's own dialog handles the focus trap, Esc, and returning focus to the button. */
export function ExplainerButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);

  function show() {
    setMissing(false);
    setOpen(true);
    dialog.current?.showModal();
  }

  return (
    <>
      <Button size="lg" variant="outline" onClick={show}>
        <Play aria-hidden className="size-5 fill-current" />
        See how it works
      </Button>
      <dialog
        ref={dialog}
        aria-label="How MarketMind works"
        onClose={() => setOpen(false)}
        // A click on the dark area outside is a click on the dialog itself, never on what's inside it.
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(64rem,calc(100vw-1.5rem))] overflow-visible rounded-3xl bg-paper p-0 text-ink backdrop:bg-black/80"
      >
        <button
          type="button"
          aria-label="Close the video"
          onClick={() => dialog.current?.close()}
          className="absolute -top-3 -right-3 z-10 grid size-11 place-items-center rounded-full bg-on-brand text-brand shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white sm:-top-4 sm:-right-4"
        >
          <X aria-hidden className="size-5" />
        </button>
        {open && (
          <div className="aspect-video overflow-hidden rounded-3xl bg-deepest">
            {missing ? (
              <div role="status" className="grid size-full place-items-center p-6 text-center text-white">
                <div>
                  <VideoOff aria-hidden className="mx-auto size-10" />
                  <p className="type-h3 mt-3">Video coming soon</p>
                  <p className="mt-1 text-white/80">In the meantime, try a sample report.</p>
                </div>
              </div>
            ) : (
              <video
                src={SOURCE}
                poster={POSTER}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="size-full"
                // Only the video's own load error counts, never one passed up from the captions track.
                onError={({ target, currentTarget }) => {
                  const { error, networkState } = currentTarget;
                  if (target !== currentTarget || !error) return;
                  console.error("Explainer video failed", { code: error.code, message: error.message, networkState });
                  setMissing(true);
                }}
              >
                {/* Captions are optional: the file may not exist. */}
                <track kind="captions" src={CAPTIONS} srcLang="en" label="English" default />
              </video>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
