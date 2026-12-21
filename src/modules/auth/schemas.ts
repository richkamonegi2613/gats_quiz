import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên đăng nhập.")
    .max(128, "Tên đăng nhập không hợp lệ."),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu.")
    .max(200, "Mật khẩu không hợp lệ."),
});

export const bootstrapAccountSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Tên đăng nhập phải có ít nhất 3 ký tự.")
    .max(128)
    .regex(/^[A-Za-z0-9._-]+$/, "Tên đăng nhập chứa ký tự không hợp lệ."),
  password: z.string().min(12, "Mật khẩu phải có ít nhất 12 ký tự.").max(200),
  fullName: z.string().trim().min(1, "Họ tên là bắt buộc.").max(200),
});
