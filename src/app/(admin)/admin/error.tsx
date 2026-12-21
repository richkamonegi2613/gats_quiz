"use client";

import { Alert, Button, Result } from "antd";
import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Result
      status="error"
      title="Không thể tải trang quản trị"
      subTitle="Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
      extra={
        <Button type="primary" onClick={reset}>
          Thử tải lại
        </Button>
      }
    >
      {error.digest && (
        <Alert
          type="info"
          showIcon
          title={`Mã tham chiếu: ${error.digest}`}
          className="mx-auto max-w-xl text-left"
        />
      )}
    </Result>
  );
}
