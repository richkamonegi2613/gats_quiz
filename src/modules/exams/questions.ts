import type { Prisma } from "@/generated/prisma/client";
import { questionSchema } from "@/modules/questions/schema";

export const selectQuestion = {
  id: true,
  categoryId: true,
  content: true,
  imageUrl: true,
  isActive: true,
  options: {
    select: {
      id: true,
      content: true,
      imageUrl: true,
      isCorrect: true,
      sortOrder: true,
    },
  },
} as const;
export type Question = Prisma.QuestionGetPayload<{
  select: typeof selectQuestion;
}>;
export function validPaperQuestion(q: Question) {
  return questionSchema.safeParse({
    ...q,
    categoryId: String(q.categoryId),
    imageUrl: q.imageUrl ?? "",
    options: q.options.map((o) => ({ ...o, imageUrl: o.imageUrl ?? "" })),
  }).success;
}
