"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { formSchema } from "./schema";
import { canPerformOnRoom, Permission } from "@/modules/auth/permissions";
import {
  closeRoom,
  lockedDraft,
  manager,
  openDraft,
  roomId,
  RoomError,
} from "./service";
export async function saveRoom(
  raw: string | null,
  version: string | null,
  form: FormData,
): Promise<{ error: string } | { version: string }> {
  const user = await manager();
  const parsed = formSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
    };
  const data = parsed.data;
  if (data.endAt <= new Date())
    return { error: "Giờ kết thúc phải ở tương lai." };
  let saved: { updatedAt: Date };
  try {
    if (raw === null) {
      saved = await prisma.room.create({
        data: { ...data, createdBy: BigInt(user.id) },
        select: { updatedAt: true },
      });
    } else {
      const id = roomId(raw);
      if (!id) return { error: "Phòng không hợp lệ." };
      saved = await prisma.$transaction(
        async (tx) => {
          const room = await lockedDraft(tx, user, id);
          if (room.updatedAt.toISOString() !== version)
            throw new RoomError(
              "Phòng vừa được cập nhật. Vui lòng tải lại trang.",
            );
          if (
            (await tx.exam.count({ where: { roomId: id } })) > data.maxStudents
          )
            throw new RoomError("Sức chứa thấp hơn số thí sinh đã đăng ký.");
          if (
            await tx.examQuestion.findFirst({
              where: { exam: { roomId: id } },
              select: { id: true },
            })
          ) {
            if (
              room.questionCount !== data.questionCount ||
              room.passingScore !== data.passingScore ||
              room.startAt.getTime() !== data.startAt.getTime() ||
              room.endAt.getTime() !== data.endAt.getTime() ||
              room.examName !== data.examName
            )
              throw new RoomError(
                "Phòng đã có đề thi. Không thể đổi kỳ thi, lịch thi hoặc cấu hình đề.",
              );
          }
          return tx.room.update({
            where: { id },
            data,
            select: { updatedAt: true },
          });
        },
        { isolationLevel: "ReadCommitted" },
      );
    }
  } catch (error) {
    return {
      error:
        error instanceof RoomError
          ? error.message
          : "Không thể lưu phòng. Vui lòng tải lại và thử lại.",
    };
  }
  revalidatePath("/admin/rooms", "layout");
  return { version: saved.updatedAt.toISOString() };
}
export async function openRoom(
  raw: string,
): Promise<{ error: string } | { success: string }> {
  const user = await manager(),
    id = roomId(raw);
  if (!id) return { error: "Phòng không hợp lệ." };
  try {
    await openDraft(user, id);
  } catch (error) {
    return {
      error:
        error instanceof RoomError
          ? error.message
          : "Không thể mở phòng. Vui lòng tải lại và thử lại.",
    };
  }
  revalidatePath("/admin/rooms", "layout");
  return { success: "Đã mở phòng thi." };
}

export async function closeRoomAction(
  raw: string,
): Promise<{ error: string } | { success: string }> {
  const user = await manager(),
    id = roomId(raw);
  if (!id) return { error: "Phòng không hợp lệ." };
  try {
    await closeRoom(user, id);
  } catch (error) {
    return {
      error:
        error instanceof RoomError
          ? error.message
          : "Không thể đóng phòng. Vui lòng tải lại và thử lại.",
    };
  }
  revalidatePath("/admin/rooms", "layout");
  return { success: "Đã đóng phòng thi." };
}

export async function deleteRoom(raw: string) {
  const user = await manager(),
    id = roomId(raw);
  if (!id) return "Phòng không hợp lệ.";
  try {
    const message = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: bigint }[]>`
        SELECT id FROM rooms WHERE id=${id} AND deleted_at IS NULL FOR UPDATE
      `;
      if (!rows.length) return "Phòng đã xóa hoặc không tồn tại.";
      const room = await tx.room.findUnique({ where: { id } });
      if (
        !room ||
        !canPerformOnRoom(user, room.createdBy, Permission.MANAGE_ROOMS)
      )
        return "Không có quyền truy cập phòng này.";
      if (room.status !== "DRAFT")
        return "Chỉ xóa được phòng ở trạng thái bản nháp.";
      if (
        await tx.exam.findFirst({ where: { roomId: id }, select: { id: true } })
      )
        return "Không thể xóa phòng đã có thí sinh.";
      await tx.room.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      return null;
    });
    if (message) return message;
  } catch {
    return "Chưa xóa được phòng. Vui lòng thử lại.";
  }
  revalidatePath("/admin/rooms", "layout");
  return null;
}
