import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAuthSecret } from "@/modules/auth/constants";
import { selectQuestion, validPaperQuestion, type Question } from "./questions";
import type { Prisma } from "@/generated/prisma/client";

export class PaperError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}
function shuffle<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function present(q: Question, order: Prisma.JsonValue) {
  if (
    !Array.isArray(order) ||
    order.length !== q.options.length ||
    new Set(order).size !== order.length ||
    !validPaperQuestion(q)
  )
    throw new PaperError("Dữ liệu đề thi không hợp lệ.");
  const options = order.map((id) => {
    const o = q.options.find((item) => String(item.id) === id);
    if (!o) throw new PaperError("Thứ tự phương án không hợp lệ.");
    return { id: String(o.id), content: o.content, imageUrl: o.imageUrl };
  });
  return {
    id: String(q.id),
    content: q.content,
    imageUrl: q.imageUrl,
    options,
  };
}
const savedQuestionSelect = {
  sortOrder: true,
  optionOrder: true,
  selectedOptionId: true,
  question: { select: selectQuestion },
} as const;
function reviewQuestions(
  rows: Prisma.ExamQuestionGetPayload<{
    select: typeof savedQuestionSelect;
  }>[],
) {
  return rows.map((row) => {
    const question = present(row.question, row.optionOrder);
    const correctOptionId = String(
      row.question.options.find((option) => option.isCorrect)!.id,
    );
    const selectedOptionId = row.selectedOptionId?.toString() ?? null;
    return {
      ...question,
      selectedOptionId,
      correctOptionId,
      isCorrect: selectedOptionId === correctOptionId,
    };
  });
}
type RequestMode =
  | { kind: "identify"; citizenId: string; roomId?: bigint }
  | { kind: "start"; token: string; citizenId: string }
  | { kind: "read" | "submit"; token: string }
  | {
      kind: "answer";
      token: string;
      questionId: string;
      optionId: string | null;
    };
