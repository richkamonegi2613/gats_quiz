"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { App, Button, ConfigProvider, Dropdown, Empty, Table } from "antd";
import type { MenuProps, TableColumnsType } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { deleteRoom } from "./actions";
import { RoomStatusTag } from "./room-status-tag";
import type { roomStates } from "./schema";

export type RoomTableRow = {
  id: string;
  number: number;
  name: string;
  examName: string;
  attendeeCount: number;
  maxStudents: number;
  questionCount: number;
  passingScore: number;
  startAt: string;
  endAt: string;
  status: keyof typeof roomStates;
};

function RoomActions({ room }: { room: RoomTableRow }) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  if (room.status !== "DRAFT") {
    return (
      <Button type="link" href={`/admin/rooms/${room.id}`}>
        Xem
      </Button>
    );
  }

  const items: MenuProps["items"] = [
    { key: "view", label: "Xem chi tiết", icon: <EyeOutlined /> },
    { key: "edit", label: "Chỉnh sửa", icon: <EditOutlined /> },
    ...(room.attendeeCount === 0
      ? [
          { type: "divider" as const },
          {
            key: "delete",
            label: "Xóa phòng",
            icon: <DeleteOutlined />,
            danger: true,
          },
        ]
      : []),
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "view") {
      router.push(`/admin/rooms/${room.id}`);
      return;
    }
    if (key === "edit") {
      router.push(`/admin/rooms/${room.id}/edit`);
      return;
    }
    if (key !== "delete") return;
    modal.confirm({
      title: "Xóa phòng thi?",
      content: `Bạn có chắc muốn xóa phòng thi “${room.name}” không?`,
      okText: "Xóa phòng",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        setPending(true);
        try {
          const result = await deleteRoom(room.id);
          if (result) {
            notification.error({
              message: "Không thể xóa phòng thi",
              description: result,
            });
            return;
          }
          notification.success({ message: "Đã xóa phòng thi." });
          router.refresh();
        } catch {
          notification.error({
            message: "Không thể xóa phòng thi",
            description: "Vui lòng thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  };

  return (
    <div>
      <Dropdown
        menu={{ items, onClick: handleMenuClick }}
        trigger={["hover"]}
        placement="bottomRight"
      >
        <Button
          type="text"
          aria-label={`Thao tác với phòng ${room.name}`}
          icon={<EllipsisOutlined />}
          loading={pending}
        />
      </Dropdown>
    </div>
  );
}

export function RoomTable({
  rows,
  emptyDescription,
}: {
  rows: RoomTableRow[];
  emptyDescription: string;
}) {
  const columns: TableColumnsType<RoomTableRow> = [
    {
      title: "STT",
      dataIndex: "number",
      width: 72,
      align: "center",
    },
    {
      title: "Tên phòng",
      dataIndex: "name",
      width: 190,
    },
    {
      title: "Kỳ thi",
      dataIndex: "examName",
      width: 180,
    },
    {
      title: "Thí sinh / sức chứa",
      width: 160,
      render: (_, room) => `${room.attendeeCount}/${room.maxStudents}`,
    },
    {
      title: "Số câu",
      dataIndex: "questionCount",
      width: 90,
    },
    {
      title: "Điểm đạt",
      dataIndex: "passingScore",
      width: 100,
    },
    {
      title: "Bắt đầu",
      dataIndex: "startAt",
      width: 160,
    },
    {
      title: "Kết thúc",
      dataIndex: "endAt",
      width: 160,
    },
    {
      title: "Trạng thái",
      width: 130,
      render: (_, room) => <RoomStatusTag status={room.status} />,
    },
    {
      title: "Thao tác",
      fixed: "right",
      width: 100,
      render: (_, room) => <RoomActions room={room} />,
    },
  ];

  return (
    <ConfigProvider
      theme={{ components: { Table: { headerBorderRadius: 0 } } }}
    >
      <Table<RoomTableRow>
        aria-label="Danh sách phòng thi"
        columns={columns}
        dataSource={rows}
        rowKey="id"
        pagination={false}
        size="middle"
        scroll={{ x: 1320 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={emptyDescription}
            />
          ),
        }}
      />
    </ConfigProvider>
  );
}
