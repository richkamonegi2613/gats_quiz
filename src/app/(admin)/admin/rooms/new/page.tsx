import { manager } from "@/modules/rooms/service";
import { RoomForm } from "@/modules/rooms/room-form";
import { AdminBackLink } from "@/modules/admin/back-link";
export const instant = false;
export default async function Page() {
  await manager();
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href="/admin/rooms" />
      <RoomForm />
    </div>
  );
}
