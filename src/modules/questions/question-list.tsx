"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOutlined,
  PlusOutlined,
  SearchOutlined,
  DownOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Dropdown,
  Empty,
  Input,
  Select,
  Table,
  Tag,
} from "antd";
import type { TableColumnsType } from "antd";
import viVN from "antd/locale/vi_VN";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";
import { Picture } from "./presentation";
import { deleteQuestion, setQuestionStatus } from "./actions";

type QuestionRow = {
  id: string;
  content: string;
  category: string;
  imageUrl: string | null;
  isActive: boolean;
  updatedAt: string;
};

const basePath = "/admin/questions";

export function QuestionList({
  rows,
  q,
  status,
  page,
  pageSize,
  total,
  notice,
}: {
  rows: QuestionRow[];
  q: string;
  status: string;
  page: number;
  pageSize: number;
  total: number;
  notice: string;
}) {
  const router = useRouter();
  const { modal, message } = App.useApp();
  const [selectedStatus, setSelectedStatus] = useState(status);

  function confirmAction(row: QuestionRow, remove: boolean) {
    const action = remove
      ? "Xóa câu hỏi"
      : row.isActive
        ? "Ngừng hoạt động"
        : "Kích hoạt";
    modal.confirm({
      title: action + "?",
      content: row.content,
      okText: action,
      cancelText: "Hủy",
      okButtonProps: { danger: remove },
      async onOk() {
        if (remove) {
          const error = await deleteQuestion(row.id);
          if (error) {
            message.error(error);
            return;
          }
        } else {
          const result = await setQuestionStatus(row.id, !row.isActive);
          if (!result.success) {
            message.error(result.message);
            return;
          }
        }
        const params = new URLSearchParams(window.location.search);
        params.set(
          "notice",
          remove ? "deleted" : row.isActive ? "inactive" : "active",
        );
        router.replace(basePath + "?" + params, { scroll: false });
      },
    });
  }

  const columns: TableColumnsType<QuestionRow> = [
    {
      title: "STT",
      key: "index",
      width: 60,
      align: "center",
      render: (_, __, i) => (page - 1) * pageSize + i + 1,
    },
    { title: "Danh mục", dataIndex: "category", width: 135 },
    {
      title: "Nội dung",
      dataIndex: "content",
      render: (content: string) => (
        <p className="line-clamp-2 break-words">{content}</p>
      ),
    },
    {
      title: "Hình ảnh",
      dataIndex: "imageUrl",
      width: 85,
      render: (src: string | null) => (src ? <Picture src={src} small /> : "—"),
    },
    { title: "Cập nhật", dataIndex: "updatedAt", width: 145 },
    {
      title: "Trạng thái",
      dataIndex: "isActive",
      width: 130,
      render: (active: boolean) => (
        <Tag color={active ? "green" : "default"}>
          {active ? "Hoạt động" : "Ngừng hoạt động"}
        </Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 125,
      render: (_, row) => (
        <Dropdown
          trigger={["click"]}
          menu={{
            items: [
              {
                key: "view",
                label: <Link href={basePath + "/" + row.id}>Xem</Link>,
              },
              {
                key: "edit",
                label: (
                  <Link href={basePath + "/" + row.id + "/edit"}>
                    Chỉnh sửa
                  </Link>
                ),
              },
              {
                key: "status",
                label: row.isActive ? "Ngừng hoạt động" : "Kích hoạt",
                onClick: () => confirmAction(row, false),
              },
              {
                key: "delete",
                danger: true,
                label: "Xóa câu hỏi",
                onClick: () => confirmAction(row, true),
              },
            ],
          }}
        >
          <Button size="small">
            Thao tác <DownOutlined />
          </Button>
        </Dropdown>
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-4">
      {notice && <Alert role="status" type="success" showIcon title={notice} />}
      <Card
        title={
          <h1 className="flex items-center gap-2">
            <BookOutlined className="text-blue-700" aria-hidden="true" />
            Ngân hàng câu hỏi
          </h1>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            href={basePath + "/new"}
          >
            Thêm câu hỏi
          </Button>
        }
        styles={{ body: { padding: 0 } }}
      >
        <form
          action={basePath}
          className="flex flex-wrap items-center gap-3 p-4"
        >
          <input type="hidden" name="pageSize" value={pageSize} />
          <input type="hidden" name="status" value={selectedStatus} />
          <Input
            name="q"
            defaultValue={q}
            aria-label="Tìm nội dung câu hỏi"
            placeholder="Tìm theo nội dung câu hỏi"
            allowClear
            style={{ maxWidth: 320 }}
          />
          <Select
            aria-label="Trạng thái"
            value={selectedStatus}
            onChange={setSelectedStatus}
            style={{ width: 180 }}
            options={[
              { value: "", label: "Tất cả trạng thái" },
              { value: "active", label: "Đang hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ]}
          />
          <Button htmlType="submit" icon={<SearchOutlined />}>
            Tìm kiếm
          </Button>
          {(q || status) && (
            <Button type="link" href={basePath + "?pageSize=" + pageSize}>
              Xóa bộ lọc
            </Button>
          )}
        </form>
        <Table<QuestionRow>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          tableLayout="fixed"
          scroll={{ x: 1080 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  q || status
                    ? "Không tìm thấy câu hỏi phù hợp."
                    : "Chưa có câu hỏi trong ngân hàng."
                }
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showTotal: (count) => `${count} câu hỏi`,
            showSizeChanger: true,
            pageSizeOptions: [...PAGE_SIZE_OPTIONS],
            locale: viVN.Pagination,
            onChange(nextPage, nextSize) {
              const params = new URLSearchParams({
                page: String(nextSize === pageSize ? nextPage : 1),
                pageSize: String(nextSize),
              });
              if (q) params.set("q", q);
              if (status) params.set("status", status);
              router.push(basePath + "?" + params, { scroll: false });
            },
          }}
        />
      </Card>
    </div>
  );
}
