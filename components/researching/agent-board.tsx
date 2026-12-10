"use client";

import { useRef, type ReactNode } from "react";
import { STAGE_IDS, type StageId, type Workflow } from "@/lib/workflow";
import { AgentPanel } from "./agent-panel";
import { AnalysisVisual } from "./analysis-visual";
import { Connectors } from "./connectors";
import { DecisionVisual } from "./decision-visual";
import { ResearchVisual } from "./research-visual";
import type { Outcome } from "./use-live-task";
import { WritingVisual } from "./writing-visual";

/** The four agents, side by side on a computer, two by two on a tablet and stacked on a phone. */
export function AgentBoard({ workflow, outcome }: { workflow: Workflow; outcome: Outcome }) {
  const board = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLElement[]>([]);
  const { stages, search, market } = workflow;
  const visuals: Record<StageId, ReactNode> = {
    research: <ResearchVisual search={search} state={stages.research.state} />,
    analysis: <AnalysisVisual findings={market} state={stages.analysis.state} />,
    writing: <WritingVisual workflow={workflow} />,
    decision: <DecisionVisual workflow={workflow} outcome={outcome} />,
  };
  return (
    <div ref={board} className="relative grid grid-cols-1 gap-x-12 gap-y-16 py-4 sm:grid-cols-2 sm:py-12 xl:grid-cols-4 2xl:gap-x-16">
      <Connectors board={board} panels={panels} stages={stages} />
      {STAGE_IDS.map((id, index) => (
        <AgentPanel
          key={id}
          stage={stages[id]}
          ref={(element) => {
            if (element) panels.current[index] = element;
          }}
        >
          {visuals[id]}
        </AgentPanel>
      ))}
    </div>
  );
}
