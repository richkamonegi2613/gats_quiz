import { StudentList } from "@/modules/students/list";
import { rosterClosedReason } from "@/modules/rooms/schema";
import { prisma } from "@/lib/prisma";

import { detail } from "@/modules/rooms/service";
import { Alert, Button } from "antd";
import { AdminBackLink } from "@/modules/admin/back-link";
import { RoomPanel } from "@/modules/rooms/room-panel";
import styles from "@/modules/rooms/room-detail.module.css";
import {
  FileExcelOutlined,
  PlusOutlined,
  TeamOutlined,
} from "@/modules/rooms/room-icons";
export const instant = false;

export default async function Page({
  params,
  searchParams,
}: PageProps<"/admin/rooms/[id]/students">) {
  const { room } = await detail((await params).id);
  const total = await prisma.exam.count({ where: { roomId: room.id } });
  const reason = rosterClosedReason(room);
  return (
    <div className={`${styles.detail} ${styles.rosterPage}`}>
      <AdminBackLink href={`/admin/rooms/${room.id}`} />
      <RoomPanel
        title="Danh sách thí sinh"
        icon={<TeamOutlined />}
        context={
          <>
            {room.name} · {total}/{room.maxStudents} thí sinh
          </>
        }
        action={
          !reason &&
          total < room.maxStudents && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="primary"
                icon={<PlusOutlined />}
                href={`/admin/rooms/${room.id}/students/new`}
              >
                Thêm thí sinh
              </Button>
              <Button
                icon={<FileExcelOutlined />}
                href={`/admin/rooms/${room.id}/students/import`}
              >
                Thêm thí sinh bằng Excel
              </Button>
            </div>
          )
        }
      >
        <div className={styles.rosterContent}>
          {(reason || total >= room.maxStudents) && (
            <Alert type="warning" showIcon title={reason ?? "Phòng đã đầy."} />
          )}
          <StudentList
            room={room.id}
            closed={room.status === "CLOSED"}
            params={await searchParams}
            basePath={`/admin/rooms/${room.id}/students`}
            editable={!reason}
          />
        </div>
      </RoomPanel>
    </div>
  );
}
