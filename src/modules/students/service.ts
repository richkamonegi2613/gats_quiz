import "server-only";
import { notFound, redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePageUser } from "@/modules/auth/session";
import { hasPermission, Permission } from "@/modules/auth/permissions";

export async function requireStaff() {
  const user = await requirePageUser();
  if (!hasPermission(user, Permission.SCAN_CCCD)) redirect("/admin");
  return user;
}

export async function requireStudentManager() {
  const user = await requirePageUser();
  if (!hasPermission(user, Permission.MANAGE_STUDENTS)) redirect("/admin");
  return user;
}

export function parseStudentId(value: string) {
  if (!/^[1-9]\d{0,18}$/.test(value)) return null;
  const id = BigInt(value);
  return id <= BigInt("9223372036854775807") ? id : null;
}

export async function listAllStudents(
  query: string,
  requestedPage: number,
  pageSize: number,
) {
  await requireStudentManager();
  const q = query.trim();
  const search = {
    contains: q.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  const where: Prisma.StudentWhereInput = q
    ? {
        OR: [
          { citizenId: search },
          { fullName: search },
          { phoneNumber: search },
          { gender: search },
          { address: search },
        ],
      }
    : {};

  return prisma.$transaction(
    async (tx) => {
      const total = await tx.student.count({ where });
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.max(1, Math.min(pages, requestedPage));
      const rows = await tx.student.findMany({
        where,
        orderBy: [{ fullName: "asc" }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          citizenId: true,
          fullName: true,
          phoneNumber: true,
          dateOfBirth: true,
          gender: true,
          address: true,
          updatedAt: true,
        },
      });
      return {
        total,
        page,
        students: rows.map((row) => ({
          ...row,
          id: row.id.toString(),
          dateOfBirth: row.dateOfBirth.toISOString().slice(0, 10),
          updatedAt: row.updatedAt.toISOString(),
        })),
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export async function studentForEdit(rawId: string) {
  await requireStudentManager();
  const id = parseStudentId(rawId);
  if (!id) notFound();

  const student = await prisma.student.findUnique({
    where: { id },
    select: {
      id: true,
      citizenId: true,
      fullName: true,
      phoneNumber: true,
      dateOfBirth: true,
      gender: true,
      address: true,
    },
  });
  if (!student) notFound();
  return {
    ...student,
    id: student.id.toString(),
    dateOfBirth: student.dateOfBirth.toISOString().slice(0, 10),
  };
}
