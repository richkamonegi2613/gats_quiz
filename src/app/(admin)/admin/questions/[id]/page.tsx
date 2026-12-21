import { Button, Card, Descriptions, Tag } from "antd";
import {
  EditOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
} from "@/modules/admin/ant-icons";
import { AdminBackLink } from "@/modules/admin/back-link";
import { Preview } from "@/modules/questions/presentation";
import {
  formValue,
  readQuestion,
  requireManager,
} from "@/modules/questions/service";
import { formatTime } from "@/modules/questions/schema";
export const instant = false;
export default async function Page({
  params,
}: PageProps<"/admin/questions/[id]">) {
  await requireManager();
  const row = await readQuestion((await params).id);
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/questions" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <FileTextOutlined className="text-blue-700" aria-hidden="true" />
          Chi tiết câu hỏi
        </h1>
        <div className="flex flex-wrap gap-3">
          <Button
            type="primary"
            href={`/admin/questions/${row.id}/edit`}
            icon={<EditOutlined />}
          >
            Chỉnh sửa
          </Button>
        </div>
      </header>
      <div className="grid items-start gap-6 lg:gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card
          title={
            <span className="flex items-center gap-2">
              <FileTextOutlined className="text-blue-700" aria-hidden="true" />
              Nội dung và đáp án
            </span>
          }
        >
          <Preview value={formValue(row)} />
        </Card>
        <Card
          title={
            <span className="flex items-center gap-2">
              <InfoCircleOutlined
                className="text-blue-700"
                aria-hidden="true"
              />
              Thông tin câu hỏi
            </span>
          }
        >
          <Descriptions
            column={1}
            colon={false}
            items={[
              {
                key: "category",
                label: "Danh mục",
                children: row.category.name,
              },
              {
                key: "status",
                label: "Trạng thái",
                children: (
                  <Tag color={row.isActive ? "green" : "default"}>
                    {row.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
                  </Tag>
                ),
              },
              {
                key: "usage",
                label: "Sử dụng trong đề thi",
                children: row._count.examQuestions
                  ? "Đã sử dụng"
                  : "Chưa sử dụng",
              },
              {
                key: "created",
                label: "Ngày tạo",
                children: formatTime(row.createdAt),
              },
              {
                key: "updated",
                label: "Cập nhật",
                children: formatTime(row.updatedAt),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
