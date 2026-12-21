"use server";
import { compare, hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { PASSWORD_HASH_ROUNDS } from "@/modules/auth/constants";
import { bootstrapAccountSchema } from "@/modules/auth/schemas";
import { requirePageUser } from "@/modules/auth/session";
import { parseAccountId, requireAccountManager } from "./service";
import { phoneNumberSchema } from "./schema";
import { z } from "zod";

const roleSchema = z.enum(["ADMIN", "OFFICER"]);
const createSchema = bootstrapAccountSchema.extend({
  role: roleSchema.default("OFFICER"),
  phoneNumber: phoneNumberSchema.optional(),
});
const updateSchema = z.object({
  fullName: z.string().trim().min(1, "Họ tên là bắt buộc.").max(200),
  phoneNumber: phoneNumberSchema.optional(),
  role: roleSchema,
  isActive: z.boolean(),
});
const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Họ tên là bắt buộc.").max(200),
  phoneNumber: phoneNumberSchema.optional(),
  role: roleSchema.optional(),
});
const resetOtherPasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Nhập mật khẩu hiện tại của bạn.")
      .max(200, "Mật khẩu không hợp lệ."),
    newPassword: z
      .string()
      .min(12, "Mật khẩu mới phải có ít nhất 12 ký tự.")
      .max(200, "Mật khẩu không hợp lệ."),
    confirmPassword: z
      .string()
      .min(1, "Nhập xác nhận mật khẩu mới.")
      .max(200, "Mật khẩu không hợp lệ."),
  })
  .superRefine((value, ctx) => {
    if (value.newPassword !== value.confirmPassword)
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    if (value.newPassword === value.currentPassword)
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Mật khẩu mới không được trùng mật khẩu hiện tại của bạn.",
      });
  });
const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Nhập mật khẩu hiện tại.")
      .max(200, "Mật khẩu không hợp lệ."),
    newPassword: z
      .string()
      .min(12, "Mật khẩu mới phải có ít nhất 12 ký tự.")
      .max(200, "Mật khẩu không hợp lệ."),
    confirmPassword: z
      .string()
      .min(1, "Nhập xác nhận mật khẩu mới.")
      .max(200, "Mật khẩu không hợp lệ."),
  })
  .superRefine((value, ctx) => {
    if (value.newPassword !== value.confirmPassword)
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    if (value.newPassword === value.currentPassword)
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
  });

export type AccountFeedback = {
  success: boolean;
  message: string;
};

class AccountError extends Error {}

function isKnownError(error: unknown, code: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

export async function createAccount(input: unknown): Promise<AccountFeedback> {
  await requireAccountManager();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, message: parsed.error.issues[0].message };

  const passwordHash = await hash(parsed.data.password, PASSWORD_HASH_ROUNDS);
  try {
    await prisma.user.create({
      data: {
        username: parsed.data.username,
        fullName: parsed.data.fullName,
        phoneNumber: parsed.data.phoneNumber ?? null,
        passwordHash,
        role: parsed.data.role,
      },
    });
  } catch (error) {
    if (isKnownError(error, "P2002"))
      return {
        success: false,
        message: "Tên đăng nhập đã được sử dụng.",
      };
    throw error;
  }

  revalidatePath("/admin/users");
  return { success: true, message: "Đã tạo tài khoản." };
}

