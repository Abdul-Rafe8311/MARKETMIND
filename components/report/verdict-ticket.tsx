import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const FILL: Record<Verdict, string> = { GO: "bg-go", RISKY: "bg-risky", "NO-GO": "bg-nogo" };

type VerdictTicketProps = { verdict: Verdict; score: number; reason: string };

export function VerdictTicket({ verdict, score, reason }: VerdictTicketProps) {
  return (
    <div className={cn("ticket-shape flex flex-col gap-4 p-5 text-paper sm:flex-row sm:items-end sm:gap-8 sm:p-8", FILL[verdict])}>
      <p className="label-type text-7xl whitespace-nowrap sm:text-9xl">{verdict}</p>
      <div className="max-w-[46ch]">
        <p className="label-type text-3xl">{score} out of 100</p>
        <p className="mt-2 text-lg leading-snug">{reason}</p>
      </div>
    </div>
  );
}
