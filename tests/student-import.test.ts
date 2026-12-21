import assert from "node:assert/strict";
import test from "node:test";
import {
  parseStudentImportSheet,
  studentImportHeaders,
} from "../src/modules/students/import-schema";

test("parses template columns, preserves numeric CCCD width, and skips blank rows", () => {
  const parsed = parseStudentImportSheet([
    [...studentImportHeaders],
    [
      12345678901,
      " Nguyễn Văn A ",
      "0912345678",
      "19/12/2000",
      "Nam",
      "Hà Nội",
    ],
    [" ", null, null, null, null, null],
  ]);

  assert.deepEqual(parsed, {
    success: true,
    rows: [
      {
        rowNumber: 2,
        citizenId: "012345678901",
        fullName: "Nguyễn Văn A",
        phoneNumber: "0912345678",
        dateOfBirth: "2000-12-19",
        gender: "Nam",
        address: "Hà Nội",
      },
    ],
  });
});

test("rejects a workbook with different headers or without student rows", () => {
  assert.equal(
    parseStudentImportSheet([["Mã CCCD", ...studentImportHeaders.slice(1)]])
      .success,
    false,
  );
  assert.deepEqual(parseStudentImportSheet([[...studentImportHeaders]]), {
    success: false,
    error: "File chưa có dữ liệu thí sinh.",
  });
});