export async function updateAccount(
  rawId: string,
  input: unknown,
): Promise<AccountFeedback> {
  const actor = await requireAccountManager();
  const id = parseAccountId(rawId);
  if (!id) return { success: false, message: "Mã tài khoản không hợp lệ." };

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, message: parsed.error.issues[0].message };
  if (actor.id === id.toString())
    return {
      success: false,
      message: "Hãy dùng trang Thông tin tài khoản để sửa hồ sơ của bạn.",
    };
  try {
    await prisma.$transaction(
      async (tx) => {
        const current = await tx.user.findUnique({
          where: { id },
          select: { id: true, role: true, isActive: true },
        });
        if (!current) throw new AccountError("Không tìm thấy tài khoản.");

        const removesLastAdmin =
          current.role === "ADMIN" &&
          current.isActive &&
          (parsed.data.role !== "ADMIN" || !parsed.data.isActive);
        if (
          removesLastAdmin &&
          (await tx.user.count({
            where: { role: "ADMIN", isActive: true },
          })) <= 1
        )
          throw new AccountError(
            "Phải luôn có ít nhất một tài khoản quản trị viên đang hoạt động.",
          );

        await tx.user.update({
          where: { id },
          data: {
            fullName: parsed.data.fullName,
            phoneNumber: parsed.data.phoneNumber ?? null,
            role: parsed.data.role,
            isActive: parsed.data.isActive,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof AccountError)
      return { success: false, message: error.message };
    if (isKnownError(error, "P2025"))
      return { success: false, message: "Không tìm thấy tài khoản." };
    if (isKnownError(error, "P2034"))
      return {
        success: false,
        message: "Tài khoản vừa được cập nhật. Vui lòng tải lại trang.",
      };
    throw error;
  }

  revalidatePath("/admin/users");
  return { success: true, message: "Đã cập nhật tài khoản." };
}

export async function deleteAccount(rawId: string): Promise<AccountFeedback> {
  await requireAccountManager();
  const id = parseAccountId(rawId);
  if (!id) return { success: false, message: "Mã tài khoản không hợp lệ." };

  try {
    await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ id: bigint }[]>`
          SELECT id FROM users WHERE id=${id} AND deleted_at IS NULL FOR UPDATE
        `;
        if (!rows.length)
          throw new AccountError("Tài khoản đã xóa hoặc không tồn tại.");

        const current = await tx.user.findUnique({
          where: { id },
          select: { id: true, role: true, isActive: true, deletedAt: true },
        });
        if (!current || current.deletedAt)
          throw new AccountError("Tài khoản đã xóa hoặc không tồn tại.");

        if (current.role === "ADMIN" && current.isActive) {
          const activeAdmins = await tx.user.count({
            where: {
              role: "ADMIN",
              isActive: true,
              deletedAt: null,
            },
          });
          if (activeAdmins <= 1)
            throw new AccountError(
              "Phải luôn có ít nhất một tài khoản quản trị viên đang hoạt động.",
            );
        }

        await tx.user.update({
          where: { id },
          data: { deletedAt: new Date(), isActive: false },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof AccountError)
      return { success: false, message: error.message };
    if (isKnownError(error, "P2025"))
      return { success: false, message: "Tài khoản không còn tồn tại." };
    if (isKnownError(error, "P2034"))
      return {
        success: false,
        message: "Tài khoản vừa được cập nhật. Vui lòng tải lại trang.",
      };
    throw error;
  }

  revalidatePath("/admin/users");
  return { success: true, message: "Đã xóa tài khoản." };
}

export async function resetOtherAccountPassword(
  rawId: string,
  _previous: AccountFeedback,
  form: FormData,
): Promise<AccountFeedback> {
  const actor = await requireAccountManager();
  const targetId = parseAccountId(rawId);
  if (!targetId)
    return { success: false, message: "Mã tài khoản không hợp lệ." };
  if (actor.id === targetId.toString())
    return {
      success: false,
      message: "Hãy dùng trang đổi mật khẩu cá nhân của bạn.",
    };

  const parsed = resetOtherPasswordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Thông tin không hợp lệ.",
    };

  const actorId = BigInt(actor.id);
  try {
    await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ id: bigint }[]>`
          SELECT id FROM users WHERE id=${actorId} FOR UPDATE
        `;
        if (!rows.length)
          throw new AccountError("Tài khoản quản trị không còn tồn tại.");

        const currentActor = await tx.user.findUnique({
          where: { id: actorId },
          select: { passwordHash: true, role: true, isActive: true },
        });
        if (!currentActor?.isActive || currentActor.role !== "ADMIN")
          throw new AccountError("Bạn không còn quyền quản lý tài khoản.");
        if (
          !(await compare(
            parsed.data.currentPassword,
            currentActor.passwordHash,
          ))
        )
          throw new AccountError("Mật khẩu hiện tại không chính xác.");

        await tx.user.update({
          where: { id: targetId },
          data: {
            passwordHash: await hash(
              parsed.data.newPassword,
              PASSWORD_HASH_ROUNDS,
            ),
          },
        });
      },
      { isolationLevel: "ReadCommitted" },
    );
  } catch (error) {
    if (error instanceof AccountError)
      return { success: false, message: error.message };
    if (isKnownError(error, "P2025"))
      return { success: false, message: "Không tìm thấy tài khoản." };
    throw error;
  }

  revalidatePath("/admin/users");
  return {
    success: true,
    message:
      "Đã đặt lại mật khẩu. Các phiên đăng nhập cũ của tài khoản đã bị thu hồi.",
  };
}

