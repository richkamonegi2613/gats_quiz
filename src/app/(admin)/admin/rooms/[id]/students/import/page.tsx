import { Alert } from "antd";
import { AdminBackLink } from "@/modules/admin/back-link";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { requirePageUser } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import { rosterClosedReason } from "@/modules/rooms/schema";
import { detail } from "@/modules/rooms/service";
import { RoomPanel } from "@/modules/rooms/room-panel";
import styles from "@/modules/rooms/room-detail.module.css";
import { TeamOutlined } from "@/modules/rooms/room-icons";
import { StudentExcelImport } from "@/modules/students/student-excel-import";

export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/rooms/[id]/students/import">) {
  const rawId = (await params).id;
  const [{ room }, user] = await Promise.all([
    detail(rawId),
    requirePageUser(),
  ]);
  const [total, exams] = await Promise.all([
    prisma.exam.count({ where: { roomId: room.id } }),
    prisma.exam.findMany({
      where: { roomId: room.id },
      orderBy: [{ checkedInAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        studentId: true,
        student: {
          select: {
            citizenId: true,
            fullName: true,
            phoneNumber: true,
            dateOfBirth: true,
            gender: true,
            address: true,
          },
        },
      },
    }),
  ]);
  const reason = rosterClosedReason(room);
  const rows = exams.map(({ id, studentId, student }) => ({
    examId: String(id),
    studentId: String(studentId),
    citizenId: student.citizenId,
    fullName: student.fullName,
    phoneNumber: student.phoneNumber,
    dateOfBirth: student.dateOfBirth.toISOString().slice(0, 10),
    gender: student.gender,
    address: student.address,
  }));

  return (
    <div className={`${styles.detail} ${styles.rosterPage}`}>
      <AdminBackLink href={`/admin/rooms/${room.id}/students`} />
      <RoomPanel
        title="Thêm thí sinh bằng Excel"
        icon={<TeamOutlined />}
        context={
          <>
            {room.name} · {total}/{room.maxStudents} thí sinh
          </>
        }
      >
        <div className={styles.rosterContent}>
          {(reason || total >= room.maxStudents) && (
            <Alert type="warning" showIcon title={reason ?? "Phòng đã đầy."} />
          )}
          <StudentExcelImport
            room={String(room.id)}
            rows={rows}
            canImport={!reason && total < room.maxStudents}
            canRemoveEnrollment={!reason}
            canEditProfile={hasPermission(user, Permission.MANAGE_STUDENTS)}
          />
        </div>
      </RoomPanel>
    </div>
  );
}
