import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** True for addresses that only exist inside a network: loopback, private, link-local (cloud metadata), shared, documentation and reserved ranges. */
export function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isPrivateV4(address.split(".").map(Number));
  if (version === 6) return isPrivateV6(address.toLowerCase());
  return true;
}

function isPrivateV4([a, b, c]: number[]): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function isPrivateV6(address: string): boolean {
  const groups = expandV6(address);
  if (!groups) return true;
  const [first, second] = groups;
  const embedded = [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255];
  const isZeroPrefix = groups.slice(0, 5).every((group) => group === 0);
  // IPv4 inside IPv6 (::ffff:a.b.c.d, or the old ::a.b.c.d) takes its IPv4 meaning. That includes :: and ::1.
  if (isZeroPrefix && (groups[5] === 0xffff || groups[5] === 0)) return isPrivateV4(embedded);
  // 64:ff9b::/96 turns IPv4 into IPv6.
  if (first === 0x64 && second === 0xff9b) return isPrivateV4(embedded);
  return (
    (first & 0xfe00) === 0xfc00 || // unique local fc00::/7
    (first & 0xffc0) === 0xfe80 || // link-local fe80::/10
    (first & 0xff00) === 0xff00 || // multicast
    (first === 0x2001 && second === 0x0db8) // documentation
  );
}

/** Eight 16-bit groups, or null if the text isn't an IPv6 address. Handles "::" and a trailing dotted IPv4. */
function expandV6(address: string): number[] | null {
  let text = address.split("%")[0];
  const dotted = text.match(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (dotted) {
    const [, a, b, c, d] = dotted.map(Number);
    text = text.replace(/\d+\.\d+\.\d+\.\d+$/, `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`);
  }
  const [head, tail, ...rest] = text.split("::");
  if (rest.length > 0) return null;
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...Array<string>(tail === undefined ? 0 : missing).fill("0"), ...right].map((group) => Number.parseInt(group, 16));
  return groups.length === 8 && groups.every((group) => group >= 0 && group <= 0xffff) ? groups : null;
}

/** Throws unless every address this name points at is a public one. A name can point somewhere private even if it looks public. */
export async function assertPublicAddress(host: string): Promise<void> {
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map(({ address }) => address);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) throw new Error(`${host} does not point at a public address`);
}
