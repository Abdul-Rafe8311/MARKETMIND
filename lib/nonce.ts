/**
 * A one-time value that ties a Google token to this sign-in, so a stolen token can't be replayed.
 * Google gets the hash and puts it in the token. Supabase gets the original and checks they match.
 */
export async function createNonce(): Promise<{ nonce: string; hashed: string }> {
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  return { nonce, hashed: toHex(new Uint8Array(digest)) };
}

const toHex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
