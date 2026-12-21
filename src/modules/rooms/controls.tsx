"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { App, Button } from "antd";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { openRoom, closeRoomAction } from "./actions";
export function OpenRoom({ id }: { id: string }) {
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  function confirmOpen() {
    modal.confirm({
      title: "Mở phòng thi?",
      content: "Mở phòng thi và khóa chỉnh sửa cấu hình?",
      okText: "Mở phòng",
      cancelText: "Hủy",
      onOk: async () => {
        setPending(true);
        try {
          const result = await openRoom(id);
          if ("error" in result)
            notification.error({
              message: "Không thể mở phòng thi",
              description: result.error,
            });
          else notification.success({ message: result.success });
        } catch {
          notification.error({
            message: "Không thể mở phòng thi",
            description: "Vui lòng tải lại và thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  }

  return (
    <Button
      type="primary"
      icon={<CheckOutlined />}
      loading={pending}
      onClick={confirmOpen}
    >
      Mở phòng
    </Button>
  );
}

export function CloseRoom({ id }: { id: string }) {
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  function confirmClose() {
    modal.confirm({
      title: "Đóng phòng thi?",
      content: "Đóng phòng và chấm ngay các bài đang làm theo đáp án đã lưu?",
      okText: "Đóng phòng",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        setPending(true);
        try {
          const result = await closeRoomAction(id);
          if ("error" in result)
            notification.error({
              message: "Không thể đóng phòng",
              description: result.error,
            });
          else notification.success({ message: result.success });
        } catch {
          notification.error({
            message: "Không thể đóng phòng",
            description: "Vui lòng tải lại và thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  }

  return (
    <Button icon={<CloseOutlined />} loading={pending} onClick={confirmClose}>
      Đóng phòng
    </Button>
  );
}

export function MonitorRefresh() {
  const router = useRouter();
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible") router.refresh();
    }
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return <span className="text-xs">Tự cập nhật mỗi 15 giây</span>;
}
