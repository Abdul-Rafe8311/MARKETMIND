import { afterEach, describe, expect, it, vi } from "vitest";
import { requestOrigin } from "@/lib/request-origin";

const request = (headers: Record<string, string> = {}) => new Request("https://internal.vercel.app/api/stripe/checkout", { headers });
const hostile = { "x-forwarded-host": "evil.example", "x-forwarded-proto": "https", origin: "https://evil.example" };

afterEach(() => vi.unstubAllEnvs());

describe("the address links point at", () => {
  it("is the configured site address, whatever the request claims", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://marketmind.abdulrafe.tech");
    expect(requestOrigin(request(hostile))).toBe("https://marketmind.abdulrafe.tech");
  });

  it("drops a trailing slash or path from the configured address", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://marketmind.abdulrafe.tech/");
    expect(requestOrigin(request())).toBe("https://marketmind.abdulrafe.tech");
  });

  it.each(["", "   ", "not a url"])("falls back to the request when it is %j, so nothing breaks", (value) => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", value);
    expect(requestOrigin(request({ "x-forwarded-host": "marketmind.test" }))).toBe("https://marketmind.test");
  });

  it("falls back to the request's own address when nothing else is known", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(requestOrigin(request())).toBe("https://internal.vercel.app");
  });
});
