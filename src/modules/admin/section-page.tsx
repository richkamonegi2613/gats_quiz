import { redirect } from "next/navigation";
import { requirePageUser } from "@/modules/auth/session";
import { hasPermission } from "@/modules/auth/permissions";
import { Card } from "@/components/ui/card";
import { sections, type Section } from "./navigation";
import { icons } from "./icons";

export async function SectionPage({ section }: { section: Section }) {
  const user = await requirePageUser();
  const { permission, title, description } = sections[section];
  if (permission && !hasPermission(user, permission)) redirect("/admin");
  const Icon = icons[section];
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {description}
      </p>
      <Card className="mt-8 items-center gap-3 px-5 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-700">
          <Icon size={26} />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-slate-500">
          Chức năng này sẽ được triển khai ở giai đoạn tiếp theo.
        </p>
      </Card>
    </>
  );
}
