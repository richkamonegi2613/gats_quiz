import { QuestionForm } from "@/modules/questions/form";
import { requireManager } from "@/modules/questions/service";
import { AdminBackLink } from "@/modules/admin/back-link";
import { Alert, Button } from "antd";
import { AppstoreOutlined, FileAddOutlined } from "@/modules/admin/ant-icons";
import { getQuestionCategoryOptions } from "@/modules/question-categories/service";
export const instant = false;
export default async function Page() {
  await requireManager();
  const categories = await getQuestionCategoryOptions();
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/questions" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <FileAddOutlined className="text-blue-700" aria-hidden="true" />
          Thêm câu hỏi
        </h1>
      </header>
      {categories.length ? (
        <QuestionForm categories={categories} />
      ) : (
        <Alert
          type="info"
          showIcon
          title="Tạo một danh mục đang hoạt động trước khi thêm câu hỏi."
          action={
            <Button
              href="/admin/question-categories/new"
              icon={<AppstoreOutlined />}
            >
              Tạo danh mục
            </Button>
          }
        />
      )}
    </div>
  );
}
