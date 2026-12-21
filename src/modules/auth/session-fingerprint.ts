import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { getAuthSecret } from "./constants";

export function createPasswordFingerprint(passwordHash: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(passwordHash)
    .digest("base64url");
}

export function matchesPasswordFingerprint(
  passwordHash: string,
  fingerprint: string,
): boolean {
  const expected = Buffer.from(createPasswordFingerprint(passwordHash));
  const actual = Buffer.from(fingerprint);

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
