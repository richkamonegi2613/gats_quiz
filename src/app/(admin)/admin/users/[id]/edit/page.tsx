import { Button } from "antd";
import { EditOutlined, KeyOutlined } from "@/modules/admin/ant-icons";
import { AdminBackLink } from "@/modules/admin/back-link";
import { AccountForm } from "@/modules/users/account-form";
import { accountForEdit } from "@/modules/users/service";

export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/users/[id]/edit">) {
  const account = await accountForEdit((await params).id);

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/users" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <EditOutlined className="text-blue-700" aria-hidden="true" />
          Chỉnh sửa tài khoản
        </h1>
        <div className="flex flex-wrap gap-3">
          <Button
            href={`/admin/users/${account.id}/password`}
            icon={<KeyOutlined />}
          >
            Đặt lại mật khẩu
          </Button>
        </div>
      </header>
      <AccountForm account={account} />
    </div>
  );
}
