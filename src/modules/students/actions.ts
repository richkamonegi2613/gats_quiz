"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { canPerformOnRoom, Permission } from "@/modules/auth/permissions";
import { rosterClosedReason } from "@/modules/rooms/schema";
import type { AuthenticatedUser } from "@/modules/auth/types";
import { roomId } from "@/modules/rooms/service";
import { phoneNumberSchema } from "@/modules/users/schema";
import { parseStudentId, requireStaff, requireStudentManager } from "./service";
import { studentDateOfBirthSchema } from "./schema";

const schema = z.object({
  citizenId: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "CCCD phải có đúng 12 chữ số."),
  fullName: z.string().trim().min(1, "Nhập họ tên."),
  phoneNumber: phoneNumberSchema.optional(),
  gender: z.string().trim().min(1, "Nhập giới tính."),
  address: z.string().trim().min(1, "Nhập địa chỉ."),
  dateOfBirth: studentDateOfBirthSchema,
});

const updateSchema = z.object({
  citizenId: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "CCCD phải có đúng 12 chữ số."),
  fullName: z.string().trim().min(1, "Nhập họ tên."),
  phoneNumber: phoneNumberSchema.optional(),
  dateOfBirth: studentDateOfBirthSchema,
  gender: z.string().trim().min(1, "Nhập giới tính."),
  address: z.string().trim().min(1, "Nhập địa chỉ."),
});

class EnrollmentError extends Error {}

type EnrollmentFeedback =
  { success: true; message: string } | { success: false; error: string };

export type StudentFeedback =
  { success: true; message: string } | { success: false; message: string };

type StudentProfile = z.infer<typeof schema>;

async function lockRoster(
  tx: Prisma.TransactionClient,
  user: AuthenticatedUser,
  id: bigint,
) {
  await tx.$queryRaw`SELECT id FROM rooms WHERE id=${id} FOR UPDATE`;
  const room = await tx.room.findUnique({ where: { id } });
  if (
    !room ||
    room.deletedAt ||
    !canPerformOnRoom(user, room.createdBy, Permission.SCAN_CCCD)
  )
    return { error: "Không có quyền quản lý thí sinh của phòng này." } as const;
  const reason = rosterClosedReason(room);
  if (reason) return { error: reason } as const;
  return { room } as const;
}

async function enrollProfile(
  user: AuthenticatedUser,
  id: bigint,
  profile: StudentProfile,
): Promise<EnrollmentFeedback> {
  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const roster = await lockRoster(tx, user, id);
        if (!roster.room) return { error: roster.error };
        const query = {
          where: { citizenId: profile.citizenId },
          select: {
            id: true,
            fullName: true,
            dateOfBirth: true,
          },
        };
        let student = await tx.student.findUnique(query);
        let reusedProfile = true;
        if (!student) {
          // Another room can create this profile concurrently.
          const created = await tx.student.createMany({
            data: [{ ...profile, phoneNumber: profile.phoneNumber ?? null }],
            skipDuplicates: true,
          });
          reusedProfile = created.count === 0;
          student = await tx.student.findUniqueOrThrow(query);
        }
        if (
          student.dateOfBirth.getTime() !== profile.dateOfBirth.getTime() ||
          student.fullName.normalize().toLocaleLowerCase("vi") !==
            profile.fullName.normalize().toLocaleLowerCase("vi")
        )
          throw new EnrollmentError(
            "CCCD đã có hồ sơ với họ tên hoặc ngày sinh khác. Vui lòng kiểm tra lại.",
          );
        const existing = await tx.exam.findUnique({
          where: { roomId_studentId: { roomId: id, studentId: student.id } },
          select: { id: true },
        });
        if (existing) return { error: "Thí sinh đã có trong phòng." };
        if (
          (await tx.exam.count({ where: { roomId: id } })) >=
          roster.room.maxStudents
        )
          throw new EnrollmentError("Phòng đã đầy.");
        const now = new Date();
        const reason = rosterClosedReason(roster.room, now);
        if (reason) throw new EnrollmentError(reason);
        if (reusedProfile && profile.phoneNumber) {
          await tx.student.update({
            where: { id: student.id },
            data: { phoneNumber: profile.phoneNumber },
          });
        }
        await tx.exam.create({
          data: {
            roomId: id,
            studentId: student.id,
            status: "PRESENT",
            verifiedAt: now,
            checkedInAt: now,
          },
        });

        return {
          success: true as const,
          reusedProfile,
        };
      },
      { isolationLevel: "ReadCommitted" },
    );

    if (result.error) return { success: false, error: result.error };
    revalidatePath(`/admin/rooms/${id}`);
    revalidatePath("/admin/rooms", "layout");
    return {
      success: true,
      message: result.reusedProfile
        ? "Đã thêm vào phòng bằng hồ sơ thí sinh đã có."
        : "Đã tạo hồ sơ và thêm thí sinh vào phòng.",
    };
  } catch (error) {
    if (error instanceof EnrollmentError)
      return { success: false, error: error.message };
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return {
        success: false,
        error: "Thí sinh đã được thêm vào phòng này.",
      };
    return {
      success: false,
      error: "Không thể thêm thí sinh. Vui lòng thử lại.",
    };
  }
}

