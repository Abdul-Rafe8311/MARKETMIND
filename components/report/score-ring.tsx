import { cn } from "@/lib/utils";

const RADIUS = 50;

/** A score out of 100 as a ring, in the current text colour. */
export function ScoreRing({ score, className }: { score: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Score: ${score} out of 100`} className={cn("shrink-0", className)}>
      <g transform="rotate(-90 60 60)" fill="none" stroke="currentColor" strokeWidth={14}>
        <circle cx={60} cy={60} r={RADIUS} opacity={0.22} />
        <circle
          cx={60}
          cy={60}
          r={RADIUS}
          pathLength={100}
          strokeDasharray={`${score} 100`}
          className="animate-fill-ring"
        />
      </g>
      <text x={60} y={74} textAnchor="middle" fill="currentColor" fontSize={44} className="type-display">
        {score}
      </text>
    </svg>
  );
}
