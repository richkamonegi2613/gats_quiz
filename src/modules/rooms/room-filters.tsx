"use client";

import { useState } from "react";
import { Button, Input, Select, Space } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { roomStates } from "./schema";

export function RoomFilters({
  q,
  status,
  pageSize,
}: {
  q: string;
  status: string;
  pageSize: number;
}) {
  const [selectedStatus, setSelectedStatus] = useState(status);

  return (
    <form
      action="/admin/rooms"
      method="get"
      className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"
    >
      <input type="hidden" name="pageSize" value={pageSize} />
      <input type="hidden" name="status" value={selectedStatus} />
      <Space wrap size={12}>
        <Input
          aria-label="Tìm phòng hoặc kỳ thi"
          name="q"
          defaultValue={q}
          placeholder="Tìm theo tên phòng hoặc kỳ thi"
          allowClear
          style={{ width: "min(100%, 360px)" }}
        />
        <Select
          aria-label="Trạng thái"
          value={selectedStatus}
          onChange={setSelectedStatus}
          options={[
            { value: "", label: "Tất cả trạng thái" },
            ...Object.entries(roomStates).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
          style={{ minWidth: 180 }}
        />
        <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
          Tìm kiếm
        </Button>
      </Space>
      {(q || status) && (
        <Button type="link" href={`/admin/rooms?pageSize=${pageSize}`}>
          Xóa bộ lọc
        </Button>
      )}
    </form>
  );
}
