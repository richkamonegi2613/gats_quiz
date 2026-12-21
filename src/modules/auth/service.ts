import "server-only";

import { compare } from "bcryptjs";

import { UserRole } from "@/generated/prisma/client";
import {
  clearLoginFailures,
  isLoginAllowed,
  recordLoginFailure,
} from "@/modules/auth/login-attempts";
import { findUserForAuthentication } from "@/modules/auth/repository";
import { loginSchema } from "@/modules/auth/schemas";
import { createPasswordFingerprint } from "@/modules/auth/session-fingerprint";
import type { AuthenticatedCredentialsUser } from "@/modules/auth/types";

// Timing-safe comparison for unknown accounts; this is not an account credential.
const DUMMY_PASSWORD_HASH =
  "$2b$12$Oj7LaBIVGVwGiHuFq6rvkO5KcqobpvdRsE1DgAAXe9GjPbwnTx3SS";

type AuthenticationRequest = {
  headers?: {
    "x-forwarded-for"?: string | string[] | undefined;
    "x-real-ip"?: string | string[] | undefined;
  };
};

function getHeaderValue(value: string | string[] | undefined): string | null {
  const header = Array.isArray(value) ? value[0] : value;
  return header?.split(",")[0]?.trim() || null;
}

export function getLoginRateLimitKey(
  request: AuthenticationRequest,
  username: string,
): string {
  const clientAddress =
    getHeaderValue(request.headers?.["x-forwarded-for"]) ??
    getHeaderValue(request.headers?.["x-real-ip"]) ??
    "unknown";

  return `${clientAddress}:${username.trim().toLowerCase()}`;
}

export async function authenticateCredentials(
  credentials: unknown,
  rateLimitKey: string,
): Promise<AuthenticatedCredentialsUser | null> {
  if (!isLoginAllowed(rateLimitKey)) {
    return null;
  }

  const parsed = loginSchema.safeParse(credentials);

  if (!parsed.success) {
    recordLoginFailure(rateLimitKey);
    return null;
  }

  const { username, password } = parsed.data;
  const user = await findUserForAuthentication(username);
  const passwordMatches = await compare(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !user.isActive || user.deletedAt || !passwordMatches) {
    recordLoginFailure(rateLimitKey);
    return null;
  }

  clearLoginFailures(rateLimitKey);

  return {
    id: user.id.toString(),
    username: user.username,
    fullName: user.fullName,
    role: user.role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.OFFICER,
    isActive: user.isActive,
    passwordFingerprint: createPasswordFingerprint(user.passwordHash),
  };
}
