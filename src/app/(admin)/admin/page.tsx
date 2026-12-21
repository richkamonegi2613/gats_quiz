import { redirect } from "next/navigation";
import { hasPermission } from "@/modules/auth/permissions";
import { requirePageUser } from "@/modules/auth/session";
import { sections, type Section } from "@/modules/admin/navigation";

export const instant = false;

export default async function Page() {
  const user = await requirePageUser();
  const firstSection = (Object.keys(sections) as Section[]).find((key) => {
    const permission = sections[key].permission;
    return !permission || hasPermission(user, permission);
  });

  if (!firstSection) redirect("/login");
  redirect(sections[firstSection].href);
}
