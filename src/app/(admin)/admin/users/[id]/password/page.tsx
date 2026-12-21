import { AdminBackLink } from "@/modules/admin/back-link";
import { KeyOutlined } from "@/modules/admin/ant-icons";
import { ResetOtherPasswordForm } from "@/modules/users/reset-other-password-form";
import { accountForPasswordReset } from "@/modules/users/service";

export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/users/[id]/password">) {
  const account = await accountForPasswordReset((await params).id);

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href={`/admin/users/${account.id}/edit`} />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <KeyOutlined className="text-blue-700" aria-hidden="true" />
            Đặt lại mật khẩu
          </h1>
          <p className="mt-2 text-slate-600">
            {account.fullName} ({account.username})
          </p>
        </div>
      </header>
      <ResetOtherPasswordForm account={account} />
    </div>
  );
}
