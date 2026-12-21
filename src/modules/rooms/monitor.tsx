import type { Room } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { Collapse, Empty, Tag } from "antd";
import { examStates } from "./schema";
import { MonitorRefresh } from "./controls";

import { RoomPanel } from "./room-panel";
import { TeamOutlined } from "./room-icons";

const colors = {
  PRESENT: "bg-sky-500",
  WAITING: "bg-amber-500",
  IN_PROGRESS: "bg-indigo-600",
  COMPLETED: "bg-emerald-500",
  ABSENT: "bg-slate-400",
};

export async function RoomMonitor({ room }: { room: Room }) {
  const exams = await prisma.exam.findMany({
    where: { roomId: room.id },
    orderBy: [{ student: { fullName: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      status: true,
      isPassed: true,
      student: { select: { fullName: true, phoneNumber: true } },
      _count: {
        select: {
          examQuestions: { where: { selectedOptionId: { not: null } } },
        },
      },
    },
  });
  const closed = room.status === "CLOSED";
  const groups = (Object.keys(colors) as Array<keyof typeof colors>)
    .map((status) => ({
      status,
      label:
        closed && status === "PRESENT"
          ? "Chưa bắt đầu bài"
          : examStates[status],
      members: exams.filter(
        (exam) =>
          (closed && exam.status === "WAITING" ? "PRESENT" : exam.status) ===
          status,
      ),
    }))
    .filter((group) => !closed || group.members.length > 0);
  return (
    <RoomPanel
      title="Trạng thái thí sinh"
      secondary
      icon={<TeamOutlined />}
      context={
        <>
          <span>
            {exams.length}/{room.maxStudents} thí sinh
          </span>
          {!closed && <MonitorRefresh />}
        </>
      }
    >
      <div className="grid gap-5">
        {exams.length === 0 ? (
          <Empty description="Chưa có thí sinh trong phòng." />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="flex h-2 overflow-hidden rounded-full"
            >
              {groups.map(({ status, members }) => (
                <div
                  key={status}
                  className={colors[status]}
                  style={{ flexGrow: members.length }}
                />
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-4 sm:flex sm:justify-between">
              {groups.map(({ status, label, members }) => (
                <div key={status}>
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <span
                      className={`size-2.5 rounded-full ${colors[status]}`}
                    />
                    {label}
                  </dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">
                    {members.length}
                  </dd>
                </div>
              ))}
            </dl>
            <Collapse
              items={groups
                .filter((group) => group.members.length)
                .map(({ status, label, members }) => ({
                  key: status,
                  label: `${label} (${members.length})`,
                  children: (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {members.map((exam) => (
                        <li
                          key={String(exam.id)}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                        >
                          <span className="break-words">
                            {exam.student.fullName}
                            {exam.student.phoneNumber && (
                              <span className="block text-xs text-slate-500">
                                {exam.student.phoneNumber}
                              </span>
                            )}
                          </span>
                          {status === "IN_PROGRESS" && (
                            <span className="shrink-0 text-indigo-700">
                              {exam._count.examQuestions}/{room.questionCount}{" "}
                              câu
                            </span>
                          )}
                          {status === "COMPLETED" && exam.isPassed !== null && (
                            <Tag color={exam.isPassed ? "green" : "red"}>
                              {exam.isPassed ? "Đạt" : "Chưa đạt"}
                            </Tag>
                          )}
                        </li>
                      ))}
                    </ul>
                  ),
                }))}
            />
          </>
        )}
      </div>
    </RoomPanel>
  );
}
