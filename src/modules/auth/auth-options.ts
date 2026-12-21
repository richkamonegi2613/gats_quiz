import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import "server-only";

import {
  SESSION_MAX_AGE_SECONDS,
  getAuthSecret,
  sessionCookieName,
  useSecureCookies,
} from "@/modules/auth/constants";
import {
  authenticateCredentials,
  getLoginRateLimitKey,
} from "@/modules/auth/service";
import { findPasswordHashById } from "@/modules/auth/repository";
import { matchesPasswordFingerprint } from "@/modules/auth/session-fingerprint";

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Username and Password",
      credentials: {
        username: { label: "Tên đăng nhập", type: "text" },
        password: { label: "Mật khẩu", type: "password" },
      },
      async authorize(credentials, request) {
        const rateLimitKey = getLoginRateLimitKey(
          request,
          credentials?.username ?? "",
        );

        return authenticateCredentials(credentials, rateLimitKey);
      },
    }),
  ],
  secret: getAuthSecret(),
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: 0,
  },
  jwt: {
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: "/login",
  },
  useSecureCookies,
  cookies: {
    sessionToken: {
      name: sessionCookieName,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
        maxAge: SESSION_MAX_AGE_SECONDS,
      },
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.username = user.username;
        token.fullName = user.fullName;
        token.name = user.fullName;
        token.passwordFingerprint = user.passwordFingerprint;
        return token;
      }

      if (
        !token.sub ||
        !/^[1-9]\d{0,18}$/.test(token.sub) ||
        BigInt(token.sub) > BigInt("9223372036854775807") ||
        typeof token.passwordFingerprint !== "string"
      ) {
        return {};
      }

      const passwordHash = await findPasswordHashById(BigInt(token.sub));
      if (
        !passwordHash ||
        !matchesPasswordFingerprint(passwordHash, token.passwordFingerprint)
      )
        return {};

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
        session.user.role = token.role;
        session.user.username = token.username;
        session.user.fullName = token.fullName;
      }

      return session;
    },
  },
};
