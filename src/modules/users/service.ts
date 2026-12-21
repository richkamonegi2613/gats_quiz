import "server-only";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { requirePageUser } from "@/modules/auth/session";

export async function requireAccountManager() {
  const user = await requirePageUser();
  if (!hasPermission(user, Permission.MANAGE_USERS)) redirect("/admin");
  return user;
}

export async function listAccounts(requestedPage: number, pageSize: number) {
  const currentUser = await requireAccountManager();
  const result = await prisma.$transaction(
    async (tx) => {
      const total = await tx.user.count({ where: { deletedAt: null } });
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.max(1, Math.min(pages, requestedPage));
      const rows = await tx.user.findMany({
        where: { deletedAt: null },
        orderBy: [{ role: "asc" }, { username: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          username: true,
          fullName: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      return { rows, total, page, pages };
    },
    { isolationLevel: "RepeatableRead" },
  );
  return {
    currentUserId: currentUser.id,
    total: result.total,
    page: result.page,
    pages: result.pages,
    accounts: result.rows.map((row) => ({
      ...row,
      id: row.id.toString(),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
  };
}

export function parseAccountId(value: string) {
  if (!/^[1-9]\d{0,18}$/.test(value)) return null;
  const id = BigInt(value);
  return id <= BigInt("9223372036854775807") ? id : null;
}

export async function accountForEdit(rawId: string) {
  const actor = await requireAccountManager();
  const id = parseAccountId(rawId);
  if (!id) notFound();
  if (id.toString() === actor.id) redirect("/admin/account");

  const account = await prisma.user.findUnique({
    where: { id, deletedAt: null },
    select: {
      id: true,
      username: true,
      fullName: true,
      phoneNumber: true,
      role: true,
      isActive: true,
    },
  });
  if (!account) notFound();

  return { ...account, id: account.id.toString() };
}

export async function accountForPasswordReset(rawId: string) {
  const actor = await requireAccountManager();
  const id = parseAccountId(rawId);
  if (!id) notFound();
  if (id.toString() === actor.id) redirect("/admin/account/password");

  const account = await prisma.user.findUnique({
    where: { id, deletedAt: null },
    select: {
      id: true,
      username: true,
      fullName: true,
    },
  });
  if (!account) notFound();

  return { ...account, id: account.id.toString() };
}

export async function ownAccount() {
  const user = await requirePageUser();
  const account = await prisma.user.findUnique({
    where: { id: BigInt(user.id), deletedAt: null },
    select: {
      username: true,
      fullName: true,
      phoneNumber: true,
      role: true,
      isActive: true,
    },
  });
  if (!account || !account.isActive) redirect("/login");
  return account;
}
