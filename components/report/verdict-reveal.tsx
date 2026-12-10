import type { ComponentProps } from "react";
import { VerdictTicket } from "./verdict-ticket";

/** The verdict arriving at the top of a report. */
export function VerdictReveal(props: ComponentProps<typeof VerdictTicket>) {
  return (
    <div className="animate-reveal">
      <VerdictTicket {...props} scoreLabel="Opportunity score" />
    </div>
  );
}
