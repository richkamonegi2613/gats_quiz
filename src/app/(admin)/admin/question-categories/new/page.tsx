import { QuestionCategoryForm } from "@/modules/question-categories/form";
import { requireManager } from "@/modules/questions/service";
import { AdminBackLink } from "@/modules/admin/back-link";
import { AppstoreAddOutlined } from "@/modules/admin/ant-icons";

export const instant = false;

export default async function Page() {
  await requireManager();
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/question-categories" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <AppstoreAddOutlined className="text-blue-700" aria-hidden="true" />
          Thêm danh mục câu hỏi
        </h1>
      </header>
      <QuestionCategoryForm />
    </div>
  );
}
