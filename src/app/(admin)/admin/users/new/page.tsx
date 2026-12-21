import { AdminBackLink } from "@/modules/admin/back-link";
import { AccountForm } from "@/modules/users/account-form";
import { requireAccountManager } from "@/modules/users/service";

export const instant = false;

export default async function Page() {
  await requireAccountManager();

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/users" />
      <AccountForm />
    </div>
  );
}
