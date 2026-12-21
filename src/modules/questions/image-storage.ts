import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { questionImagePrefix, maxImageBytes } from "./image-path";

export function questionImageDirectory() {
  return path.resolve(
    /*turbopackIgnore: true*/
    process.env.QUESTION_IMAGE_DIR || ".data/question-images",
  );
}

export async function storeQuestionImage(file: File) {
  if (!file.size || file.size > maxImageBytes)
    throw new RangeError("Chọn ảnh có dung lượng tối đa 4 MB.");

  const buffer = Buffer.from(await file.arrayBuffer());
  let image: Buffer;
  try {
    const pipeline = sharp(buffer, { limitInputPixels: 32_000_000 });
    const { format } = await pipeline.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error();
    image = await pipeline.rotate().webp({ quality: 90 }).toBuffer();
  } catch {
    throw new RangeError(
      "Chọn ảnh JPEG, PNG hoặc WebP hợp lệ, tối đa 32 megapixel.",
    );
  }

  const filename = createHash("sha256").update(image).digest("hex") + ".webp";
  const directory = questionImageDirectory();
  await mkdir(directory, { recursive: true });
  const temp = path.join(directory, randomUUID() + ".tmp");
  try {
    await writeFile(temp, image, { flag: "wx" });
    await rename(temp, path.join(directory, filename));
  } finally {
    await rm(temp, { force: true });
  }
  return questionImagePrefix + filename;
}
