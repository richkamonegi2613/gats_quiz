"use client";

import { App, Button, Popconfirm } from "antd";
import { setQuestionStatus } from "./actions";

export function StatusButton({ id, active }: { id: string; active: boolean }) {
  const { message } = App.useApp();
  const action = active ? "Ngừng hoạt động" : "Kích hoạt";

  return (
    <Popconfirm
      title={action + " câu hỏi này?"}
      okText="Xác nhận"
      cancelText="Hủy"
      onConfirm={async () => {
        const result = await setQuestionStatus(id, !active);
        if (result.success) message.success(result.message);
        else message.error(result.message);
      }}
    >
      <Button>{action}</Button>
    </Popconfirm>
  );
}
