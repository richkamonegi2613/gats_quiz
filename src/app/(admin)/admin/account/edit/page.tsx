import { AdminBackLink } from "@/modules/admin/back-link";
import { ProfileForm } from "@/modules/users/profile-form";
import { ownAccount } from "@/modules/users/service";

export const instant = false;

export default async function Page() {
  const account = await ownAccount();

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/account" />
      <ProfileForm initial={account} />
    </div>
  );
}
