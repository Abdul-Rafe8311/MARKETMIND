import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { createNonce } from "@/lib/nonce";

it("gives Google the SHA-256 of what Supabase gets", async () => {
  const { nonce, hashed } = await createNonce();
  expect(hashed).toBe(createHash("sha256").update(nonce).digest("hex"));
});

it("is never the same twice", async () => {
  expect((await createNonce()).nonce).not.toBe((await createNonce()).nonce);
});
