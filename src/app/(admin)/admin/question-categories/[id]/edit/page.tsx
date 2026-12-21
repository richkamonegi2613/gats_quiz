import { AdminBackLink } from "@/modules/admin/back-link";
import { EditOutlined } from "@/modules/admin/ant-icons";
import { QuestionCategoryForm } from "@/modules/question-categories/form";
import { readQuestionCategory } from "@/modules/question-categories/service";
import { requireManager } from "@/modules/questions/service";

export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/question-categories/[id]/edit">) {
  await requireManager();
  const row = await readQuestionCategory((await params).id);
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/question-categories" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <EditOutlined className="text-blue-700" aria-hidden="true" />
          Chỉnh sửa danh mục
        </h1>
      </header>
      <QuestionCategoryForm
        id={row.id.toString()}
        initial={{
          name: row.name,
          description: row.description ?? "",
          isActive: row.isActive,
          sortOrder: row.sortOrder,
        }}
      />
    </div>
  );
}
