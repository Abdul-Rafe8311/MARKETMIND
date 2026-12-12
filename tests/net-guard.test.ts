import { beforeEach, describe, expect, it, vi } from "vitest";

const dns = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock("node:dns/promises", () => dns);

import { fetchJson } from "@/lib/http";
import { assertPublicAddress, isPrivateAddress } from "@/lib/net-guard";
import { assertPublicUrl } from "@/lib/shopify";
import { z } from "zod";

describe("private addresses", () => {
  it.each([
    "0.0.0.0", "10.1.2.3", "127.0.0.1", "127.255.255.254", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.168.1.1",
    "100.64.0.1", "198.18.0.1", "224.0.0.1", "255.255.255.255", "192.0.2.5",
    "::", "::1", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "2001:db8::1",
    "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:169.254.169.254", "::ffff:a9fe:a9fe", "64:ff9b::7f00:1", "not an address",
  ])("%s is private", (address) => expect(isPrivateAddress(address)).toBe(true));

  it.each(["8.8.8.8", "1.1.1.1", "172.15.0.1", "172.32.0.1", "100.63.0.1", "93.184.216.34", "2606:4700:4700::1111", "::ffff:8.8.8.8", "2a00:1450:4001::200e"])(
    "%s is public",
    (address) => expect(isPrivateAddress(address)).toBe(false),
  );
});

describe("a name that points somewhere private", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is refused even though it looks public", async () => {
    dns.lookup.mockResolvedValue([{ address: "127.0.0.1", family: 4 }]);
    await expect(assertPublicAddress("evil.example.com")).rejects.toThrow(/public/);
  });

  it("is refused when any one of its addresses is private", async () => {
    dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.5", family: 4 }]);
    await expect(assertPublicAddress("mixed.example.com")).rejects.toThrow(/public/);
  });

  it("is allowed when every address is public", async () => {
    dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    await expect(assertPublicAddress("shop.example.com")).resolves.toBeUndefined();
  });

  it("is refused when it can't be looked up", async () => {
    dns.lookup.mockRejectedValue(new Error("ENOTFOUND"));
    await expect(assertPublicAddress("nowhere.example.com")).rejects.toThrow();
  });

  it("refuses a literal private address without asking DNS", async () => {
    await expect(assertPublicAddress("169.254.169.254")).rejects.toThrow();
    expect(dns.lookup).not.toHaveBeenCalled();
  });
});

describe("the address check on a store link", () => {
  beforeEach(() => dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]));

  it.each(["http://shop.example.com/", "https://shop.example.com:8443/", "https://user:pass@shop.example.com/", "https://localhost/", "https://10.0.0.1/", "file:///etc/passwd", "https://intranet.internal/"])(
    "refuses %s",
    async (url) => {
      await expect(assertPublicUrl(new URL(url))).rejects.toThrow();
    },
  );

  it("allows a plain https store", async () => {
    await expect(assertPublicUrl(new URL("https://shop.example.com/products.json"))).resolves.toBeUndefined();
  });
});

describe("fetching with a guard", () => {
  const schema = z.object({ ok: z.boolean() });
  const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });
  const guard = (url: URL) => assertPublicUrl(url);

  beforeEach(() => {
    vi.clearAllMocks();
    dns.lookup.mockImplementation(async (host: string) => [{ address: host.startsWith("internal") ? "10.0.0.9" : "93.184.216.34", family: 4 }]);
  });

  it("fetches a public address as usual", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ ok: true })));
    expect(await fetchJson({ url: "https://shop.example.com/meta.json", schema, timeoutMs: 1000, guard })).toEqual({ ok: true });
  });

  it("follows a redirect to another public address, checking it first", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: URL) => {
      asked.push(url.href);
      return asked.length === 1 ? redirect("https://www.example.com/meta.json") : new Response(JSON.stringify({ ok: true }));
    });
    expect(await fetchJson({ url: "https://example.com/meta.json", schema, timeoutMs: 1000, guard })).toEqual({ ok: true });
    expect(asked).toEqual(["https://example.com/meta.json", "https://www.example.com/meta.json"]);
  });

  it.each(["http://169.254.169.254/latest/meta-data", "https://localhost/admin", "https://internal.example.com/x", "file:///etc/passwd"])(
    "never fetches a redirect to %s",
    async (target) => {
      const asked: string[] = [];
      vi.stubGlobal("fetch", async (url: URL) => {
        asked.push(url.href);
        return redirect(target);
      });
      await expect(fetchJson({ url: "https://example.com/meta.json", schema, timeoutMs: 1000, guard })).rejects.toThrow();
      expect(asked).toEqual(["https://example.com/meta.json"]);
    },
  );

  it("gives up on a loop of redirects", async () => {
    vi.stubGlobal("fetch", async () => redirect("https://example.com/again"));
    await expect(fetchJson({ url: "https://example.com/a", schema, timeoutMs: 1000, guard })).rejects.toThrow(/too many/);
  });

  it("leaves other fetches as they were, with the guard unused", async () => {
    const calls: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: URL, init: RequestInit) => (calls.push(init), new Response(JSON.stringify({ ok: true }))));
    await fetchJson({ url: "https://api.example.com/x", schema, timeoutMs: 1000 });
    expect(calls[0].redirect).toBe("follow");
  });
});
