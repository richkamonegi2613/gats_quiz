"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { App, Button, Card, Dropdown, Empty, Input, Table } from "antd";
import type { MenuProps } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  IdcardOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import viVN from "antd/locale/vi_VN";
import type { TableColumnsType } from "antd";
import dayjs from "dayjs";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";
import { deleteStudent } from "./actions";
import type { listAllStudents } from "./service";

type StudentList = Awaited<ReturnType<typeof listAllStudents>>;
type StudentRow = StudentList["students"][number];

function StudentActions({ student }: { student: StudentRow }) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "edit") {
      router.push(`/admin/students/${student.id}/edit`);
      return;
    }
    if (key !== "delete") return;

    modal.confirm({
      title: `Xóa hồ sơ “${student.fullName}”?`,
      content:
        "Hồ sơ, toàn bộ lượt thi và câu trả lời của thí sinh trong tất cả phòng thi sẽ bị xóa. Thao tác này không thể hoàn tác.",
      okText: "Xóa hồ sơ",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        setPending(true);
        try {
          const error = await deleteStudent(student.id);
          if (error) {
            notification.error({
              message: "Không thể xóa thí sinh",
              description: error,
            });
            return;
          }
          notification.success({ message: "Đã xóa hồ sơ thí sinh." });
          router.refresh();
        } catch {
          notification.error({
            message: "Không thể xóa thí sinh",
            description: "Vui lòng thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  };

  return (
    <Dropdown
      menu={{
        items: [
          {
            key: "edit",
            label: "Chỉnh sửa",
            icon: <EditOutlined />,
          },
          {
            key: "delete",
            label: "Xóa hồ sơ",
            icon: <DeleteOutlined />,
            danger: true,
          },
        ],
        onClick: handleMenuClick,
      }}
      trigger={["hover"]}
      placement="bottomRight"
    >
      <Button
        type="text"
        aria-label={`Thao tác với thí sinh ${student.fullName}`}
        icon={<EllipsisOutlined />}
        loading={pending}
      />
    </Dropdown>
  );
}

export function StudentOverview({
  students,
  total,
  page,
  pageSize,
  q,
}: StudentList & { pageSize: number; q: string }) {
  const router = useRouter();
  const columns: TableColumnsType<StudentRow> = [
    { title: "CCCD", dataIndex: "citizenId", width: 140 },
    { title: "Họ tên", dataIndex: "fullName", width: 200 },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      width: 150,
      render: (phoneNumber: string | null) => phoneNumber ?? "—",
    },
    {
      title: "Ngày sinh",
      dataIndex: "dateOfBirth",
      width: 120,
      render: (date: string) => dayjs(date).format("DD/MM/YYYY"),
    },
    { title: "Giới tính", dataIndex: "gender", width: 100 },
    {
      title: "Địa chỉ",
      dataIndex: "address",
      width: 260,
      render: (address: string | null) => address ?? "—",
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: 100,
      render: (_, student) => <StudentActions student={student} />,
    },
  ];

  return (
    <div className="min-w-0">
      <Card
        title={
          <div>
            <h1 className="flex items-center gap-2">
              <IdcardOutlined className="text-blue-700" aria-hidden="true" />
              Danh sách thí sinh
            </h1>
          </div>
        }
        styles={{ body: { padding: 0 } }}
      >
        <form
          action="/admin/students"
          className="flex flex-wrap items-center gap-3 p-4"
        >
          <input type="hidden" name="pageSize" value={pageSize} />
          <Input
            name="q"
            aria-label="Tìm thí sinh"
            placeholder="Tìm theo CCCD, họ tên, điện thoại..."
            defaultValue={q}
            allowClear
            style={{ maxWidth: 420 }}
          />
          <Button htmlType="submit" type="primary" icon={<SearchOutlined />}>
            Tìm kiếm
          </Button>
          {q && (
            <Button type="link" href={`/admin/students?pageSize=${pageSize}`}>
              Xóa bộ lọc
            </Button>
          )}
        </form>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={students}
          scroll={{ x: 1080 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  q ? "Không tìm thấy thí sinh." : "Chưa có thí sinh."
                }
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            locale: viVN.Pagination,
            showTotal: (count) => `${count} thí sinh`,
            onChange: (next, size) => {
              const params = new URLSearchParams({
                page: String(size === pageSize ? next : 1),
                pageSize: String(size),
              });
              if (q) params.set("q", q);
              router.push(`/admin/students?${params}`, { scroll: false });
            },
          }}
        />
      </Card>
    </div>
  );
}
