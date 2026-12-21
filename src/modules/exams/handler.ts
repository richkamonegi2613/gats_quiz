import { roomId } from "@/modules/rooms/service";
import { paper, PaperError } from "./paper";

function response(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Server-Time": String(Date.now()),
    },
  });
}
export async function handlePaper(
  request: Request,
  raw: string,
  kind: "start" | "read" | "answer" | "submit",
) {
  try {
    const id = roomId(raw);
    if (!id) throw new PaperError("Mã lượt thi không hợp lệ.", 400);
    const token = request.headers
      .get("authorization")
      ?.match(/^Bearer ([\w-]{43})$/i)?.[1];
    if (!token) throw new PaperError("Thiếu mã truy cập lượt thi.", 401);
    if (kind === "start") {
      const data = await request.json().catch(() => null);
      if (
        typeof data?.citizenId !== "string" ||
        !/^\d{12}$/.test(data.citizenId)
      )
        throw new PaperError("Nhập đúng 12 số CCCD.", 400);
      return response(
        await paper(id, { kind, token, citizenId: data.citizenId }),
      );
    }
    if (kind === "answer") {
      const data = await request.json().catch(() => null);
      if (
        !roomId(data?.questionId) ||
        (data.optionId !== null && !roomId(data.optionId))
      )
        throw new PaperError("Câu hỏi hoặc đáp án không hợp lệ.", 400);
      return response(
        await paper(id, {
          kind,
          token,
          questionId: data.questionId,
          optionId: data.optionId,
        }),
      );
    }
    return response(await paper(id, { kind, token }));
  } catch (error) {
    if (error instanceof PaperError)
      return response({ message: error.message }, error.status);
    return response(
      { message: "Không thể tải đề thi. Vui lòng thử lại." },
      500,
    );
  }
}

export async function identifyCandidate(request: Request) {
  try {
    const data = await request.json().catch(() => null);
    if (typeof data?.citizenId !== "string" || !/^\d{12}$/.test(data.citizenId))
      throw new PaperError("Nhập đúng 12 số CCCD.", 400);
    const room = roomId(data.roomId);
    if (data.roomId != null && !room)
      throw new PaperError("Mã phòng không hợp lệ.", 400);
    return response(
      await paper(null, {
        kind: "identify",
        citizenId: data.citizenId,
        roomId: room ?? undefined,
      }),
    );
  } catch (error) {
    if (error instanceof PaperError)
      return response({ message: error.message }, error.status);
    return response(
      { message: "Không thể xác thực thông tin. Vui lòng thử lại." },
      500,
    );
  }
}
