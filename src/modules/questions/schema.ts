import { isQuestionImageName, questionImagePrefix } from "./image-path";
import { z } from "zod";

export function safeImage(value: string) {
  if (value.startsWith(questionImagePrefix))
    return isQuestionImageName(value.slice(questionImagePrefix.length));
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      /^https?:\/\//i.test(value)
    );
  } catch {
    return false;
  }
}
const imageUrl = z
  .string()
  .trim()
  .refine(
    (value) => !value || safeImage(value),
    "Nhập URL ảnh HTTP hoặc HTTPS hợp lệ.",
  );
export const letters = ["A", "B", "C", "D"];
export const minOptions = 2;
const option = z
  .object({
    content: z.string().trim(),
    imageUrl,
    sortOrder: z.number().int().min(1).max(letters.length),
    isCorrect: z.boolean(),
    explanation: z.string().trim().optional(),
  })
  .refine((value) => value.content || value.imageUrl, {
    path: ["content"],
    message: "Nhập nội dung hoặc URL ảnh cho phương án.",
  });
export const questionSchema = z.object({
  categoryId: z.string().regex(/^[1-9]\d{0,18}$/, "Chọn danh mục câu hỏi."),
  content: z.string().trim().min(1, "Nhập nội dung câu hỏi."),
  imageUrl,
  isActive: z.boolean(),
  options: z
    .array(option)
    .min(minOptions, "Cần ít nhất hai phương án.")
    .max(letters.length, "Chỉ được thêm tối đa bốn phương án.")
    .refine(
      (options) =>
        new Set(options.map((o) => o.sortOrder)).size === options.length &&
        options.every((o) => o.sortOrder <= options.length),
      "Thứ tự phương án phải liên tiếp từ 1 và không trùng.",
    )
    .refine(
      (options) => options.filter((o) => o.isCorrect).length === 1,
      "Chọn đúng một đáp án chính xác.",
    ),
});
export type QuestionInput = z.infer<typeof questionSchema>;
export type Feedback = {
  message: string;
  fields?: Record<string, string>;
  success?: boolean;
};
export const historyNotice =
  "Câu hỏi này đã được sử dụng trong đề thi. Để bảo toàn dữ liệu lịch sử, vui lòng tạo câu hỏi mới nếu cần thay đổi nội dung hoặc đáp án.";
export function formatTime(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}
