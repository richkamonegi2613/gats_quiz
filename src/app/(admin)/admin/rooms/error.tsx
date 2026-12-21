"use client";

import { Alert, Button } from "antd";

export default function ErrorView({ retry }: { retry: () => void }) {
  return (
    <Alert
      type="error"
      showIcon
      title="Không thể tải dữ liệu phòng thi."
      action={<Button onClick={retry}>Thử lại</Button>}
    />
  );
}