export async function enrollStudent(
  rawRoomId: string,
  form: FormData,
): Promise<EnrollmentFeedback> {
  const user = await requireStaff();
  const id = roomId(rawRoomId);
  if (!id) return { success: false, error: "Phòng thi không hợp lệ." };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { success: false, error: parsed.error.issues[0].message };

  return enrollProfile(user, id, parsed.data);
}

const importRowsSchema = z
  .array(
    z.object({
      rowNumber: z.number().int().positive(),
      citizenId: z.string(),
      fullName: z.string(),
      phoneNumber: z.string(),
      dateOfBirth: z.string(),
      gender: z.string(),
      address: z.string(),
    }),
  )
  .min(1)
  .max(50);

export async function enrollStudentsFromImport(
  rawRoomId: string,
  input: unknown,
): Promise<
  | {
      success: true;
      results: Array<
        | { rowNumber: number; success: true; message: string }
        | { rowNumber: number; success: false; error: string }
      >;
    }
  | { success: false; error: string }
> {
  const user = await requireStaff();
  const id = roomId(rawRoomId);
  if (!id) return { success: false, error: "Phòng thi không hợp lệ." };

  const parsed = importRowsSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Dữ liệu nhập không hợp lệ." };

  const results = [];
  for (const row of parsed.data) {
    const profile = schema.safeParse(row);
    if (!profile.success) {
      results.push({
        rowNumber: row.rowNumber,
        success: false as const,
        error: profile.error.issues[0].message,
      });
      continue;
    }

    const result = await enrollProfile(user, id, profile.data);
    results.push(
      result.success
        ? {
            rowNumber: row.rowNumber,
            success: true as const,
            message: result.message,
          }
        : {
            rowNumber: row.rowNumber,
            success: false as const,
            error: result.error,
          },
    );
  }

  return { success: true, results };
}

export async function updateStudent(
  rawId: string,
  input: unknown,
): Promise<StudentFeedback> {
  await requireStudentManager();
  const id = parseStudentId(rawId);
  if (!id) return { success: false, message: "Mã thí sinh không hợp lệ." };

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, message: parsed.error.issues[0].message };

  try {
    await prisma.student.update({
      where: { id },
      data: {
        ...parsed.data,
        phoneNumber: parsed.data.phoneNumber ?? null,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return {
        success: false,
        message: "CCCD đã được sử dụng bởi một thí sinh khác.",
      };
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    )
      return { success: false, message: "Không tìm thấy thí sinh." };
    throw error;
  }

  revalidatePath("/admin/students");
  revalidatePath("/admin/rooms", "layout");
  return { success: true, message: "Đã cập nhật hồ sơ thí sinh." };
}

export async function deleteStudent(rawId: string) {
  await requireStudentManager();
  const id = parseStudentId(rawId);
  if (!id) return "Mã thí sinh không hợp lệ.";

  try {
    const error = await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ id: bigint }[]>`
          SELECT id FROM students WHERE id=${id} FOR UPDATE
        `;
        if (!rows.length) return "Thí sinh không tồn tại hoặc đã bị xóa.";

        await tx.examQuestion.deleteMany({
          where: { exam: { is: { studentId: id } } },
        });
        await tx.exam.deleteMany({ where: { studentId: id } });
        await tx.student.delete({ where: { id } });
        return null;
      },
      { isolationLevel: "ReadCommitted" },
    );
    if (error) return error;
  } catch {
    return "Không thể xóa thí sinh. Vui lòng tải lại và thử lại.";
  }

  revalidatePath("/admin/students");
  revalidatePath("/admin/rooms", "layout");
  return null;
}

export async function removeEnrollment(
  rawRoom: string,
  rawExam: string,
): Promise<EnrollmentFeedback> {
  const user = await requireStaff();
  const id = roomId(rawRoom),
    examId = roomId(rawExam);
  if (!id || !examId)
    return { success: false, error: "Lượt ghi danh không hợp lệ." };
  try {
    const error = await prisma.$transaction(async (tx) => {
      const roster = await lockRoster(tx, user, id);
      if (!roster.room) return roster.error;
      const removed = await tx.exam.deleteMany({
        where: {
          id: examId,
          roomId: id,
          status: { in: ["PRESENT", "WAITING"] },
          startedAt: null,
          submittedAt: null,
          examQuestions: { none: {} },
        },
      });
      return removed.count
        ? null
        : "Danh sách đã thay đổi hoặc thí sinh đã có bài thi.";
    });
    if (error) return { success: false, error };
    revalidatePath("/admin/rooms", "layout");
    return { success: true, message: "Đã hủy ghi danh." };
  } catch {
    return {
      success: false,
      error: "Không thể hủy ghi danh. Vui lòng thử lại.",
    };
  }
}
