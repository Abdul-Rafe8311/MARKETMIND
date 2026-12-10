export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Plan = "free" | "pro";
export type Verdict = "GO" | "RISKY" | "NO-GO";
export type ReportStatus = "running" | "done" | "failed";
export type StepStatus = "pending" | "running" | "done" | "failed";
export type AgentName = "search" | "competitors" | "reviews" | "strategist";

export type ProfileRow = {
  id: string;
  email: string | null;
  plan: Plan;
  reports_used: number;
  stripe_customer_id: string | null;
  created_at: string;
};

export type ReportRow = {
  id: string;
  user_id: string;
  query: string;
  status: ReportStatus;
  verdict: Verdict | null;
  score: number | null;
  result: Json | null;
  created_at: string;
};

export type StepRow = {
  id: string;
  report_id: string;
  agent: AgentName;
  status: StepStatus;
  summary: string | null;
  output: Json | null;
  updated_at: string;
};

type InsightsRow = { report_id: string; content: Json };
type CacheRow = { key: string; source: string; data: Json; expires_at: string };
type StripeEventRow = { id: string; created_at: string };

type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      reports: Table<ReportRow>;
      report_steps: Table<StepRow>;
      report_insights: Table<InsightsRow>;
      cache: Table<CacheRow>;
      stripe_events: Table<StripeEventRow>;
    };
    Views: Record<string, never>;
    Functions: {
      start_report: { Args: { p_user_id: string; p_query: string }; Returns: string | null };
      complete_report: {
        Args: { p_report_id: string; p_verdict: Verdict; p_score: number; p_result: Json; p_insights: Json };
        Returns: undefined;
      };
      fail_report: { Args: { p_report_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
