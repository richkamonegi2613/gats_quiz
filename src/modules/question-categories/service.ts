import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { parseId, requireManager } from "@/modules/questions/service";

export async function listQuestionCategories(
  requestedPage: number,
  pageSize: number,
) {
  await requireManager();
  return prisma.$transaction(
    async (tx) => {
      const total = await tx.questionCategory.count({
        where: { deletedAt: null },
      });
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.max(1, Math.min(pages, requestedPage));
      const categories = await tx.questionCategory.findMany({
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { questions: { where: { deletedAt: null } } } },
        },
      });
      return { categories, total, page, pages };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export async function getQuestionCategoryOptions(currentId?: bigint) {
  const rows = await prisma.questionCategory.findMany({
    where: {
      deletedAt: null,
      ...(currentId
        ? { OR: [{ isActive: true }, { id: currentId }] }
        : { isActive: true }),
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, isActive: true },
  });
  return rows.map((row) => ({ ...row, id: row.id.toString() }));
}

export async function readQuestionCategory(rawId: string) {
  const id = parseId(rawId);
  if (!id) notFound();
  const row = await prisma.questionCategory.findUnique({
    where: { id, deletedAt: null },
  });
  if (!row) notFound();
  return row;
}
