"use server";
import { storeQuestionImage } from "./image-storage";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { questionSchema, type Feedback } from "./schema";
import {
  requireManager,
  parseId,
  persistQuestion,
  QuestionError,
} from "./service";

export async function uploadQuestionImage(
  data: FormData,
): Promise<{ url: string } | { error: string }> {
  await requireManager();
  const file = data.get("image");
  if (!(file instanceof File)) return { error: "Hãy chọn một ảnh." };
  try {
    return { url: await storeQuestionImage(file) };
  } catch (error) {
    return {
      error:
        error instanceof RangeError
          ? error.message
          : "Không thể lưu ảnh lên máy chủ. Vui lòng thử lại.",
    };
  }
}

export async function saveQuestion(
  rawId: string | null,
  input: unknown,
): Promise<Feedback> {
  await requireManager();
  const id = parseId(rawId);
  if (rawId !== null && !id) return { message: "Mã định danh không hợp lệ." };
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success)
    return {
      message: "Vui lòng kiểm tra các trường bên dưới.",
      fields: Object.fromEntries(
        parsed.error.issues.map((i) => [i.path.join("."), i.message]),
      ),
    };
  try {
    await persistQuestion(id, parsed.data);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return {
        message: "Không thể tạo mã câu hỏi duy nhất. Vui lòng thử lại.",
      };
    return {
      message:
        error instanceof QuestionError
          ? error.message
          : "Không thể lưu câu hỏi. Vui lòng thử lại.",
    };
  }
  revalidatePath("/admin/questions", "layout");
  redirect("/admin/questions?notice=saved");
}
export async function setQuestionStatus(
  rawId: string,
  active: boolean,
): Promise<Feedback> {
  await requireManager();
  const id = parseId(rawId);
  if (!id || typeof active !== "boolean")
    return { message: "Dữ liệu không hợp lệ." };
  try {
    const result = await prisma.question.updateMany({
      where: { id, deletedAt: null },
      data: { isActive: active },
    });
    if (!result.count) return { message: "Không tìm thấy câu hỏi." };
  } catch {
    return { message: "Không thể cập nhật trạng thái." };
  }
  revalidatePath("/admin/questions", "layout");
  return {
    success: true,
    message: active ? "Đã kích hoạt câu hỏi." : "Đã ngừng hoạt động câu hỏi.",
  };
}

export async function saveExplanation(
  rawOptionId: string,
  explanation: string,
): Promise<Feedback> {
  await requireManager();
  const id = parseId(rawOptionId);
  if (!id || typeof explanation !== "string")
    return { message: "Dữ liệu không hợp lệ." };
  try {
    const result = await prisma.questionOption.updateMany({
      where: { id, isCorrect: true, question: { deletedAt: null } },
      data: { explanation: explanation.trim() || null },
    });
    if (!result.count)
      return { message: "Đáp án đúng đã thay đổi. Vui lòng tải lại câu hỏi." };
  } catch {
    return { message: "Chưa lưu được lời giải. Vui lòng thử lại." };
  }
  revalidatePath("/admin/questions", "layout");
  return { success: true, message: "Đã lưu lời giải." };
}

export async function deleteQuestion(rawId: string) {
  await requireManager();
  const id = parseId(rawId);
  if (!id) return "Mã câu hỏi không hợp lệ.";
  try {
    const result = await prisma.question.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), isActive: false },
    });
    if (!result.count) return "Câu hỏi đã xóa hoặc không tồn tại.";
  } catch {
    return "Chưa xóa được câu hỏi. Vui lòng thử lại.";
  }
  revalidatePath("/admin/questions", "layout");
  revalidatePath("/admin/question-categories", "layout");
  return null;
}
