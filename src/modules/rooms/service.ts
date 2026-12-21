import "server-only";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prisma, type RoomStatus } from "@/generated/prisma/client";
import { requirePageUser } from "@/modules/auth/session";
import {
  Permission,
  hasPermission,
  canPerformOnRoom,
} from "@/modules/auth/permissions";
import type { AuthenticatedUser } from "@/modules/auth/types";
import { selectQuestion, validPaperQuestion } from "@/modules/exams/questions";
import { roomSchema } from "./schema";

export async function manager() {
  const user = await requirePageUser();
  if (!hasPermission(user, Permission.MANAGE_ROOMS)) redirect("/admin");
  return user;
}
function scope(user: AuthenticatedUser) {
  return {
    deletedAt: null,
    ...(user.role === "ADMIN" ? {} : { createdBy: BigInt(user.id) }),
  };
}
export function roomId(id: string) {
  return typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= BigInt("9223372036854775807")
    ? BigInt(id)
    : null;
}

export async function syncRoomStatuses(
  tx: Prisma.TransactionClient,
  where: Prisma.RoomWhereInput,
  now = new Date(),
) {
  const activeRooms = { ...where, deletedAt: null };
  await tx.room.updateMany({
    where: {
      ...activeRooms,
      status: "OPEN",
      startAt: { lte: now },
      endAt: { gt: now },
    },
    data: { status: "IN_PROGRESS" },
  });
  await tx.room.updateMany({
    where: { ...activeRooms, status: { not: "CLOSED" }, endAt: { lte: now } },
    data: { status: "CLOSED" },
  });
  // Include attempts left unfinished by older versions when a room was closed.
  const unsettled = await tx.room.findMany({
    where: {
      ...activeRooms,
      status: "CLOSED",
      exams: { some: { status: "IN_PROGRESS" } },
    },
    select: { id: true },
  });
  if (unsettled.length)
    await finishAttempts(
      tx,
      unsettled.map((room) => room.id),
      now,
    );
}
export async function syncAllRoomStatuses() {
  await prisma.$transaction((tx) => syncRoomStatuses(tx, { deletedAt: null }));
}
export async function listRooms(
  user: AuthenticatedUser,
  q: string,
  status: RoomStatus | undefined,
  requested: number,
  pageSize: number,
) {
  const visible = scope(user);
  const search = {
    contains: q.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  const where = {
    ...visible,
    status,
    ...(q ? { OR: [{ name: search }, { examName: search }] } : {}),
  };
  return prisma.$transaction(
    async (tx) => {
      await syncRoomStatuses(tx, visible);
      const total = await tx.room.count({ where }),
        pages = Math.max(1, Math.ceil(total / pageSize)),
        page = Math.max(1, Math.min(pages, requested));
      const rows = await tx.room.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { exams: true } } },
      });
      return { total, pages, page, rows };
    },
    { isolationLevel: "ReadCommitted" },
  );
}
export async function detail(raw: string) {
  const user = await manager(),
    id = roomId(raw);
  if (!id) notFound();
  const result = await prisma.$transaction(
    async (tx) => {
      await syncRoomStatuses(tx, { id, ...scope(user) });
      const room = await tx.room.findFirst({
        where: { id, ...scope(user) },
        include: { creator: { select: { fullName: true } } },
      });
      if (!room) return null;
      return { room };
    },
    { isolationLevel: "ReadCommitted" },
  );
  if (!result) notFound();
  return result;
}
export class RoomError extends Error {}
export async function lockedDraft(
  tx: Prisma.TransactionClient,
  user: AuthenticatedUser,
  id: bigint,
) {
  const rows = await tx.$queryRaw<
    { id: bigint }[]
  >`SELECT id FROM rooms WHERE id=${id} FOR UPDATE`;
  const room = rows.length ? await tx.room.findUnique({ where: { id } }) : null;
  if (!room || !canPerformOnRoom(user, room.createdBy, Permission.MANAGE_ROOMS))
    throw new RoomError("Không có quyền truy cập phòng này.");
  if (room.deletedAt) throw new RoomError("Phòng đã xóa hoặc không tồn tại.");
  if (room.status !== "DRAFT")
    throw new RoomError(
      "Phòng đã chuyển trạng thái. Chỉ được thao tác với phòng bản nháp.",
    );
  return room;
}
export async function openDraft(user: AuthenticatedUser, id: bigint) {
  await prisma.$transaction(
    async (tx) => {
      const room = await lockedDraft(tx, user, id);
      if (!roomSchema.safeParse(room).success)
        throw new RoomError("Cấu hình phòng chưa hợp lệ.");
      const now = new Date();
      if (now >= room.endAt)
        throw new RoomError("Đã quá giờ kết thúc phòng thi.");
      if ((await tx.exam.count({ where: { roomId: id } })) > room.maxStudents)
        throw new RoomError("Số thí sinh vượt sức chứa.");
      // Keep eligibility stable through the transition, including edits to options.
      await tx.$executeRaw`LOCK TABLE questions, question_options IN SHARE MODE`;
      const questions = await tx.question.findMany({
        where: { isActive: true, deletedAt: null },
        select: selectQuestion,
      });
      const valid = questions.filter(validPaperQuestion).length;
      if (valid < room.questionCount)
        throw new RoomError(
          `Chỉ có ${valid}/${room.questionCount} câu hỏi hoạt động hợp lệ.`,
        );
      const changed =
        await tx.$executeRaw`UPDATE rooms SET status=CASE WHEN start_at <= clock_timestamp() THEN 'IN_PROGRESS'::"RoomStatus" ELSE 'OPEN'::"RoomStatus" END, updated_at=clock_timestamp() WHERE id=${id} AND status='DRAFT' AND end_at>clock_timestamp()`;
      if (changed !== 1) throw new RoomError("Đã quá giờ kết thúc phòng thi.");
    },
    { isolationLevel: "ReadCommitted" },
  );
}

