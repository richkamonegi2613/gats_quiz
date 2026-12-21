export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { syncAllRoomStatuses } = await import("@/modules/rooms/service");
  const sync = () => {
    void syncAllRoomStatuses().catch((error: unknown) => {
      console.error("Failed to sync room statuses", error);
    });
  };

  sync();
  const timer = setInterval(sync, 15_000);
  timer.unref();
}
