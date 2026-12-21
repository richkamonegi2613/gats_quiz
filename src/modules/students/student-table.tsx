"use client";

import {
  Button,
  Descriptions,
  Empty,
  Input,
  Modal,
  Table,
  Tag,
  Tooltip,
  type TableColumnsType,
} from "antd";
import { EyeOutlined } from "@ant-design/icons";
import { useState } from "react";
import viVN from "antd/locale/vi_VN";
import { useRouter } from "next/navigation";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";
import { examStates } from "@/modules/rooms/schema";
import { RemoveEnrollment } from "./controls";

type StudentRow = {
  id: string;
  citizenId: string;
  fullName: string;
  phoneNumber: string | null;
  dateOfBirth: string;
  gender: string;
  address: string | null;
  checkedInAt: string;
  verifiedAt: string | null;
  startedAt: string | null;
  submittedAt: string | null;
  status: keyof typeof examStates;
  correctCount: number | null;
  isPassed: boolean | null;
};

export function StudentTable({
  room,
  rows,
  basePath,
  editable,
  closed,
  page,
  pageSize,
  total,
  q,
}: {
  room: string;
  rows: StudentRow[];
  basePath: string;
  editable: boolean;
  closed: boolean;
  page: number;
  pageSize: number;
  total: number;
  q: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<StudentRow | null>(null);
  const columns: TableColumnsType<StudentRow> = [
    { title: "CCCD", dataIndex: "citizenId" },
    { title: "Họ tên", dataIndex: "fullName" },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      render: (phoneNumber: string | null) => phoneNumber ?? "—",
    },
    {
      title: "Trạng thái",
      render: (_, row) => (
        <Tag
          color={
            {
              PRESENT: "cyan",
              WAITING: "gold",
              IN_PROGRESS: "blue",
              COMPLETED: "green",
              ABSENT: "default",
            }[row.status]
          }
        >
          {closed && ["PRESENT", "WAITING"].includes(row.status)
            ? "Chưa bắt đầu bài"
            : examStates[row.status]}
        </Tag>
      ),
    },
    {
      title: "Kết quả",
      render: (_, row) =>
        row.status === "COMPLETED" ? (
          <span>
            {row.correctCount} câu đúng · {row.isPassed ? "Đạt" : "Chưa đạt"}
          </span>
        ) : (
          "—"
        ),
    },
    {
      title: "Chi tiết",
      width: 80,
      align: "center",
      fixed: "right",
      render: (_, row) => (
        <Tooltip title="Xem chi tiết">
          <Button
            type="text"
            aria-label={`Xem chi tiết thí sinh ${row.fullName}`}
            icon={<EyeOutlined />}
            onClick={() => setSelected(row)}
          />
        </Tooltip>
      ),
    },
  ];
  if (editable)
    columns.push({
      title: "Thao tác",
      render: (_, row) =>
        ["PRESENT", "WAITING"].includes(row.status) && (
          <RemoveEnrollment room={room} exam={row.id} name={row.fullName} />
        ),
    });
  return (
    <>
      <form action={basePath} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="pageSize" value={pageSize} />
        <Input
          key={q}
          name="q"
          aria-label="Tìm thí sinh"
          placeholder="Tìm theo CCCD hoặc họ tên"
          defaultValue={q}
          allowClear
          style={{ maxWidth: 360 }}
        />
        <Button htmlType="submit">Tìm kiếm</Button>
        {q && (
          <Button type="link" href={`${basePath}?pageSize=${pageSize}`}>
            Xóa bộ lọc
          </Button>
        )}
      </form>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={rows}
        scroll={{ x: 750 }}
        locale={{
          emptyText: (
            <Empty
              description={
                q ? "Không tìm thấy thí sinh." : "Chưa có thí sinh trong phòng."
              }
            />
          ),
        }}
        pagination={{
          current: page,
          pageSize,
          total,
          locale: viVN.Pagination,
          showSizeChanger: true,
          pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
          onChange: (next, size) => {
            const query = new URLSearchParams({
              page: String(size === pageSize ? next : 1),
              pageSize: String(size),
            });
            if (q) query.set("q", q);
            router.push(`${basePath}?${query}`, { scroll: false });
          },
        }}
      />
      <Modal
        title={`Chi tiết thí sinh — ${selected?.fullName ?? ""}`}
        open={selected !== null}
        onCancel={() => setSelected(null)}
        footer={null}
        width={720}
      >
        {selected && (
          <Descriptions
            bordered
            column={{ xs: 1, sm: 2 }}
            size="small"
            items={[
              { key: "citizenId", label: "CCCD", children: selected.citizenId },
              { key: "fullName", label: "Họ tên", children: selected.fullName },
              {
                key: "phoneNumber",
                label: "Số điện thoại",
                children: selected.phoneNumber ?? "—",
              },
              {
                key: "dateOfBirth",
                label: "Ngày sinh",
                children: selected.dateOfBirth
                  ? new Intl.DateTimeFormat("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    }).format(new Date(`${selected.dateOfBirth}T00:00:00Z`))
                  : "—",
              },
              { key: "gender", label: "Giới tính", children: selected.gender },
              {
                key: "address",
                label: "Địa chỉ",
                children: selected.address ?? "—",
              },
              {
                key: "checkedInAt",
                label: "Thời điểm thêm",
                children: selected.checkedInAt,
              },
              {
                key: "verifiedAt",
                label: "Thời điểm xác minh",
                children: selected.verifiedAt ?? "—",
              },
              {
                key: "startedAt",
                label: "Thời điểm bắt đầu",
                children: selected.startedAt ?? "—",
              },
              {
                key: "submittedAt",
                label: "Thời điểm nộp bài",
                children: selected.submittedAt ?? "—",
              },
              {
                key: "status",
                label: "Trạng thái",
                children: examStates[selected.status],
              },
              {
                key: "result",
                label: "Kết quả",
                children:
                  selected.status === "COMPLETED"
                    ? `${selected.correctCount} câu đúng · ${selected.isPassed ? "Đạt" : "Chưa đạt"}`
                    : "—",
              },
            ]}
          />
        )}
      </Modal>
    </>
  );
}
