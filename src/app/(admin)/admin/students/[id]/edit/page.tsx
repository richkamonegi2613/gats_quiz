import { AdminBackLink } from "@/modules/admin/back-link";
import { EditOutlined } from "@/modules/admin/ant-icons";
import { StudentEditForm } from "@/modules/students/edit-form";
import { studentForEdit } from "@/modules/students/service";

export const instant = false;

export default async function Page({
  params,
}: PageProps<"/admin/students/[id]/edit">) {
  const student = await studentForEdit((await params).id);

  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/students" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <EditOutlined className="text-blue-700" aria-hidden="true" />
          Chỉnh sửa thí sinh
        </h1>
      </header>
      <StudentEditForm student={student} />
    </div>
  );
}
