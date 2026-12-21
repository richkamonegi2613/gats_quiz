import { Tag } from "antd";
import { roomStates } from "./schema";

const colors = {
  DRAFT: "gold",
  OPEN: "blue",
  IN_PROGRESS: "processing",
  CLOSED: "default",
};

export function RoomStatusTag({ status }: { status: keyof typeof roomStates }) {
  return <Tag color={colors[status]}>{roomStates[status]}</Tag>;
}
