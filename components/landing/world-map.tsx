"use client";

import { useEffect, useRef } from "react";
import { createMapPainter } from "@/lib/map-painter";
import { cn } from "@/lib/utils";

const FRAME_MS = 1000 / 32;
/** Where a still map is frozen: far enough in for some dots to be lit. */
const STILL_SECONDS = 2;

/** The world in glowing dots. Stops while it's off screen, and stays still for people who prefer less motion. */
export function WorldMap({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const frame = canvas?.parentElement;
    if (!canvas || !frame) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let paint: ReturnType<typeof createMapPainter> | undefined;
    let request = 0;
    let last = 0;

    function tick(now: number) {
      request = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      pointer.x += (target.x - pointer.x) * 0.06;
      pointer.y += (target.y - pointer.y) * 0.06;
      paint?.(now / 1000, pointer);
    }
    const resize = new ResizeObserver(([{ contentRect }]) => {
      paint = createMapPainter(canvas, contentRect);
      paint(still ? STILL_SECONDS : performance.now() / 1000, pointer);
    });
    const visible = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(request);
      if (isIntersecting && !still) request = requestAnimationFrame(tick);
    });
    const follow = ({ clientX, clientY }: PointerEvent) => {
      target.x = (clientX / window.innerWidth) * 2 - 1;
      target.y = (clientY / window.innerHeight) * 2 - 1;
    };

    resize.observe(frame);
    visible.observe(canvas);
    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      cancelAnimationFrame(request);
      resize.disconnect();
      visible.disconnect();
      window.removeEventListener("pointermove", follow);
    };
  }, []);

  return (
    <div aria-hidden className={cn("pointer-events-none", className)}>
      <canvas ref={ref} className="size-full" />
    </div>
  );
}
