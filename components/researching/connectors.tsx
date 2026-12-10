"use client";

import { useEffect, useId, useState, type RefObject } from "react";
import { connect, type Box, type Link } from "@/lib/connectors";
import { cn } from "@/lib/utils";
import { STAGE_IDS, type Stage, type StageId } from "@/lib/workflow";

type Flow = "idle" | "flowing" | "complete";

const PARTICLES = [0, 1, 2, 3];
const PARTICLE_GAP_MS = 650;

type ConnectorsProps = { board: RefObject<HTMLElement | null>; panels: RefObject<HTMLElement[]>; stages: Record<StageId, Stage> };

/** The neon lines between agents, with data travelling along the ones in use. */
export function Connectors({ board, panels, stages }: ConnectorsProps) {
  const id = useId();
  const links = useLinks(board, panels);
  const flows = links.map((_, index) => flowBetween(stages[STAGE_IDS[index]], stages[STAGE_IDS[index + 1]]));

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <svg className="absolute inset-0 size-full overflow-visible" fill="none">
        <defs>
          <marker id={`${id}tip`} viewBox="0 0 10 10" refX="4" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 10 5 0 10 2.5 5Z" className="fill-flow-to" />
          </marker>
          {links.map(({ from, to }, index) => (
            <linearGradient key={index} id={`${id}${index}`} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
              <stop stopColor="var(--flow-from)" />
              <stop offset="1" stopColor="var(--flow-to)" />
            </linearGradient>
          ))}
        </defs>
        {links.map(({ paths }, index) => paths.map((path, line) => <Line key={`${index}-${line}`} path={path} flow={flows[index]} paint={`url(#${id}${index})`} tip={`url(#${id}tip)`} />))}
      </svg>
      {links.map(({ paths }, index) => flows[index] === "flowing" && paths.map((path, line) => <Particles key={`${index}-${line}`} path={path} />))}
    </div>
  );
}

type LineProps = { path: string; flow: Flow; paint: string; tip: string };

function Line({ path, flow, paint, tip }: LineProps) {
  const lit = flow !== "idle";
  // Drawn from one end to the other when it lights up.
  const drawn = { d: path, pathLength: 1, strokeDasharray: 1, strokeDashoffset: lit ? 0 : 1, className: "transition-[stroke-dashoffset] duration-1000 ease-out" };
  return (
    <>
      <path d={path} className="stroke-flow-from/20" strokeWidth={2} />
      <path {...drawn} stroke={paint} strokeWidth={12} opacity={flow === "complete" ? 0.4 : 0.25} style={{ filter: "blur(6px)" }} />
      <path {...drawn} stroke={paint} strokeWidth={2.5} markerEnd={lit ? tip : undefined} />
    </>
  );
}

function Particles({ path }: { path: string }) {
  return PARTICLES.map((particle) => (
    <span
      key={particle}
      style={{ offsetPath: `path("${path}")`, animationDelay: `${particle * PARTICLE_GAP_MS}ms` }}
      className={cn(
        "absolute top-0 left-0 size-1.5 animate-travel opacity-0 motion-reduce:hidden",
        particle % 2 ? "bg-flow-to shadow-[0_0_10px_2px_var(--flow-to)]" : "bg-flow-from shadow-[0_0_10px_2px_var(--flow-from)]",
      )}
    />
  ));
}

function flowBetween(from: Stage, to: Stage): Flow {
  if (from.state === "pending" || to.state === "failed") return "idle";
  if (to.state === "completed") return "complete";
  return from.state === "failed" && to.state === "pending" ? "idle" : "flowing";
}

/** Measures the panels, and again whenever they move or change size. */
function useLinks(board: RefObject<HTMLElement | null>, panels: RefObject<HTMLElement[]>): Link[] {
  const [links, setLinks] = useState<Link[]>([]);
  useEffect(() => {
    if (!board.current) return;
    const measure = () => setLinks(connect(panels.current.map(boxOf)));
    const observer = new ResizeObserver(measure);
    observer.observe(board.current);
    panels.current.forEach((panel) => observer.observe(panel));
    return () => observer.disconnect();
  }, [board, panels]);
  return links;
}

const boxOf = ({ offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height }: HTMLElement): Box => ({ left, top, width, height });
