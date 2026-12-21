import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import "server-only";

import { authOptions } from "@/modules/auth/auth-options";
import { findActiveUserById } from "@/modules/auth/repository";
import type { AuthenticatedUser } from "@/modules/auth/types";

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  if (!userId || !/^[1-9]\d*$/.test(userId)) {
    return null;
  }

  const user = await findActiveUserById(BigInt(userId));

  if (!user?.isActive || user.deletedAt) {
    return null;
  }

  return {
    id: user.id.toString(),
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function requirePageUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}
