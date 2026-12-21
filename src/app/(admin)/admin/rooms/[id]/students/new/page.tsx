import { rosterClosedReason } from "@/modules/rooms/schema";
import { prisma } from "@/lib/prisma";

import { Reception } from "@/modules/students/controls";
import { detail } from "@/modules/rooms/service";
import { Alert } from "antd";
import { AdminBackLink } from "@/modules/admin/back-link";
import { RoomPanel } from "@/modules/rooms/room-panel";
import styles from "@/modules/rooms/room-detail.module.css";
import { UserAddOutlined } from "@/modules/rooms/room-icons";
export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/rooms/[id]/students/new">) {
  const { room } = await detail((await params).id);
  const total = await prisma.exam.count({ where: { roomId: room.id } });
  const reason = rosterClosedReason(room);
  return (
    <div className={`${styles.detail} ${styles.formPage}`}>
      <AdminBackLink href={`/admin/rooms/${room.id}/students`} />
      <RoomPanel
        title="Thêm thí sinh"
        icon={<UserAddOutlined />}
        context={
          <>
            {room.name} · {total}/{room.maxStudents} thí sinh
          </>
        }
      >
        {reason || total >= room.maxStudents ? (
          <Alert type="warning" showIcon title={reason ?? "Phòng đã đầy."} />
        ) : (
          <Reception room={String(room.id)} />
        )}
      </RoomPanel>
    </div>
  );
}
