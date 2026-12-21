import { AdminBackLink } from "@/modules/admin/back-link";
import { ChangePasswordForm } from "@/modules/users/change-password-form";
import { requireAccountManager } from "@/modules/users/service";

export const instant = false;

export default async function Page() {
  await requireAccountManager();

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/account" />
      <ChangePasswordForm />
    </div>
  );
}
