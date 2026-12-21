import { readFile } from "node:fs/promises";
import path from "node:path";
import { isQuestionImageName } from "@/modules/questions/image-path";
import { questionImageDirectory } from "@/modules/questions/image-storage";

export async function GET(
  _request: Request,
  context: RouteContext<"/media/questions/[filename]">,
) {
  const { filename } = await context.params;
  if (!isQuestionImageName(filename))
    return new Response(null, { status: 404 });
  try {
    const image = await readFile(path.join(questionImageDirectory(), filename));
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return new Response(null, { status: 404 });
    throw error;
  }
}
