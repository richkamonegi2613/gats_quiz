"use client";

import { App, Button } from "antd";
import { useState } from "react";
import { FileExcelOutlined } from "./room-icons";

export function ExportRoomResults({ id }: { id: string }) {
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  function confirmExport() {
    modal.confirm({
      title: "Xuất kết quả thi?",
      content:
        "Tải danh sách thí sinh và kết quả thi của phòng này về máy dưới dạng Excel?",
      okText: "Xuất file",
      cancelText: "Hủy",
      onOk: async () => {
        setPending(true);
        try {
          const response = await fetch(`/api/admin/rooms/${id}/results`);
          if (!response.ok) {
            const result = (await response.json()) as { error?: string };
            throw new Error(result.error ?? "Không thể xuất file kết quả thi.");
          }

          const file = await response.blob();
          const url = URL.createObjectURL(file);
          const link = document.createElement("a");
          link.href = url;
          link.download = `Ket-qua-thi-phong-${id}.xlsx`;
          link.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          notification.success({ message: "Đã tải file kết quả thi." });
        } catch (error) {
          notification.error({
            message: "Không thể xuất kết quả thi",
            description:
              error instanceof Error
                ? error.message
                : "Vui lòng tải lại và thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  }

  return (
    <Button
      icon={<FileExcelOutlined />}
      loading={pending}
      onClick={confirmExport}
    >
      Xuất file
    </Button>
  );
}
