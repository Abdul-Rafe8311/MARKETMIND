import dogCarSeat from "@/samples/dog-car-seat.json";
import iceRoller from "@/samples/ice-roller.json";
import postureCorrector from "@/samples/posture-corrector.json";
import { fullReportSchema, type FullReport } from "./schemas/report";

export type Sample = { slug: string; name: string; report: FullReport };

/** Real reports, run on 10 December 2026, that anyone can open without signing in. */
export const SAMPLES: Sample[] = [
  { slug: "ice-roller", name: "Ice roller", report: fullReportSchema.parse(iceRoller) },
  { slug: "posture-corrector", name: "Posture corrector", report: fullReportSchema.parse(postureCorrector) },
  { slug: "dog-car-seat", name: "Dog car seat", report: fullReportSchema.parse(dogCarSeat) },
];

export const SAMPLES_DATE = "10 December 2026";

export function findSample(slug: string): Sample | undefined {
  return SAMPLES.find((sample) => sample.slug === slug);
}
