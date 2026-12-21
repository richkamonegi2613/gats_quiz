"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parseId, requireManager } from "@/modules/questions/service";
import {
  questionCategorySchema,
  type QuestionCategoryFeedback,
} from "./schema";

export async function saveQuestionCategory(
  rawId: string | null,
  input: unknown,
): Promise<QuestionCategoryFeedback> {
  await requireManager();
  const id = parseId(rawId);
  if (rawId !== null && !id) return { message: "Mã danh mục không hợp lệ." };
  const parsed = questionCategorySchema.safeParse(input);
  if (!parsed.success)
    return {
      message: "Vui lòng kiểm tra các trường bên dưới.",
      fields: Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join("."),
          issue.message,
        ]),
      ),
    };

  try {
    if (id === null)
      await prisma.questionCategory.create({ data: parsed.data });
    else
      await prisma.questionCategory.update({
        where: { id, deletedAt: null },
        data: parsed.data,
      });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002")
        return { message: "Tên danh mục đã tồn tại." };
      if (error.code === "P2025")
        return { message: "Không tìm thấy danh mục." };
    }
    throw error;
  }

  revalidatePath("/admin/question-categories", "layout");
  revalidatePath("/admin/questions", "layout");
  redirect(
    `/admin/question-categories?notice=${id === null ? "created" : "updated"}`,
  );
}

export async function deleteQuestionCategory(rawId: string) {
  await requireManager();
  const id = parseId(rawId);
  if (!id) return "Mã danh mục không hợp lệ.";
  try {
    const message = await prisma.$transaction(
      async (tx) => {
        // Question creation and reassignment take a shared lock on the destination category.
        const rows = await tx.$queryRaw<
          { id: bigint }[]
        >`SELECT id FROM question_categories WHERE id = ${id} AND deleted_at IS NULL FOR UPDATE`;
        if (!rows.length) return "Danh mục đã xóa hoặc không tồn tại.";
        if (
          await tx.question.findFirst({
            where: { categoryId: id, deletedAt: null },
            select: { id: true },
          })
        )
          return "Danh mục còn câu hỏi. Hãy chuyển hoặc xóa các câu hỏi trước.";
        await tx.questionCategory.update({
          where: { id },
          data: { deletedAt: new Date(), isActive: false },
        });
        return null;
      },
      { isolationLevel: "ReadCommitted" },
    );
    if (message) return message;
  } catch {
    return "Chưa xóa được danh mục. Vui lòng thử lại.";
  }
  revalidatePath("/admin/question-categories", "layout");
  revalidatePath("/admin/questions", "layout");
  return null;
}
