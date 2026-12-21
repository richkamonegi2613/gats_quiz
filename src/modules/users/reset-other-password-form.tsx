"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { App, Button, Card, Input } from "antd";
import { KeyOutlined } from "@ant-design/icons";
import { resetOtherAccountPassword, type AccountFeedback } from "./actions";
import { PasswordVisibilityButton } from "./password-visibility-button";
import type { accountForPasswordReset } from "./service";

type Account = Awaited<ReturnType<typeof accountForPasswordReset>>;

const initialState: AccountFeedback = { success: false, message: "" };

export function ResetOtherPasswordForm({ account }: { account: Account }) {
  const { notification } = App.useApp();
  const [visibleFields, setVisibleFields] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [feedback, action, pending] = useActionState(
    resetOtherAccountPassword.bind(null, account.id),
    initialState,
  );
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!feedback.message) return;
    if (!feedback.success) {
      notification.error({
        message: "Không thể đặt lại mật khẩu",
        description: feedback.message,
      });
      return;
    }

    form.current?.reset();
    notification.success({ message: feedback.message });
  }, [feedback, notification]);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <KeyOutlined className="text-blue-700" aria-hidden="true" />
          Xác minh và đặt mật khẩu mới
        </span>
      }
    >
      <form ref={form} action={action} className="grid items-start gap-5">
        <label className="grid gap-2 text-sm font-medium">
          <span>Mật khẩu hiện tại của bạn</span>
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
          <span>Mật khẩu mới cho {account.username}</span>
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
            Mật khẩu mới cần ít nhất 12 ký tự và không trùng mật khẩu của bạn.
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
            {pending ? "Đang đặt lại…" : "Đặt lại mật khẩu"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
