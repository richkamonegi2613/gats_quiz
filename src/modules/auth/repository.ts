import "server-only";

import { prisma } from "@/lib/prisma";

export function findUserForAuthentication(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      passwordHash: true,
      fullName: true,
      role: true,
      isActive: true,
      deletedAt: true,
    },
  });
}

export async function findPasswordHashById(id: bigint) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { passwordHash: true, deletedAt: true, isActive: true },
  });
  return user && !user.deletedAt && user.isActive ? user.passwordHash : null;
}

export function findActiveUserById(id: bigint) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      fullName: true,
      role: true,
      isActive: true,
      deletedAt: true,
    },
  });
}
