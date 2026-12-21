import { z } from "zod";

export const phoneNumberSchema = z
  .string()
  .trim()
  .max(30, "Số điện thoại không hợp lệ.")
  .refine((value) => {
    if (!value) return true;
    const digits = value.replace(/\D/g, "");
    return (
      /^\+?[0-9][0-9\s().-]*$/.test(value) &&
      digits.length >= 7 &&
      digits.length <= 15
    );
  }, "Số điện thoại không hợp lệ.")
  .transform((value) => value || null);
