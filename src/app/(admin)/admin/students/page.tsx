import { StudentOverview } from "@/modules/students/overview";
import { listAllStudents } from "@/modules/students/service";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";

export const instant = false;

export default async function Page({
  searchParams,
}: PageProps<"/admin/students">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const pageSize = parsePageSize(params.pageSize);
  const { students, total, page } = await listAllStudents(
    q,
    parsePageNumber(params.page),
    pageSize,
  );

  return (
    <StudentOverview
      students={students}
      total={total}
      page={page}
      pageSize={pageSize}
      q={q}
    />
  );
}
