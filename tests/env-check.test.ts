import { describe, expect, it } from "vitest";
import { envWarnings, missingEnv, REQUIRED_ENV } from "@/lib/env-check";

const complete = Object.fromEntries(REQUIRED_ENV.map((key) => [key, "value"]));

describe("checking settings at start", () => {
  it("finds nothing wrong when every setting is there", () => {
    expect(envWarnings(complete)).toEqual([]);
  });

  it("names the settings that are missing or blank, and never their values", () => {
    const warnings = envWarnings({ ...complete, GROQ_API_KEY: undefined, CRON_SECRET: "  ", SERPER_API_KEY: "super-secret-value" });
    expect(missingEnv({ ...complete, GROQ_API_KEY: undefined, CRON_SECRET: "  " })).toEqual(["GROQ_API_KEY", "CRON_SECRET"]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("GROQ_API_KEY");
    expect(warnings[0]).toContain("CRON_SECRET");
    expect(warnings[0]).not.toContain("super-secret-value");
  });

  it("does not demand the settings that only switch a feature on", () => {
    expect(REQUIRED_ENV).not.toContain("RESEND_API_KEY");
    expect(REQUIRED_ENV).not.toContain("EMAIL_FROM");
    expect(REQUIRED_ENV).not.toContain("MOCK_MODE");
    expect(missingEnv(complete)).toEqual([]);
  });

  it("warns when mock mode is set on the live site, where it is ignored", () => {
    expect(envWarnings({ ...complete, MOCK_MODE: "true", VERCEL_ENV: "production" })).toEqual(["MOCK_MODE is on, but it is ignored in production."]);
    expect(envWarnings({ ...complete, MOCK_MODE: "true", VERCEL_ENV: "preview" })).toEqual([]);
  });
});