// Grade only attempts that started. Previously submitted results remain final.
async function finishAttempts(
  tx: Prisma.TransactionClient,
  ids: bigint[],
  at: Date,
) {
  await tx.$executeRaw`
    WITH scores AS (
      SELECT e.id, COUNT(o.id)::integer AS correct
      FROM exams e
      LEFT JOIN exam_questions eq ON eq.exam_id = e.id
      LEFT JOIN question_options o ON o.id = eq.selected_option_id AND o.is_correct
      WHERE e.room_id IN (${Prisma.join(ids)}) AND e.status = 'IN_PROGRESS'
      GROUP BY e.id
    )
    UPDATE exams e SET status = 'COMPLETED', correct_count = s.correct,
      is_passed = s.correct >= r.passing_score, submitted_at = LEAST(r.end_at, r.updated_at, ${at}::timestamptz)
    FROM scores s, rooms r WHERE e.id = s.id AND r.id = e.room_id AND e.status = 'IN_PROGRESS'
  `;
}

export async function closeRoom(user: AuthenticatedUser, id: bigint) {
  await prisma.$transaction(
    async (tx) => {
      const rows = await tx.$queryRaw<{ id: bigint }[]>`
        SELECT id FROM rooms WHERE id=${id} AND deleted_at IS NULL FOR UPDATE
      `;
      const room = rows.length
        ? await tx.room.findUnique({ where: { id } })
        : null;
      if (
        !room ||
        !canPerformOnRoom(user, room.createdBy, Permission.MANAGE_ROOMS)
      )
        throw new RoomError("Không có quyền truy cập phòng này.");
      if (!["OPEN", "IN_PROGRESS"].includes(room.status))
        throw new RoomError("Chỉ đóng được phòng đang mở hoặc đang thi.");
      await tx.room.update({
        where: { id },
        data: { status: "CLOSED" },
      });
      await finishAttempts(tx, [id], new Date());
    },
    { isolationLevel: "ReadCommitted" },
  );
}
