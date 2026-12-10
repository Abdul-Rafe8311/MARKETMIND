import type { ReactNode } from "react";
import { VerdictTag } from "@/components/report/verdict-badge";
import { SCANNED } from "@/lib/schemas/report";
import { CountUp } from "./count-up";
import { Reveal } from "./reveal";

const REPORT_SECONDS = 60;

export function StatsBar() {
  return (
    <dl className="mx-auto grid max-w-[1080px] gap-8 px-4 py-14 sm:grid-cols-3 sm:px-6">
      <Stat index={0} label="Checked for every product">
        <CountUp to={SCANNED.length} /> marketplaces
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

function Stat({ index, label, children }: { index: number; label: string; children: ReactNode }) {
  return (
    <Reveal index={index} className="flex flex-col-reverse justify-end gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="label-type flex h-9 items-center text-4xl whitespace-pre">{children}</dd>
    </Reveal>
  );
}
