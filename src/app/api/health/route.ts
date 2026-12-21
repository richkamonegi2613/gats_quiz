import { access, constants } from "node:fs/promises";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { questionImageDirectory } from "@/modules/questions/image-storage";

export async function GET() {
  await connection();
  try {
    await Promise.all([
      prisma.$queryRaw`SELECT 1`,
      access(questionImageDirectory(), constants.W_OK | constants.X_OK),
    ]);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
