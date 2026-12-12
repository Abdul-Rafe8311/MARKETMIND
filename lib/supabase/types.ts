export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Plan = "free" | "pro" | "max";
export type Verdict = "GO" | "RISKY" | "NO-GO";
export type ReportStatus = "running" | "done" | "failed";
export type StepStatus = "pending" | "running" | "done" | "failed";
export type AgentName = "search" | "competitors" | "reviews" | "strategist";

export type ProfileRow = {
  id: string;
  email: string | null;
  plan: Plan;
  reports_used: number;
  quota_resets_at: string;
  stripe_customer_id: string | null;
  created_at: string;
  is_admin: boolean;
  plan_override: Plan | null;
  plan_override_until: string | null;
  plan_override_note: string | null;
  bonus_reports: number;
  full_name: string | null;
  phone: string | null;
  phone_prompt_skipped: boolean;
  email_reports: boolean;
};

export type EmailLogRow = {
  id: string;
  user_id: string;
  type: "manual" | "auto" | "price_alert";
  report_id: string | null;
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
  /** Missing until migration 0014 is run, which means worldwide. */
  country?: string | null;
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
type MarginRow = { report_id: string; content: Json };

export type PriceWatchRow = {
  report_id: string;
  product: string;
  last_checked_at: string | null;
  created_at: string;
};

export type PriceSnapshotRow = {
  id: string;
  report_id: string;
  min_price: number;
  median_price: number;
  max_price: number;
  listing_count: number;
  checked_at: string;
};

export type SavedCompetitorRow = {
  id: string;
  user_id: string;
  report_id: string | null;
  link: string;
  competitor: Json;
  created_at: string;
};

type ReportCostRow = { report_id: string; apify_usd: number; runs: Json; created_at: string };
type CacheRow = { key: string; source: string; data: Json; expires_at: string };
type AuditRow = {
  id: string;
  admin_id: string | null;
  target_user_id: string | null;
  action: "plan_override_set" | "plan_override_cleared" | "usage_reset" | "reports_added";
  before: Json;
  after: Json;
  note: string | null;
  created_at: string;
};
type StripeEventRow = { id: string; created_at: string };

type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      reports: Table<ReportRow>;
      report_steps: Table<StepRow>;
      report_insights: Table<InsightsRow>;
      report_margins: Table<MarginRow>;
      price_watches: Table<PriceWatchRow>;
      price_snapshots: Table<PriceSnapshotRow>;
      saved_competitors: Table<SavedCompetitorRow>;
      report_costs: Table<ReportCostRow>;
      cache: Table<CacheRow>;
      stripe_events: Table<StripeEventRow>;
      admin_audit_log: Table<AuditRow>;
      email_log: Table<EmailLogRow>;
    };
    Views: Record<string, never>;
    Functions: {
      start_report: { Args: { p_user_id: string; p_query: string }; Returns: string | null };
      begin_report: { Args: { p_user_id: string; p_query: string }; Returns: Json };
      complete_report: {
        Args: { p_report_id: string; p_verdict: Verdict; p_score: number; p_result: Json; p_insights: Json; p_margin: Json };
        Returns: undefined;
      };
      fail_stale_reports: { Args: { p_minutes?: number }; Returns: number };
      due_price_watches: { Args: { p_limit: number }; Returns: PriceWatchRow[] };
      fail_report: { Args: { p_report_id: string; p_capped?: boolean }; Returns: undefined };
      admin_set_plan: {
        Args: { p_admin: string; p_user: string; p_plan: Plan | null; p_until: string | null; p_note: string | null };
        Returns: Json;
      };
      admin_reset_usage: { Args: { p_admin: string; p_user: string; p_note: string | null }; Returns: Json };
      admin_add_reports: { Args: { p_admin: string; p_user: string; p_count: number; p_note: string | null }; Returns: Json };
      admin_audit: { Args: { p_limit: number }; Returns: Json };
      claim_email_slot: { Args: { p_user: string; p_type: string; p_report: string; p_limit: number }; Returns: string | null };
      admin_overview: { Args: Record<string, never>; Returns: Json };
      admin_list_users: {
        Args: { p_search: string; p_sort: string; p_desc: boolean; p_limit: number; p_offset: number; p_user_id?: string };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
