"use client";

import {
  App,
  Button,
  Card,
  Empty,
  Dropdown,
  Table,
  Tag,
  type TableColumnsType,
} from "antd";
import {
  AppstoreOutlined,
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import viVN from "antd/locale/vi_VN";
import { useRouter } from "next/navigation";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";
import { deleteQuestionCategory } from "./actions";

type CategoryRow = {
  id: string;
  name: string;
  description: string | null;
  questions: number;
  isActive: boolean;
  updatedAt: string;
};

const basePath = "/admin/question-categories";

export function CategoryTable({
  rows,
  page,
  pageSize,
  total,
}: {
  rows: CategoryRow[];
  page: number;
  pageSize: number;
  total: number;
}) {
  const router = useRouter();
  const { message, modal } = App.useApp();

  function confirmDelete(row: CategoryRow) {
    modal.confirm({
      title: `Xóa danh mục “${row.name}”?`,
      okText: "Xóa",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      async onOk() {
        const error = await deleteQuestionCategory(row.id);
        if (error) {
          void message.error(error);
          return;
        }
        const params = new URLSearchParams(window.location.search);
        params.set("notice", "deleted");
        router.replace(basePath + "?" + params, { scroll: false });
      },
    });
  }

  const columns: TableColumnsType<CategoryRow> = [
    {
      title: "STT",
      width: 56,
      align: "center",
      className: "tabular-nums",
      render: (_, __, i) => (page - 1) * pageSize + i + 1,
    },
    {
      title: "Tên danh mục",
      dataIndex: "name",
      width: "24%",
      render: (name: string) => (
        <span className="block font-semibold break-words">{name}</span>
      ),
    },
    {
      title: "Mô tả",
      dataIndex: "description",
      render: (description: string | null) => (
        <span
          title={description ?? undefined}
          className="line-clamp-2 break-words text-slate-600"
        >
          {description || "—"}
        </span>
      ),
    },
    {
      title: "Số câu hỏi",
      dataIndex: "questions",
      align: "center",
      width: 96,
      className: "tabular-nums",
    },
    {
      title: "Trạng thái",
      width: 144,
      align: "center",
      render: (_, row) => (
        <Tag color={row.isActive ? "green" : "default"}>
          {row.isActive ? "Hoạt động" : "Ngừng hoạt động"}
        </Tag>
      ),
    },
    {
      title: "Cập nhật",
      dataIndex: "updatedAt",
      width: 154,
      align: "center",
      className: "whitespace-nowrap tabular-nums",
    },
    {
      title: "Thao tác",
      width: 84,
      fixed: "end",
      align: "center",
      render: (_, row) => (
        <Dropdown
          trigger={["click"]}
          placement="bottomRight"
          menu={{
            items: [
              {
                key: "edit",
                label: "Chỉnh sửa",
                icon: <EditOutlined />,
                onClick: () => router.push(basePath + "/" + row.id + "/edit"),
              },
              {
                key: "delete",
                label: "Xóa",
                icon: <DeleteOutlined />,
                danger: true,
                onClick: () => confirmDelete(row),
              },
            ],
          }}
        >
          <Button
            icon={<MoreOutlined />}
            aria-label={`Thao tác với danh mục ${row.name}`}
            aria-haspopup="menu"
          />
        </Dropdown>
      ),
    },
  ];

  return (
    <Card
      title={
        <h1 className="flex items-center gap-2">
          <AppstoreOutlined className="text-blue-700" aria-hidden="true" />
          Danh mục câu hỏi
        </h1>
      }
      extra={
        <Button
          href="/admin/question-categories/new"
          type="primary"
          icon={<PlusOutlined />}
        >
          Thêm danh mục
        </Button>
      }
      styles={{ body: { padding: 0 } }}
      className="overflow-hidden"
    >
      <p className="border-b border-slate-200 px-4 py-3 text-sm text-slate-500">
        Sắp xếp và quản lý các nhóm trong ngân hàng câu hỏi.
      </p>
      <Table<CategoryRow>
        aria-label="Danh sách danh mục câu hỏi"
        size="middle"
        columns={columns}
        dataSource={rows}
        rowKey="id"
        tableLayout="fixed"
        scroll={{ x: 980 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có danh mục câu hỏi."
            />
          ),
        }}
        pagination={{
          style: { paddingInline: 16, rowGap: 8 },
          responsive: true,
          current: page,
          pageSize,
          total,
          showTotal: (count) => `${count} danh mục`,
          showSizeChanger: true,
          pageSizeOptions: [...PAGE_SIZE_OPTIONS],
          locale: viVN.Pagination,
          onChange(nextPage, nextSize) {
            const params = new URLSearchParams(window.location.search);
            params.delete("notice");
            params.set("page", String(nextSize === pageSize ? nextPage : 1));
            params.set("pageSize", String(nextSize));
            router.push(basePath + "?" + params, { scroll: false });
          },
        }}
      />
    </Card>
  );
}
