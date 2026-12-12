import "server-only";
import { NextResponse } from "next/server";
import { includesPlan } from "./plans";
import { requireProfile } from "./profile";
import { getUser } from "./supabase/server";
import type { Plan, ProfileRow } from "./supabase/types";

/** The one shape every route answers an error with: `{ error }`, in words the person can read. */
export function refuse(error: string, status: number): NextResponse {
  return NextResponse.json({ error }, { status });
}

type PlanMessages = { signedOut: string; upgrade: string };

/** The signed-in person's profile if their plan includes `needed`. Otherwise the answer to send back: 401 signed out, 403 on a lower plan. */
export async function requirePlan(needed: Plan, { signedOut, upgrade }: PlanMessages): Promise<{ profile: ProfileRow } | { refusal: NextResponse }> {
  if (!(await getUser())) return { refusal: refuse(signedOut, 401) };
  const profile = await requireProfile();
  return includesPlan(profile.plan, needed) ? { profile } : { refusal: refuse(upgrade, 403) };
}
