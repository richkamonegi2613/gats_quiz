import "server-only";
import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePageUser } from "@/modules/auth/session";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { historyNotice, type QuestionInput } from "./schema";

export async function requireManager() {
  const user = await requirePageUser();
  if (!hasPermission(user, Permission.MANAGE_QUESTIONS)) redirect("/admin");
}
export function parseId(value: unknown) {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value)) return null;
  const id = BigInt(value);
  return id <= BigInt("9223372036854775807") ? id : null;
}
export async function readQuestion(rawId: string) {
  const id = parseId(rawId);
  if (!id) notFound();
  const row = await prisma.question.findUnique({
    where: { id, deletedAt: null },
    include: {
      category: { select: { name: true } },
      options: { orderBy: { sortOrder: "asc" } },
      _count: { select: { examQuestions: true } },
    },
  });
  if (!row) notFound();
  return row;
}
export async function listQuestions(
  q: string,
  status: string,
  requestedPage: number,
  pageSize: number,
) {
  const where: Prisma.QuestionWhereInput = { deletedAt: null };
  if (q)
    where.content = {
      contains: q.replace(/[\\%_]/g, "\\$&"),
      mode: "insensitive",
    };
  if (status === "active" || status === "inactive")
    where.isActive = status === "active";
  return prisma.$transaction(
    async (tx) => {
      const total = await tx.question.count({ where });
      const pages = Math.max(1, Math.ceil(total / pageSize)),
        page = Math.max(1, Math.min(pages, requestedPage));
      const rows = await tx.question.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          code: true,
          content: true,
          imageUrl: true,
          isActive: true,
          updatedAt: true,
          category: { select: { name: true } },
        },
      });
      return { total, page, rows };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
export class QuestionError extends Error {}
export async function persistQuestion(id: bigint | null, input: QuestionInput) {
  const categoryId = parseId(input.categoryId);
  if (!categoryId) throw new QuestionError("Chọn danh mục câu hỏi hợp lệ.");
  const data = {
    content: input.content,
    imageUrl: input.imageUrl || null,
    isActive: input.isActive,
    categoryId,
  };
  const options = input.options.map((o) => ({
    ...o,
    imageUrl: o.imageUrl || null,
    explanation: o.isCorrect ? o.explanation || null : null,
  }));
  await prisma.$transaction(
    async (tx) => {
      const categories = await tx.$queryRaw<
        { id: bigint; is_active: boolean }[]
      >`SELECT id, is_active FROM question_categories WHERE id = ${categoryId} AND deleted_at IS NULL FOR SHARE`;
      if (!categories.length)
        throw new QuestionError("Danh mục câu hỏi không tồn tại.");
      let existingCategoryId: bigint | null = null;
      if (id !== null) {
        // The foreign key on exam_questions takes a conflicting key-share lock on insert.
        const locked = await tx.$queryRaw<
          { id: bigint; category_id: bigint }[]
        >`SELECT id, category_id FROM questions WHERE id = ${id} AND deleted_at IS NULL FOR UPDATE`;
        if (!locked.length) throw new QuestionError("Không tìm thấy câu hỏi.");
        existingCategoryId = locked[0].category_id;
      }
      if (!categories[0].is_active && existingCategoryId !== categoryId)
        throw new QuestionError(
          "Chỉ có thể gán câu hỏi vào danh mục đang hoạt động.",
        );
      if (id === null) {
        const code = `CH-${randomUUID().toUpperCase()}`;
        await tx.question.create({
          data: { ...data, code, options: { create: options } },
        });
        return;
      }
      if (
        await tx.examQuestion.findFirst({
          where: { questionId: id },
          select: { id: true },
        })
      )
        throw new QuestionError(historyNotice);
      await tx.question.update({ where: { id }, data });
      await tx.questionOption.updateMany({
        where: { questionId: id, isCorrect: true },
        data: { isCorrect: false, explanation: null },
      });
      await tx.questionOption.deleteMany({
        where: { questionId: id, sortOrder: { gt: options.length } },
      });
      for (const o of options)
        await tx.questionOption.upsert({
          where: {
            questionId_sortOrder: { questionId: id, sortOrder: o.sortOrder },
          },
          create: { questionId: id, ...o },
          update: {
            content: o.content,
            imageUrl: o.imageUrl,
            isCorrect: o.isCorrect,
            explanation: o.explanation,
          },
        });
    },
    { isolationLevel: "ReadCommitted" },
  );
}

export function formValue(
  row: Awaited<ReturnType<typeof readQuestion>>,
): QuestionInput {
  return {
    categoryId: row.categoryId.toString(),
    content: row.content,
    imageUrl: row.imageUrl ?? "",
    isActive: row.isActive,
    options: row.options.map((o) => ({
      content: o.content,
      imageUrl: o.imageUrl ?? "",
      explanation: o.explanation ?? "",
      sortOrder: o.sortOrder,
      isCorrect: o.isCorrect,
    })),
  };
}
