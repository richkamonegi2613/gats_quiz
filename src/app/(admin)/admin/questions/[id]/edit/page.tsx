import { Alert, Card, Tag } from "antd";
import { EditOutlined, InfoCircleOutlined } from "@/modules/admin/ant-icons";
import { AdminBackLink } from "@/modules/admin/back-link";
import { QuestionForm } from "@/modules/questions/form";
import {
  formValue,
  readQuestion,
  requireManager,
} from "@/modules/questions/service";
import { ExplanationForm } from "@/modules/questions/explanation-form";
import { Preview } from "@/modules/questions/presentation";
import { letters } from "@/modules/questions/schema";
import { StatusButton } from "@/modules/questions/status";
import { getQuestionCategoryOptions } from "@/modules/question-categories/service";
export const instant = false;
export default async function Page({
  params,
}: PageProps<"/admin/questions/[id]/edit">) {
  await requireManager();
  const row = await readQuestion((await params).id);
  const correct = row.options.find((option) => option.isCorrect);
  const usedInExam = row._count.examQuestions > 0;
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href={`/admin/questions/${row.id}`} />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <EditOutlined className="text-blue-700" aria-hidden="true" />
          Chỉnh sửa câu hỏi
        </h1>
      </header>
      {usedInExam ? (
        <>
          <Alert
            type="info"
            showIcon
            title="Câu hỏi đã được sử dụng trong đề thi."
            description="Chỉ có thể cập nhật lời giải và trạng thái. Để thay đổi nội dung hoặc đáp án, hãy tạo câu hỏi mới."
          />
          <div className="grid items-start gap-6 lg:gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card
              title={
                <span className="flex items-center gap-2">
                  <InfoCircleOutlined
                    className="text-blue-700"
                    aria-hidden="true"
                  />
                  Nội dung và đáp án
                </span>
              }
            >
              <Preview value={formValue(row)} />
            </Card>
            <div className="grid gap-6 lg:gap-8">
              {correct && (
                <Card
                  title={`Lời giải đáp án ${letters[correct.sortOrder - 1]}`}
                >
                  <ExplanationForm
                    optionId={String(correct.id)}
                    initial={correct.explanation ?? ""}
                  />
                </Card>
              )}
              <Card
                title={
                  <span className="flex items-center gap-2">
                    <InfoCircleOutlined
                      className="text-blue-700"
                      aria-hidden="true"
                    />
                    Trạng thái
                  </span>
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Tag color={row.isActive ? "green" : "default"}>
                    {row.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
                  </Tag>
                  <StatusButton id={String(row.id)} active={row.isActive} />
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <QuestionForm
          id={String(row.id)}
          initial={formValue(row)}
          categories={await getQuestionCategoryOptions(row.categoryId)}
        />
      )}
    </div>
  );
}
