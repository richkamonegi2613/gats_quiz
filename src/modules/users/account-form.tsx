"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button, Card, Input, Checkbox, Select } from "antd";
import { SaveOutlined, UserOutlined } from "@ant-design/icons";
import { createAccount, updateAccount } from "./actions";
import type { accountForEdit } from "./service";

type Account = Awaited<ReturnType<typeof accountForEdit>>;
type Role = "ADMIN" | "OFFICER";

function roleDescription(role: Role) {
  return role === "ADMIN"
    ? "Toàn quyền quản trị hệ thống."
    : "Quản lý phòng do mình tạo, ghi danh thí sinh, theo dõi và xem kết quả.";
}

export function AccountForm({ account }: { account?: Account }) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [username, setUsername] = useState(account?.username ?? ""),
    [fullName, setFullName] = useState(account?.fullName ?? ""),
    [phoneNumber, setPhoneNumber] = useState(account?.phoneNumber ?? ""),
    [password, setPassword] = useState(""),
    [role, setRole] = useState<Role>(account?.role ?? "OFFICER"),
    [isActive, setIsActive] = useState(account?.isActive ?? true),
    [pending, start] = useTransition();

  const editing = Boolean(account);

  function save() {
    if (pending) return;
    start(async () => {
      const result = account
        ? await updateAccount(account.id, {
            fullName,
            phoneNumber,
            role,
            isActive,
          })
        : await createAccount({
            username,
            fullName,
            phoneNumber,
            password,
            role,
          });
      if (!result.success) {
        notification.error({
          message: "Không thể lưu tài khoản",
          description: result.message,
        });
        return;
      }
      notification.success({ message: result.message });
      router.push("/admin/users");
      router.refresh();
    });
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <UserOutlined className="text-blue-700" aria-hidden="true" />
          {editing ? "Thông tin tài khoản" : "Thông tin tài khoản mới"}
        </span>
      }
    >
      <form
        className="grid items-start gap-6 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const accessChanged =
            account && (account.role !== role || account.isActive !== isActive);
          if (!accessChanged) {
            save();
            return;
          }
          const statusChanged = account.isActive !== isActive;
          const roleChanged = account.role !== role;
          const confirmationDetails = [
            statusChanged
              ? isActive
                ? "Tài khoản sẽ được mở khóa và có thể truy cập hệ thống."
                : "Tài khoản sẽ bị khóa và không thể đăng nhập hệ thống."
              : "",
            roleChanged
              ? `Quyền truy cập sẽ đổi sang vai trò ${role === "ADMIN" ? "Quản trị viên" : "Cán bộ"}.`
              : "",
          ]
            .filter(Boolean)
            .join(" ");
          modal.confirm({
            title: statusChanged
              ? "Xác nhận thay đổi trạng thái tài khoản?"
              : "Xác nhận thay đổi quyền tài khoản?",
            content: confirmationDetails,
            okText: statusChanged
              ? isActive
                ? "Mở khóa tài khoản"
                : "Khóa tài khoản"
              : "Xác nhận thay đổi",
            cancelText: "Hủy",
            okButtonProps: {
              danger: Boolean(statusChanged && !isActive),
            },
            onOk: save,
          });
        }}
      >
        {account ? (
          <label className="grid gap-2 text-sm font-medium">
            <span>Tên đăng nhập</span>
            <Input value={account.username} readOnly />
            <span className="block font-normal text-slate-500">
              Tên đăng nhập không thể thay đổi sau khi tạo.
            </span>
          </label>
        ) : (
          <label className="grid gap-2 text-sm font-medium">
            <span>Tên đăng nhập</span>
            <Input
              required
              minLength={3}
              maxLength={128}
              pattern="[-A-Za-z0-9._]+"
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
        )}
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
          <span className="block text-xs font-normal text-slate-500">
            {role === "ADMIN"
              ? "Quyền được cấp: quản lý tài khoản, câu hỏi, danh mục, phòng thi, thí sinh và giám sát thi."
              : "Quyền được cấp: quản lý phòng do mình tạo, ghi danh thí sinh, quét CCCD và giám sát thi."}
          </span>
        </label>
        {account ? (
          <Checkbox
            className="self-center"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          >
            Tài khoản đang hoạt động
          </Checkbox>
        ) : (
          <label className="grid gap-2 text-sm font-medium">
            <span>Mật khẩu (ít nhất 12 ký tự)</span>
            <Input.Password
              required
              minLength={12}
              maxLength={200}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        )}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 sm:col-span-2">
          <Button
            htmlType="submit"
            type="primary"
            icon={<SaveOutlined />}
            loading={pending}
          >
            {pending ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Tạo tài khoản"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
