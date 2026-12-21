export const studentImportHeaders = [
  "CCCD",
  "Họ tên",
  "Số điện thoại",
  "Ngày sinh",
  "Giới tính",
  "Địa chỉ",
] as const;

export type StudentImportRow = {
  rowNumber: number;
  citizenId: string;
  fullName: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
};

const isEmptyRow = (row: unknown[]) =>
  row.every(
    (cell) =>
      cell === null ||
      cell === undefined ||
      (typeof cell === "string" && !cell.trim()),
  );

function cellText(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
    return String(value);
  return String(value).trim();
}

function citizenIdText(value: unknown) {
  if (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value < 1_000_000_000_000
  )
    return String(value).padStart(12, "0");
  return cellText(value);
}

function dateText(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return [
      value.getUTCFullYear(),
      String(value.getUTCMonth() + 1).padStart(2, "0"),
      String(value.getUTCDate()).padStart(2, "0"),
    ].join("-");
  }
  if (typeof value !== "string") return cellText(value);

  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const dayFirst = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!dayFirst) return text;

  const [, day, month, year] = dayFirst;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function parseStudentImportSheet(
  sheet: unknown[][],
):
  | { success: true; rows: StudentImportRow[] }
  | { success: false; error: string } {
  const header = sheet[0];
  if (
    !header ||
    header.length !== studentImportHeaders.length ||
    studentImportHeaders.some(
      (value, index) => cellText(header[index]) !== value,
    )
  )
    return {
      success: false,
      error: "File không đúng mẫu. Vui lòng tải file mẫu và nhập lại.",
    };

  const rows = sheet.slice(1).flatMap((cells, index) => {
    if (isEmptyRow(cells)) return [];
    return [
      {
        rowNumber: index + 2,
        citizenId: citizenIdText(cells[0]),
        fullName: cellText(cells[1]),
        phoneNumber: cellText(cells[2]),
        dateOfBirth: dateText(cells[3]),
        gender: cellText(cells[4]),
        address: cellText(cells[5]),
      },
    ];
  });

  if (!rows.length)
    return { success: false, error: "File chưa có dữ liệu thí sinh." };
  if (rows.length > 50)
    return { success: false, error: "File nhập tối đa 50 thí sinh mỗi lần." };

  return { success: true, rows };
}
