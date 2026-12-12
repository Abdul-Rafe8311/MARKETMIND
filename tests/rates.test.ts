import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CURRENCIES } from "@/lib/countries";

const ok = (rates: Record<string, number>) => new Response(JSON.stringify({ result: "success", rates }), { status: 200 });
const allRates = Object.fromEntries(CURRENCIES.map((code, index) => [code, index + 1]));

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("MOCK_MODE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("exchange rates", () => {
  it("loads once and keeps them for a day", async () => {
    fetchMock.mockResolvedValue(ok(allRates));
    const { getRates } = await import("@/lib/rates");
    expect(await getRates()).toMatchObject({ USD: 1, EUR: 5 });
    await getRates();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 25 * 60 * 60 * 1000 });
    await getRates();
    vi.useRealTimers();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks the keyless service, with no credentials", async () => {
    fetchMock.mockResolvedValue(ok(allRates));
    const { getRates } = await import("@/lib/rates");
    await getRates();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://open.er-api.com/v6/latest/USD");
    expect(JSON.stringify(init.headers)).not.toMatch(/authorization|key/i);
  });

  it.each([
    ["the service is down", () => fetchMock.mockResolvedValue(new Response("no", { status: 503 }))],
    ["the network fails", () => fetchMock.mockRejectedValue(new Error("offline"))],
    ["a currency is missing", () => fetchMock.mockResolvedValue(ok({ USD: 1, EUR: 0.9 }))],
    ["the answer is not JSON", () => fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }))],
  ])("gives null instead of crashing when %s, and doesn't ask again at once", async (_name, fail) => {
    fail();
    const { getRates } = await import("@/lib/rates");
    expect(await getRates()).toBeNull();
    expect(await getRates()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses fixed rates in mock mode and never touches the network", async () => {
    vi.stubEnv("MOCK_MODE", "true");
    const { getRates } = await import("@/lib/rates");
    const { MOCK_RATES } = await import("@/lib/currency");
    expect(await getRates()).toBe(MOCK_RATES);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
