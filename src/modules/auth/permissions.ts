import "server-only";

import { UserRole } from "@/generated/prisma/client";
import type { AuthenticatedUser } from "@/modules/auth/types";

export const Permission = {
  MANAGE_USERS: "manage_users",
  MANAGE_STUDENTS: "manage_students",
  MANAGE_QUESTIONS: "manage_questions",
  MANAGE_ROOMS: "manage_rooms",
  SCAN_CCCD: "scan_cccd",
  MONITOR_EXAMS: "monitor_exams",
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

const rolePermissions: Record<UserRole, readonly Permission[]> = {
  [UserRole.ADMIN]: Object.values(Permission),
  [UserRole.OFFICER]: [
    Permission.MANAGE_ROOMS,
    Permission.SCAN_CCCD,
    Permission.MONITOR_EXAMS,
  ],
};

export function hasPermission(
  user: Pick<AuthenticatedUser, "role">,
  permission: Permission,
): boolean {
  return rolePermissions[user.role].includes(permission);
}

export function canPerformOnRoom(
  user: Pick<AuthenticatedUser, "id" | "role">,
  roomCreatedBy: bigint,
  permission: Permission,
): boolean {
  if (!hasPermission(user, permission)) {
    return false;
  }

  return user.role === UserRole.ADMIN || roomCreatedBy.toString() === user.id;
}
