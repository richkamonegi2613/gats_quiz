import { z } from "zod";

export const questionCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nhập tên danh mục.")
    .max(120, "Tên danh mục không được vượt quá 120 ký tự."),
  description: z
    .string()
    .trim()
    .max(2000, "Mô tả không được vượt quá 2000 ký tự.")
    .transform((value) => value || null),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
});

export type QuestionCategoryInput = z.input<typeof questionCategorySchema>;
export type QuestionCategoryFeedback = {
  message: string;
  fields?: Record<string, string>;
};
