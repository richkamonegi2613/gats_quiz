"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { App, Button } from "antd";
import { deleteQuestionCategory } from "@/modules/question-categories/actions";
import { deleteQuestion } from "./actions";

export function DeleteButton({
  id,
  kind,
  name,
}: {
  id: string;
  kind: "question" | "category";
  name: string;
}) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);
  const label = kind === "question" ? "câu hỏi" : "danh mục";

  function confirmDelete() {
    modal.confirm({
      title: `Xóa ${label} “${name}”?`,
      content: `${label} sẽ được xóa khỏi danh sách quản trị. Bạn có muốn tiếp tục?`,
      okText: "Xóa",
      cancelText: "Giữ lại",
      okButtonProps: { danger: true, loading: pending },
      onOk: async () => {
        setPending(true);
        try {
          const error =
            kind === "question"
              ? await deleteQuestion(id)
              : await deleteQuestionCategory(id);
          if (error) {
            notification.error({
              message: `Không thể xóa ${label}`,
              description: error,
            });
            return;
          }
          const url = new URL(window.location.href);
          url.searchParams.set("notice", "deleted");
          router.replace(url.pathname + url.search, { scroll: false });
        } finally {
          setPending(false);
        }
      },
    });
  }

  return (
    <>
      <Button
        danger
        type="primary"
        disabled={pending}
        onClick={confirmDelete}
      >
        {pending ? "Đang xóa..." : "Xóa " + label}
      </Button>
    </>
  );
}
