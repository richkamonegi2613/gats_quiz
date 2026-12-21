import { z } from "zod";

export const studentDateOfBirthSchema = z.iso
  .date("Ngày sinh không hợp lệ.")
  .refine(
    (value) =>
      value <= "9999-12-31" &&
      value >= "0001-01-01" &&
      value <=
        new Intl.DateTimeFormat("sv-SE", {
          timeZone: "Asia/Ho_Chi_Minh",
        }).format(new Date()),
    "Kiểm tra lại ngày sinh.",
  )
  .transform((value) => new Date(value));
