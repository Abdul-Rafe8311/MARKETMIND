import type { ReactNode } from "react";
import { VerdictTag } from "@/components/report/verdict-badge";
import { CountUp } from "./count-up";
import { Reveal } from "./reveal";

const SOURCES = ["Amazon", "Google Shopping", "TikTok"];
const REPORT_SECONDS = 60;

export function StatsBar() {
  return (
    <dl className="mx-auto grid max-w-[1080px] gap-x-10 gap-y-8 px-4 py-14 sm:px-6 lg:grid-cols-[auto_auto_auto] lg:justify-between">
      <Stat index={0} label={<><CountUp to={SOURCES.length} /> places checked, plus real reviews</>}>
        {SOURCES.join(" + ")}
      </Stat>
      <Stat index={1} label="About a minute, start to finish">
        ~<CountUp to={REPORT_SECONDS} />s per report
      </Stat>
      <Stat index={2} label="One clear answer">
        <span className="flex gap-1.5">
          <VerdictTag verdict="GO" />
          <VerdictTag verdict="RISKY" />
          <VerdictTag verdict="NO-GO" />
        </span>
      </Stat>
    </dl>
  );
}

function Stat({ index, label, children }: { index: number; label: ReactNode; children: ReactNode }) {
  return (
    <Reveal index={index} className="flex flex-col-reverse justify-end gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="label-type flex min-h-9 items-center text-3xl sm:text-4xl">
        <span>{children}</span>
      </dd>
    </Reveal>
  );
}