export async function paper(id: bigint | null, mode: RequestMode) {
  return prisma.$transaction(
    async (tx) => {
      let examId = id;
      if (mode.kind === "identify") {
        const student = await tx.student.findUnique({
          where: { citizenId: mode.citizenId },
          select: { id: true },
        });
        if (!student)
          throw new PaperError("Không tìm thấy lượt thi đang chờ.", 404);
        const candidates = await tx.exam.findMany({
          where: {
            studentId: student.id,
            roomId: mode.roomId,
            status: { in: ["PRESENT", "WAITING"] },
            verifiedAt: { not: null },
            room: {
              is: {
                deletedAt: null,
                status: { in: ["OPEN", "IN_PROGRESS"] },
                endAt: { gt: new Date() },
              },
            },
          },
          select: {
            id: true,
            room: { select: { startAt: true, endAt: true } },
          },
          orderBy: [{ room: { startAt: "asc" } }, { id: "asc" }],
          take: 2,
        });
        if (!candidates.length)
          throw new PaperError("Không tìm thấy lượt thi đang chờ.", 404);
        if (
          candidates[1] &&
          candidates[1].room.startAt < candidates[0].room.endAt
        )
          throw new PaperError(
            "Có nhiều lượt thi đang chờ theo CCCD này. Vui lòng liên hệ cán bộ.",
          );
        examId = candidates[0].id;
      }
      if (examId === null)
        throw new PaperError("Mã lượt thi không hợp lệ.", 400);

      // Room operations take the room lock first. Shared locks allow different candidates to work concurrently.
      await tx.$queryRaw`SELECT r.id FROM rooms r JOIN exams e ON e.room_id = r.id WHERE e.id=${examId} FOR SHARE OF r`;
      await tx.$queryRaw`SELECT id FROM exams WHERE id=${examId} FOR UPDATE`;
      const exam = await tx.exam.findUnique({ where: { id: examId } });
      if (!exam) throw new PaperError("Không có quyền truy cập lượt thi.", 403);
      const room = await tx.room.findUniqueOrThrow({
        where: { id: exam.roomId },
      });
      if (room.deletedAt)
        throw new PaperError("Phòng thi không còn khả dụng.", 404);
      const signature = createHmac("sha256", getAuthSecret())
        .update(
          [
            "exam-access-v1",
            examId,
            exam.studentId,
            room.id,
            exam.checkedInAt.toISOString(),
            exam.verifiedAt?.toISOString(),
            room.endAt.toISOString(),
          ].join(":"),
        )
        .digest("base64url");
      const sessionToken = createHmac("sha256", getAuthSecret())
        .update("verified-session:" + signature)
        .digest("base64url");
      if (mode.kind !== "identify") {
        const expected = mode.kind === "start" ? signature : sessionToken;
        if (
          !/^[\w-]{43}$/.test(mode.token) ||
          !timingSafeEqual(Buffer.from(expected), Buffer.from(mode.token))
        )
          throw new PaperError("Phiên truy cập không hợp lệ.", 403);
      }
      if (mode.kind === "start" || mode.kind === "identify") {
        const student = await tx.student.findUniqueOrThrow({
          where: { id: exam.studentId },
          select: { citizenId: true },
        });
        if (student.citizenId !== mode.citizenId)
          throw new PaperError(
            "CCCD không khớp với thí sinh đã điểm danh.",
            403,
          );
      }
      const now = new Date();
      if (!exam.verifiedAt || exam.verifiedAt > now || exam.checkedInAt > now)
        throw new PaperError("Thí sinh chưa xác minh và điểm danh.");
      const summary = {
        examName: room.examName,
        total: room.questionCount,
        passingScore: room.passingScore,
      };
      if (
        exam.status === "COMPLETED" &&
        exam.submittedAt &&
        mode.kind !== "answer"
      ) {
        return {
          ...summary,
          correctCount: exam.correctCount,
          isPassed: exam.isPassed,
          submittedAt: exam.submittedAt,
          questions: reviewQuestions(
            await tx.examQuestion.findMany({
              where: { examId },
              orderBy: { sortOrder: "asc" },
              select: savedQuestionSelect,
            }),
          ),
        };
      }
      const expired = now >= room.endAt;
      if (
        room.status === "DRAFT" ||
        room.status === "CLOSED" ||
        (expired &&
          !(
            exam.status === "IN_PROGRESS" &&
            ["submit", "read"].includes(mode.kind)
          ))
      )
        throw new PaperError("Phòng đã đóng hoặc hết giờ.");
      const validStatuses =
        mode.kind === "identify"
          ? ["PRESENT", "WAITING"]
          : ["WAITING", "IN_PROGRESS"];
      if (exam.submittedAt || !validStatuses.includes(exam.status))
        throw new PaperError("Lượt thi không còn khả dụng.");
      if (mode.kind === "identify") {
        if (!["PRESENT", "WAITING"].includes(exam.status) || exam.startedAt)
          throw new PaperError("Lượt thi không còn ở trạng thái chờ.");
        const student = await tx.student.findUniqueOrThrow({
          where: { id: exam.studentId },
          select: {
            citizenId: true,
            fullName: true,
            phoneNumber: true,
          },
        });
        if (exam.status === "PRESENT")
          await tx.exam.update({
            where: { id: examId },
            data: { status: "WAITING" },
          });
        return {
          examId: String(examId),
          token: signature,
          roomName: room.name,
          candidate: {
            fullName: student.fullName,
            citizenId: "********" + student.citizenId.slice(-4),
            phoneNumber: student.phoneNumber,
          },
          ...summary,
          startAt: room.startAt,
          endAt: room.endAt,
        };
      }
      if (now < room.startAt) throw new PaperError("Chưa đến giờ thi.");
      const timing = {
        sessionToken,
        examName: room.examName,
        endAt: room.endAt,
      };
      if (mode.kind === "answer") {
        if (expired || exam.status !== "IN_PROGRESS" || !exam.startedAt)
          throw new PaperError("Đã hết giờ hoặc lượt thi chưa bắt đầu.");
        const questionId = BigInt(mode.questionId),
          selectedOptionId =
            mode.optionId === null ? null : BigInt(mode.optionId);
        const row = await tx.examQuestion.findUnique({
          where: { examId_questionId: { examId, questionId } },
          select: { optionOrder: true },
        });
        if (
          !row ||
          !Array.isArray(row.optionOrder) ||
          (mode.optionId !== null && !row.optionOrder.includes(mode.optionId))
        )
          throw new PaperError("Phương án không thuộc câu hỏi.", 400);
        await tx.examQuestion.update({
          where: { examId_questionId: { examId, questionId } },
          data: {
            selectedOptionId,
            answeredAt: selectedOptionId === null ? null : now,
          },
        });
        return { saved: true };
      }
      const saved = await tx.examQuestion.findMany({
        where: { examId },
        orderBy: { sortOrder: "asc" },
        select: savedQuestionSelect,
      });
      if (exam.status === "IN_PROGRESS" || saved.length || exam.startedAt) {
        if (
          exam.status !== "IN_PROGRESS" ||
          !exam.startedAt ||
          saved.length !== room.questionCount ||
          saved.some((r, i) => r.sortOrder !== i + 1)
        )
          throw new PaperError(
            "Đề đã lưu không đầy đủ. Vui lòng liên hệ cán bộ.",
          );
        if (mode.kind === "submit" || expired) {
          const correctCount = saved.filter((r) =>
            r.question.options.some(
              (o) => o.id === r.selectedOptionId && o.isCorrect,
            ),
          ).length;
          const result = {
            correctCount,
            isPassed: correctCount >= room.passingScore,
            submittedAt: expired ? room.endAt : now,
          };
          await tx.exam.update({
            where: { id: examId },
            data: { ...result, status: "COMPLETED" },
          });
          return { ...summary, ...result, questions: reviewQuestions(saved) };
        }
        return {
          ...timing,
          startedAt: exam.startedAt,
          questions: saved.map((r) => ({
            ...present(r.question, r.optionOrder),
            selectedOptionId: r.selectedOptionId?.toString() ?? null,
          })),
        };
      }
      if (mode.kind !== "start") throw new PaperError("Lượt thi chưa bắt đầu.");
      // Share locks prevent edits between eligibility validation and assignment.
      const candidates = await tx.$queryRaw<
        { id: bigint }[]
      >`SELECT id FROM questions WHERE is_active AND deleted_at IS NULL ORDER BY id FOR SHARE`;
      const pool = await tx.question.findMany({
        where: {
          id: { in: candidates.map((row) => row.id) },
          isActive: true,
          deletedAt: null,
        },
        select: selectQuestion,
      });
      const eligible = pool.filter(validPaperQuestion);
      if (eligible.length < room.questionCount)
        throw new PaperError(
          `Chỉ có ${eligible.length}/${room.questionCount} câu hỏi hoạt động hợp lệ.`,
        );
      const selected = shuffle(eligible).slice(0, room.questionCount);
      const rows = selected.map((q, i) => ({
        examId,
        questionId: q.id,
        sortOrder: i + 1,
        optionOrder: shuffle(q.options.map((o) => String(o.id))),
      }));
      await tx.examQuestion.createMany({ data: rows });
      const startedAt = new Date();
      if (startedAt >= room.endAt) throw new PaperError("Đã hết giờ thi.");
      await tx.exam.update({
        where: { id: examId },
        data: { status: "IN_PROGRESS", startedAt },
      });
      return {
        ...timing,
        startedAt,
        questions: selected.map((q, i) => ({
          ...present(q, rows[i].optionOrder),
          selectedOptionId: null,
        })),
      };
    },
    { isolationLevel: "ReadCommitted" },
  );
}
