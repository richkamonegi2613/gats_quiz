"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button, Card, Input, Select, Tag } from "antd";
import { SaveOutlined, UserOutlined } from "@ant-design/icons";
import { updateOwnProfile } from "./actions";

type Role = "ADMIN" | "OFFICER";

export function ProfileForm({
  initial,
}: {
  initial: {
    username: string;
    fullName: string;
    phoneNumber: string | null;
    role: Role;
    isActive: boolean;
  };
}) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [fullName, setFullName] = useState(initial.fullName),
    [phoneNumber, setPhoneNumber] = useState(initial.phoneNumber ?? ""),
    [role, setRole] = useState<Role>(initial.role),
    [pending, start] = useTransition();
  const canChangeRole = initial.role === "ADMIN";

  function roleDescription(value: Role) {
    return value === "ADMIN"
      ? "Toàn quyền quản trị và truy cập tất cả chức năng."
      : "Quản lý phòng do mình tạo, ghi danh thí sinh, theo dõi và xem kết quả.";
  }

  function save() {
    if (pending) return;
    start(async () => {
      const result = await updateOwnProfile({
        fullName,
        phoneNumber,
        role: canChangeRole ? role : initial.role,
      });
      if (!result.success) {
        notification.error({
          message: "Không thể cập nhật thông tin tài khoản",
          description: result.message,
        });
        return;
      }
      notification.success({ message: result.message });
      router.push("/admin/account");
      router.refresh();
    });
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <UserOutlined className="text-blue-700" aria-hidden="true" />
          Thông tin cá nhân và quyền truy cập
        </span>
      }
    >
      <form
        className="grid items-start gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (canChangeRole && role !== initial.role) {
            modal.confirm({
              title: "Xác nhận thay đổi quyền tài khoản?",
              content:
                role === "ADMIN"
                  ? "Tài khoản sẽ được cấp toàn quyền quản trị hệ thống."
                  : "Tài khoản sẽ chuyển sang vai trò Cán bộ và mất quyền quản lý tài khoản/câu hỏi.",
              okText: "Xác nhận thay đổi",
              cancelText: "Hủy",
              onOk: save,
            });
            return;
          }
          save();
        }}
      >
        <label className="grid gap-2 text-sm font-medium">
          <span>Tên đăng nhập</span>
          <Input value={initial.username} readOnly />
          <span className="font-normal text-slate-500">
            Tên đăng nhập không thể thay đổi sau khi tạo.
          </span>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          <span>Họ và tên</span>
          <Input
            required
            maxLength={200}
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          <span>Số điện thoại (không bắt buộc)</span>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            value={phoneNumber}
            onChange={(event) => setPhoneNumber(event.target.value)}
          />
        </label>
        {canChangeRole ? (
          <label className="grid gap-2 text-sm font-medium">
            <span>Vai trò</span>
            <Select<Role>
              aria-label="Vai trò"
              value={role}
              onChange={setRole}
              options={[
                { value: "OFFICER", label: "Cán bộ" },
                { value: "ADMIN", label: "Quản trị viên" },
              ]}
            />
            <span className="block text-xs font-normal text-slate-500">
              {roleDescription(role)}
            </span>
          </label>
        ) : (
          <div className="grid gap-2 text-sm font-medium">
            <span>Vai trò</span>
            <div className="flex items-center gap-2">
              <Tag color="blue">Cán bộ</Tag>
              <span className="text-xs font-normal text-slate-500">
                Chỉ quản trị viên mới có thể thay đổi vai trò.
              </span>
            </div>
          </div>
        )}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
          <Button
            htmlType="submit"
            type="primary"
            icon={<SaveOutlined />}
            loading={pending}
          >
            {pending ? "Đang lưu…" : "Lưu thay đổi"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
