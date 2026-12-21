import { formatTime } from "@/modules/questions/schema";
import { listRooms, manager } from "@/modules/rooms/service";
import { RoomDashboard } from "@/modules/rooms/room-dashboard";
import { roomStates } from "@/modules/rooms/schema";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";
export const instant = false;
export default async function Page({
  searchParams,
}: PageProps<"/admin/rooms">) {
  const user = await manager(),
    params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "",
    status =
      typeof params.status === "string" &&
      Object.hasOwn(roomStates, params.status)
        ? (params.status as keyof typeof roomStates)
        : undefined;
  const requestedPage = parsePageNumber(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const { total, page, rows } = await listRooms(
    user,
    q,
    status,
    requestedPage,
    pageSize,
  );
  return (
    <RoomDashboard
      q={q}
      status={status ?? ""}
      pageSize={pageSize}
      page={page}
      total={total}
      searchParams={params}
      rows={rows.map((room, index) => ({
        id: String(room.id),
        number: (page - 1) * pageSize + index + 1,
        name: room.name,
        examName: room.examName,
        attendeeCount: room._count.exams,
        maxStudents: room.maxStudents,
        questionCount: room.questionCount,
        passingScore: room.passingScore,
        startAt: formatTime(room.startAt),
        endAt: formatTime(room.endAt),
        status: room.status,
      }))}
      emptyDescription={
        q || status ? "Không tìm thấy phòng phù hợp." : "Chưa có phòng thi."
      }
    />
  );
}
