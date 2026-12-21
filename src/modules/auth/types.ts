import type { UserRole } from "@/generated/prisma/client";

export type AuthenticatedUser = {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
};

export type AuthenticatedCredentialsUser = AuthenticatedUser & {
  passwordFingerprint: string;
};

export type LoginCredentials = {
  username: string;
  password: string;
};
