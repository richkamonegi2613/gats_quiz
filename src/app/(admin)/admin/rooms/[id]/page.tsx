import { RoomMonitor } from "@/modules/rooms/monitor";

import { detail } from "@/modules/rooms/service";
import { RoomStatusTag } from "@/modules/rooms/room-status-tag";
import { formatTime } from "@/modules/questions/schema";
import { CloseRoom, OpenRoom } from "@/modules/rooms/controls";
import { AdminBackLink } from "@/modules/admin/back-link";
import { RoomPanel } from "@/modules/rooms/room-panel";
import { HomeOutlined } from "@/modules/rooms/room-icons";
import { ExportRoomResults } from "@/modules/rooms/export-results";
import { Button, Descriptions } from "antd";
import { LinkOutlined, TeamOutlined } from "@/modules/admin/ant-icons";
import styles from "@/modules/rooms/room-detail.module.css";

export const instant = false;
export default async function Page({ params }: PageProps<"/admin/rooms/[id]">) {
  const { room: r } = await detail((await params).id);
  const info = [
    ["Tên phòng", r.name],
    ["Trạng thái", <RoomStatusTag key="status" status={r.status} />],
    ["Kỳ thi", r.examName],
    ["Người tạo", r.creator.fullName],
    ["Số câu hỏi", r.questionCount],
    ["Điểm đạt", r.passingScore + " câu đúng"],
    ["Sức chứa", r.maxStudents],
    ["Ngày tạo", formatTime(r.createdAt)],
    ["Bắt đầu", formatTime(r.startAt)],
    ["Kết thúc", formatTime(r.endAt)],
  ] as const;
  return (
    <div className={styles.detail}>
      <AdminBackLink href="/admin/rooms" />
      <div className={styles.panels}>
        <RoomPanel title="Thông tin phòng thi" icon={<HomeOutlined />}>
          <Descriptions
            layout="vertical"
            column={{ xs: 1, sm: 2, lg: 4 }}
            items={info.map(([label, value]) => ({
              key: label,
              label,
              children: value,
            }))}
          />
          <div className={styles.actions}>
            {["OPEN", "IN_PROGRESS"].includes(r.status) && (
              <Button
                type="link"
                href={`/thi?phong=${r.id}`}
                icon={<LinkOutlined />}
              >
                Trang vào thi của phòng
              </Button>
            )}
            <Button
              type="primary"
              href={`/admin/rooms/${r.id}/students`}
              icon={<TeamOutlined />}
            >
              Quản lý thí sinh
            </Button>
            {r.status === "CLOSED" && <ExportRoomResults id={String(r.id)} />}
            {r.status === "DRAFT" && <OpenRoom id={String(r.id)} />}
            {["OPEN", "IN_PROGRESS"].includes(r.status) && (
              <CloseRoom id={String(r.id)} />
            )}
          </div>
        </RoomPanel>
        <RoomMonitor room={r} />
      </div>
    </div>
  );
}
