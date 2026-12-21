"use client";

import { Button, Card, Pagination } from "antd";
import { PlusOutlined, ScheduleOutlined } from "@ant-design/icons";
import viVN from "antd/locale/vi_VN";
import { RoomFilters } from "./room-filters";
import { RoomTable, type RoomTableRow } from "./room-table";
import { useRouter } from "next/navigation";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";

type SearchParams = Record<string, string | string[] | undefined>;

export function RoomDashboard({
  q,
  status,
  pageSize,
  page,
  total,
  searchParams,
  rows,
  emptyDescription,
}: {
  q: string;
  status: string;
  pageSize: number;
  page: number;
  total: number;
  searchParams: SearchParams;
  rows: RoomTableRow[];
  emptyDescription: string;
}) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <Card
        title={
          <span className="flex items-center gap-2">
            <ScheduleOutlined className="text-blue-700" aria-hidden="true" />
            Danh sách phòng thi
          </span>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            href="/admin/rooms/new"
          >
            Tạo phòng thi
          </Button>
        }
        styles={{ body: { padding: 0 } }}
      >
        <RoomFilters q={q} status={status} pageSize={pageSize} />
        <RoomTable rows={rows} emptyDescription={emptyDescription} />
        <div className="flex justify-end border-t border-slate-200 p-3 sm:p-4">
          <Pagination
            className="m-0"
            locale={viVN.Pagination}
            current={page}
            pageSize={pageSize}
            total={total}
            pageSizeOptions={PAGE_SIZE_OPTIONS.map(String)}
            showSizeChanger
            showQuickJumper={false}
            onChange={(nextPage, nextPageSize) => {
              const query = new URLSearchParams();
              for (const [key, value] of Object.entries(searchParams)) {
                if (key === "page" || key === "pageSize") continue;
                if (typeof value === "string") query.set(key, value);
                else if (Array.isArray(value))
                  for (const item of value) query.append(key, item);
              }
              query.set("page", String(nextPage));
              query.set("pageSize", String(nextPageSize));
              router.push(`/admin/rooms?${query.toString()}`, {
                scroll: false,
              });
            }}
          />
        </div>
      </Card>
    </div>
  );
}
