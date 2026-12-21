import { Alert } from "antd";
import { CategoryTable } from "@/modules/question-categories/category-table";
import { listQuestionCategories } from "@/modules/question-categories/service";
import { formatTime } from "@/modules/questions/schema";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";

export const instant = false;

export default async function Page({
  searchParams,
}: PageProps<"/admin/question-categories">) {
  const params = await searchParams;
  const requestedPage = parsePageNumber(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const { categories, total, page } = await listQuestionCategories(
    requestedPage,
    pageSize,
  );
  const notice =
    params.notice === "deleted"
      ? "Đã xóa danh mục."
      : params.notice === "created"
        ? "Đã tạo danh mục."
        : params.notice === "updated"
          ? "Đã cập nhật danh mục."
          : "";

  return (
    <div className="space-y-6">
      {notice && <Alert role="status" type="success" showIcon title={notice} />}
      <CategoryTable
        rows={categories.map((category) => ({
          id: String(category.id),
          name: category.name,
          description: category.description,
          questions: category._count.questions,
          isActive: category.isActive,
          updatedAt: formatTime(category.updatedAt),
        }))}
        page={page}
        pageSize={pageSize}
        total={total}
      />
    </div>
  );
}
