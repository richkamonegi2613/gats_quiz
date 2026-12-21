import { Suspense } from "react";
import { connection } from "next/server";
import { Card, Skeleton } from "antd";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { requirePageUser } from "@/modules/auth/session";
import { hasPermission } from "@/modules/auth/permissions";
import { sections, type Section } from "@/modules/admin/navigation";
import { AdminShell } from "@/modules/admin/admin-shell";

export const instant = false;

function AdminLayoutSkeleton() {
  return (
    <div
      role="status"
      aria-label="Đang xác thực tài khoản"
      className="flex min-h-dvh bg-slate-50"
    >
      <aside className="hidden w-64 border-r border-slate-200 bg-white p-5 md:block">
        <Skeleton active paragraph={{ rows: 7 }} />
      </aside>
      <main className="min-w-0 flex-1 p-5 sm:p-10">
        <div className="mb-8 flex justify-between">
          <div className="w-40">
            <Skeleton active title paragraph={false} />
          </div>
          <Skeleton active avatar paragraph={false} title={false} />
        </div>
        <Card>
          <Skeleton active paragraph={{ rows: 5 }} />
        </Card>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AntdRegistry>
      <Suspense fallback={<AdminLayoutSkeleton />}>
        <AuthenticatedAdminLayout>{children}</AuthenticatedAdminLayout>
      </Suspense>
    </AntdRegistry>
  );
}

async function AuthenticatedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const user = await requirePageUser();
  const sidebarOrder: Section[] = [
    "rooms",
    "students",
    "questions",
    "questionCategories",
    "users",
    "account",
  ];
  const items = sidebarOrder
    .filter((key) => {
      const permission = sections[key].permission;
      return !permission || hasPermission(user, permission);
    })
    .map((key) => ({
      key,
      title: sections[key].title,
      href: sections[key].href,
      group: sections[key].group,
    }));
  return (
    <AdminShell
      items={items}
      name={user.fullName}
      role={user.role === "ADMIN" ? "Quản trị viên" : "Cán bộ"}
      canChangePassword={user.role === "ADMIN"}
    >
      {children}
    </AdminShell>
  );
}
