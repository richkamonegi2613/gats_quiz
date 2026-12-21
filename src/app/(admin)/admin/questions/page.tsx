import { QuestionList } from "@/modules/questions/question-list";
import { formatTime } from "@/modules/questions/schema";
import { listQuestions, requireManager } from "@/modules/questions/service";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";

export const instant = false;
export default async function Page({
  searchParams,
}: PageProps<"/admin/questions">) {
  await requireManager();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status =
    params.status === "active" || params.status === "inactive"
      ? params.status
      : "";
  const requestedPage = parsePageNumber(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const { rows, page, total } = await listQuestions(
    q,
    status,
    requestedPage,
    pageSize,
  );
  const notice =
    params.notice === "deleted"
      ? "Đã xóa câu hỏi."
      : params.notice === "saved"
        ? "Đã lưu câu hỏi."
        : params.notice === "active"
          ? "Đã kích hoạt câu hỏi."
          : params.notice === "inactive"
            ? "Đã ngừng hoạt động câu hỏi."
            : "";
  return (
    <QuestionList
      key={JSON.stringify([q, status])}
      q={q}
      status={status}
      page={page}
      pageSize={pageSize}
      total={total}
      notice={notice}
      rows={rows.map((row) => ({
        id: String(row.id),
        content: row.content,
        category: row.category.name,
        imageUrl: row.imageUrl,
        isActive: row.isActive,
        updatedAt: formatTime(row.updatedAt),
      }))}
    />
  );
}
