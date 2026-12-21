import { z } from "zod";

export const roomStates = {
  DRAFT: "Bản nháp",
  OPEN: "Đã mở",
  IN_PROGRESS: "Đang thi",
  CLOSED: "Đã đóng",
} as const;
export const examStates = {
  PRESENT: "Có mặt",
  WAITING: "Đang chờ thi",
  IN_PROGRESS: "Đang thi",
  COMPLETED: "Hoàn thành",
  ABSENT: "Vắng mặt",
} as const;
const positive = z
  .number({ error: "Nhập một số nguyên dương." })
  .int("Giá trị phải là số nguyên.")
  .positive("Giá trị phải lớn hơn 0.")
  .max(2147483647, "Giá trị quá lớn.");
export const roomSchema = z
  .object({
    name: z.string().trim().min(1, "Nhập tên phòng."),
    examName: z.string().trim().min(1, "Nhập tên kỳ thi."),
    maxStudents: positive.max(50, "Sức chứa tối đa là 50 thí sinh."),
    questionCount: positive,
    passingScore: positive,
    startAt: z.date(),
    endAt: z.date(),
  })
  .superRefine((v, ctx) => {
    if (v.passingScore > v.questionCount)
      ctx.addIssue({
        code: "custom",
        path: ["passingScore"],
        message: "Điểm đạt không được vượt số câu hỏi.",
      });
    if (v.endAt <= v.startAt)
      ctx.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "Giờ kết thúc phải sau giờ bắt đầu.",
      });
  });
const localDate = z.iso
  .datetime({ local: true, precision: -1, error: "Nhập ngày và giờ hợp lệ." })
  .refine((s) => !s.endsWith("Z"), "Nhập giờ Việt Nam.")
  .transform((s) => new Date(s + ":00+07:00"));
export const formSchema = z
  .object({
    name: z.string(),
    examName: z.string(),
    maxStudents: z.coerce.number(),
    questionCount: z.coerce.number(),
    passingScore: z.coerce.number(),
    startAt: localDate,
    endAt: localDate,
  })
  .pipe(roomSchema);
export function localInput(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(date)
    .replace(" ", "T");
}

export function rosterClosedReason(
  room: { status: keyof typeof roomStates; startAt: Date; endAt: Date },
  now = new Date(),
) {
  if (room.status === "CLOSED" || room.endAt <= now)
    return "Phòng đã đóng danh sách thí sinh.";
  if (room.status === "IN_PROGRESS" || room.startAt <= now)
    return "Đã đến giờ bắt đầu, danh sách chỉ còn để xem.";
  return null;
}
