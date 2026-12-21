"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

const lookupSchema = z.object({
  citizenId: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "CCCD phải có đúng 12 chữ số."),
  dateOfBirth: z.iso.date("Ngày sinh không hợp lệ."),
});

export type ResultLookupState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | {
      status: "success";
      result: {
        examDate: string;
        roomName: string;
        correctCount: number;
        wrongCount: number;
        isPassed: boolean;
      };
    };

export async function lookupLatestResult(
  _previous: ResultLookupState,
  formData: FormData,
): Promise<ResultLookupState> {
  const parsed = lookupSchema.safeParse({
    citizenId: formData.get("citizenId"),
    dateOfBirth: formData.get("dateOfBirth"),
  });
  if (!parsed.success)
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Thông tin không hợp lệ.",
    };

  try {
    const student = await prisma.student.findUnique({
      where: { citizenId: parsed.data.citizenId },
      select: { id: true, dateOfBirth: true },
    });
    if (
      !student ||
      student.dateOfBirth.toISOString().slice(0, 10) !== parsed.data.dateOfBirth
    )
      return {
        status: "error",
        message: "Không tìm thấy kết quả phù hợp với thông tin đã nhập.",
      };

    const exam = await prisma.exam.findFirst({
      where: {
        studentId: student.id,
        status: "COMPLETED",
        submittedAt: { not: null },
        correctCount: { not: null },
        isPassed: { not: null },
      },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      select: {
        correctCount: true,
        isPassed: true,
        room: {
          select: {
            name: true,
            startAt: true,
            questionCount: true,
          },
        },
      },
    });
    if (!exam)
      return {
        status: "error",
        message: "Không tìm thấy kết quả phù hợp với thông tin đã nhập.",
      };
    if (
      exam.correctCount === null ||
      exam.isPassed === null ||
      exam.correctCount < 0 ||
      exam.correctCount > exam.room.questionCount
    )
      throw new Error("Stored exam result is invalid.");

    return {
      status: "success",
      result: {
        examDate: exam.room.startAt.toISOString(),
        roomName: exam.room.name,
        correctCount: exam.correctCount,
        wrongCount: exam.room.questionCount - exam.correctCount,
        isPassed: exam.isPassed,
      },
    };
  } catch (error) {
    console.error("Unable to look up the latest exam result.", error);
    return {
      status: "error",
      message: "Chưa thể tra cứu kết quả lúc này. Vui lòng thử lại sau.",
    };
  }
}