export async function changeOwnPassword(
  _previous: AccountFeedback,
  form: FormData,
): Promise<AccountFeedback> {
  const actor = await requireAccountManager();
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Thông tin không hợp lệ.",
    };

  const id = BigInt(actor.id);
  try {
    await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ id: bigint }[]>`
          SELECT id FROM users WHERE id=${id} FOR UPDATE
        `;
        if (!rows.length)
          throw new AccountError("Tài khoản không còn tồn tại.");
        const current = await tx.user.findUnique({
          where: { id },
          select: { passwordHash: true },
        });
        if (
          !current ||
          !(await compare(parsed.data.currentPassword, current.passwordHash))
        )
          throw new AccountError("Mật khẩu hiện tại không chính xác.");

        await tx.user.update({
          where: { id },
          data: {
            passwordHash: await hash(
              parsed.data.newPassword,
              PASSWORD_HASH_ROUNDS,
            ),
          },
        });
      },
      { isolationLevel: "ReadCommitted" },
    );
  } catch (error) {
    if (error instanceof AccountError)
      return { success: false, message: error.message };
    if (isKnownError(error, "P2025"))
      return { success: false, message: "Tài khoản không còn tồn tại." };
    throw error;
  }

  return { success: true, message: "Đã đổi mật khẩu thành công." };
}

export async function updateOwnProfile(
  input: unknown,
): Promise<AccountFeedback> {
  const actor = await requirePageUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, message: parsed.error.issues[0].message };

  try {
    await prisma.$transaction(
      async (tx) => {
        const id = BigInt(actor.id);
        const current = await tx.user.findUnique({
          where: { id, deletedAt: null },
          select: { role: true, isActive: true },
        });
        if (!current || !current.isActive)
          throw new AccountError("Tài khoản không còn hoạt động.");

        const nextRole = parsed.data.role ?? current.role;
        if (nextRole !== current.role) {
          if (current.role !== "ADMIN")
            throw new AccountError(
              "Chỉ quản trị viên mới có thể thay đổi vai trò.",
            );
          if (
            current.role === "ADMIN" &&
            nextRole !== "ADMIN" &&
            (await tx.user.count({
              where: { role: "ADMIN", isActive: true, deletedAt: null },
            })) <= 1
          )
            throw new AccountError(
              "Phải luôn có ít nhất một tài khoản quản trị viên đang hoạt động.",
            );
        }

        await tx.user.update({
          where: { id },
          data: {
            fullName: parsed.data.fullName,
            phoneNumber: parsed.data.phoneNumber ?? null,
            role: nextRole,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof AccountError)
      return { success: false, message: error.message };
    if (isKnownError(error, "P2025"))
      return { success: false, message: "Tài khoản không còn tồn tại." };
    if (isKnownError(error, "P2034"))
      return {
        success: false,
        message: "Tài khoản vừa được cập nhật. Vui lòng tải lại trang.",
      };
    throw error;
  }

  revalidatePath("/admin/account");
  revalidatePath("/admin/users");
  return { success: true, message: "Đã cập nhật thông tin tài khoản." };
}
