import {
  LOGIN_BLOCK_DURATION_MS,
  LOGIN_FAILURE_WINDOW_MS,
  LOGIN_MAX_FAILURES,
} from "@/modules/auth/constants";

type LoginFailures = {
  count: number;
  windowStartedAt: number;
  blockedUntil: number;
};

const globalForLoginAttempts = globalThis as unknown as {
  loginAttempts?: Map<string, LoginFailures>;
};

const loginAttempts =
  globalForLoginAttempts.loginAttempts ?? new Map<string, LoginFailures>();

globalForLoginAttempts.loginAttempts = loginAttempts;

function removeExpiredEntries(now: number) {
  for (const [key, failures] of loginAttempts) {
    if (now >= failures.blockedUntil && now - failures.windowStartedAt >= LOGIN_FAILURE_WINDOW_MS) {
      loginAttempts.delete(key);
    }
  }
}

export function isLoginAllowed(key: string): boolean {
  const now = Date.now();
  const failures = loginAttempts.get(key);

  if (!failures) {
    return true;
  }

  if (now >= failures.blockedUntil && now - failures.windowStartedAt >= LOGIN_FAILURE_WINDOW_MS) {
    loginAttempts.delete(key);
    return true;
  }

  return now >= failures.blockedUntil && failures.count < LOGIN_MAX_FAILURES;
}

export function recordLoginFailure(key: string): void {
  const now = Date.now();
  const previous = loginAttempts.get(key);
  const isNewWindow =
    !previous || now - previous.windowStartedAt >= LOGIN_FAILURE_WINDOW_MS;

  if (loginAttempts.size >= 5000) {
    removeExpiredEntries(now);
  }

  if (isNewWindow) {
    loginAttempts.set(key, {
      count: 1,
      windowStartedAt: now,
      blockedUntil: 0,
    });
    return;
  }

  const count = previous.count + 1;

  loginAttempts.set(key, {
    count,
    windowStartedAt: previous.windowStartedAt,
    blockedUntil:
      count >= LOGIN_MAX_FAILURES ? now + LOGIN_BLOCK_DURATION_MS : 0,
  });
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}
