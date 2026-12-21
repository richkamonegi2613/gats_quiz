import type { DefaultSession } from "next-auth";

import type { UserRole } from "@/generated/prisma/client";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user?: DefaultSession["user"] & {
      id?: string;
      role?: UserRole;
      username?: string;
      fullName?: string;
    };
  }

  interface User {
    id: string;
    role: UserRole;
    username: string;
    fullName: string;
    isActive: boolean;
    passwordFingerprint: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    username?: string;
    fullName?: string;
    passwordFingerprint?: string;
  }
}
