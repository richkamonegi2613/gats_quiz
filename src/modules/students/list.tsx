import { prisma } from "@/lib/prisma";
import { formatTime } from "@/modules/questions/schema";
import { StudentTable } from "./student-table";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";
export async function StudentList({
  params,
  room,
  basePath,
  editable = false,
  closed = false,
}: {
  params: Record<string, string | string[] | undefined>;
  room: bigint;
  basePath: string;
  editable?: boolean;
  closed?: boolean;
}) {
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const search = {
    contains: q.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  const where = {
    roomId: room,
    ...(q
      ? { student: { OR: [{ citizenId: search }, { fullName: search }] } }
      : {}),
  };
  const total = await prisma.exam.count({ where });
  const pageSize = parsePageSize(params.pageSize);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pages, parsePageNumber(params.page));
  const paging = { take: pageSize, skip: (page - 1) * pageSize };
  const exams = await prisma.exam.findMany({
    where,
    orderBy: [{ checkedInAt: "desc" }, { id: "desc" }],
    ...paging,
    select: {
      id: true,
      status: true,
      checkedInAt: true,
      verifiedAt: true,
      startedAt: true,
      submittedAt: true,
      correctCount: true,
      isPassed: true,
      student: {
        select: {
          citizenId: true,
          fullName: true,
          phoneNumber: true,
          dateOfBirth: true,
          gender: true,
          address: true,
        },
      },
    },
  });
  return (
    <StudentTable
      room={String(room)}
      basePath={basePath}
      editable={editable}
      closed={closed}
      page={page}
      pageSize={pageSize}
      total={total}
      q={q}
      rows={exams.map(({ student, id, checkedInAt, ...exam }) => ({
        ...student,
        ...exam,
        id: String(id),
        dateOfBirth: student.dateOfBirth.toISOString().slice(0, 10),
        checkedInAt: formatTime(checkedInAt),
        verifiedAt: exam.verifiedAt ? formatTime(exam.verifiedAt) : null,
        startedAt: exam.startedAt ? formatTime(exam.startedAt) : null,
        submittedAt: exam.submittedAt ? formatTime(exam.submittedAt) : null,
      }))}
    />
  );
}
