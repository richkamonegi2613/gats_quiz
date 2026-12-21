import writeExcelFile, { type Row } from "write-excel-file/node";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/modules/auth/session";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { roomId, syncRoomStatuses } from "@/modules/rooms/service";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export async function GET(
  _request: Request,
  context: RouteContext<"/api/admin/rooms/[id]/results">,
) {
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "Vui lòng đăng nhập để tiếp tục." },
      { status: 401 },
    );
  if (!hasPermission(user, Permission.MANAGE_ROOMS))
    return Response.json(
      { error: "Bạn không có quyền xuất kết quả thi." },
      { status: 403 },
    );

  const id = roomId((await context.params).id);
  if (!id)
    return Response.json({ error: "Phòng thi không hợp lệ." }, { status: 400 });

  const roomWhere = {
    id,
    deletedAt: null,
    ...(user.role === "ADMIN" ? {} : { createdBy: BigInt(user.id) }),
  };
  const room = await prisma.$transaction(
    async (tx) => {
      await syncRoomStatuses(tx, roomWhere);
      return tx.room.findFirst({
        where: roomWhere,
        select: {
          id: true,
          name: true,
          status: true,
          startAt: true,
          questionCount: true,
          exams: {
            orderBy: [{ student: { fullName: "asc" } }, { id: "asc" }],
            select: {
              status: true,
              startedAt: true,
              submittedAt: true,
              correctCount: true,
              isPassed: true,
              student: {
                select: {
                  citizenId: true,
                  fullName: true,
                  phoneNumber: true,
                  address: true,
                },
              },
            },
          },
        },
      });
    },
    { isolationLevel: "ReadCommitted" },
  );

  if (!room)
    return Response.json(
      { error: "Phòng thi không tồn tại." },
      { status: 404 },
    );
  if (room.status !== "CLOSED")
    return Response.json(
      { error: "Chỉ có thể xuất kết quả khi phòng thi đã kết thúc." },
      { status: 409 },
    );

  const headers = [
    "STT",
    "CCCD",
    "Họ và tên",
    "Số điện thoại",
    "Địa chỉ",
    "Phòng thi",
    "Ngày thi",
    "Số câu đúng",
    "Số câu sai",
    "Kết quả",
  ];
  const rows: Row[] = [
    headers.map((value) => ({
      value,
      fontWeight: "bold",
      textColor: "#FFFFFF",
      backgroundColor: "#23538C",
      align: "center",
      alignVertical: "center",
      height: 24,
    })),
    ...room.exams.map((exam, index) => {
      let correctCount: number | "" = "";
      let wrongCount: number | "" = "";
      let result: string;
      if (
        exam.status === "COMPLETED" &&
        exam.correctCount !== null &&
        exam.isPassed !== null
      ) {
        correctCount = exam.correctCount;
        wrongCount = room.questionCount - exam.correctCount;
        result = exam.isPassed ? "Đạt" : "Không đạt";
      } else {
        result = exam.status === "ABSENT" ? "Vắng mặt" : "Chưa có kết quả";
      }
      return [
        index + 1,
        exam.student.citizenId,
        exam.student.fullName,
        exam.student.phoneNumber ?? "",
        exam.student.address ?? "",
        room.name,
        dateFormatter.format(
          exam.submittedAt ?? exam.startedAt ?? room.startAt,
        ),
        correctCount,
        wrongCount,
        result,
      ];
    }),
  ];
  const workbook = await writeExcelFile(rows, {
    sheet: "Kết quả thi",
    stickyRowsCount: 1,
    autoFilter: {
      from: { row: 1, column: 1 },
      to: { row: rows.length, column: headers.length },
    },
    columns: [
      { width: 8 },
      { width: 18 },
      { width: 28 },
      { width: 18 },
      { width: 36 },
      { width: 22 },
      { width: 16 },
      { width: 14 },
      { width: 14 },
      { width: 18 },
    ],
  });
  const bytes = new Uint8Array(await workbook.toBuffer());
  return new Response(bytes, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="Ket-qua-thi-phong-${room.id}.xlsx"`,
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
