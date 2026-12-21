import { redirect } from "next/navigation";
import { detail } from "@/modules/rooms/service";
import { localInput } from "@/modules/rooms/schema";
import { RoomForm } from "@/modules/rooms/room-form";
import { AdminBackLink } from "@/modules/admin/back-link";
export const instant = false;
export default async function Page({
  params,
}: PageProps<"/admin/rooms/[id]/edit">) {
  const { room: r } = await detail((await params).id);
  if (r.status !== "DRAFT") redirect(`/admin/rooms/${r.id}`);
  return (
    <div className="grid gap-6 lg:gap-8">
      <AdminBackLink href={`/admin/rooms/${r.id}`} />
      <RoomForm
        key={String(r.id)}
        room={{
          id: String(r.id),
          version: r.updatedAt.toISOString(),
          name: r.name,
          examName: r.examName,
          maxStudents: r.maxStudents,
          questionCount: r.questionCount,
          passingScore: r.passingScore,
          startAt: localInput(r.startAt),
          endAt: localInput(r.endAt),
        }}
      />
    </div>
  );
}
