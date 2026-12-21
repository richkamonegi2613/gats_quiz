"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { App, Button, Card, Input } from "antd";
import { KeyOutlined } from "@ant-design/icons";
import { changeOwnPassword, type AccountFeedback } from "./actions";
import { PasswordVisibilityButton } from "./password-visibility-button";

const initialState: AccountFeedback = { success: false, message: "" };

export function ChangePasswordForm() {
  const router = useRouter();
  const { notification } = App.useApp();
  const [visibleFields, setVisibleFields] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [feedback, action, pending] = useActionState(
    changeOwnPassword,
    initialState,
  );
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!feedback.message) return;
    if (!feedback.success) {
      notification.error({
        message: "Không thể đổi mật khẩu",
        description: feedback.message,
      });
      return;
    }

    notification.success({ message: feedback.message });
    form.current?.reset();
    const redirectToLogin = () => {
      router.replace("/login?passwordChanged=1");
      router.refresh();
    };
    void signOut({ redirect: false }).then(redirectToLogin, redirectToLogin);
  }, [feedback, notification, router]);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <KeyOutlined className="text-blue-700" aria-hidden="true" />
          Cập nhật mật khẩu
        </span>
      }
    >
      <form ref={form} action={action} className="grid items-start gap-5">
        <label className="grid gap-2 text-sm font-medium">
          <span>Mật khẩu hiện tại</span>
          <div className="relative">
            <Input
              name="currentPassword"
              type={visibleFields.currentPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={200}
              className="pr-10"
              required
            />
            <PasswordVisibilityButton
              label="mật khẩu hiện tại"
              visible={visibleFields.currentPassword}
              onClick={() =>
                setVisibleFields((current) => ({
                  ...current,
                  currentPassword: !current.currentPassword,
                }))
              }
            />
          </div>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          <span>Mật khẩu mới</span>
          <div className="relative">
            <Input
              name="newPassword"
              type={visibleFields.newPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={200}
              className="pr-10"
              required
            />
            <PasswordVisibilityButton
              label="mật khẩu mới"
              visible={visibleFields.newPassword}
              onClick={() =>
                setVisibleFields((current) => ({
                  ...current,
                  newPassword: !current.newPassword,
                }))
              }
            />
          </div>
          <span className="font-normal text-slate-500">
            Mật khẩu mới cần ít nhất 12 ký tự.
          </span>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          <span>Xác nhận mật khẩu mới</span>
          <div className="relative">
            <Input
              name="confirmPassword"
              type={visibleFields.confirmPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={200}
              className="pr-10"
              required
            />
            <PasswordVisibilityButton
              label="mật khẩu xác nhận"
              visible={visibleFields.confirmPassword}
              onClick={() =>
                setVisibleFields((current) => ({
                  ...current,
                  confirmPassword: !current.confirmPassword,
                }))
              }
            />
          </div>
        </label>
        <div className="flex justify-end border-t border-slate-200 pt-5">
          <Button
            htmlType="submit"
            type="primary"
            icon={<KeyOutlined />}
            loading={pending}
          >
            {pending ? "Đang cập nhật…" : "Đổi mật khẩu"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
