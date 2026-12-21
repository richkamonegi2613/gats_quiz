"use client";
import { useState } from "react";
import { Check, ImageOff } from "lucide-react";
import { letters, safeImage, type QuestionInput } from "./schema";

export function Picture({
  src,
  small = false,
}: {
  src: string | null;
  small?: boolean;
}) {
  const [failed, setFailed] = useState("");
  if (!src) return null;
  if (!safeImage(src) || failed === src)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
        <ImageOff size={15} />
        Ảnh không tải được
      </span>
    );
  // Arbitrary remote illustrations are fetched by the browser, without a server image proxy.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Ảnh minh họa"
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(src)}
      className={
        small
          ? "h-10 w-14 rounded object-contain"
          : "my-2 max-h-52 max-w-full rounded object-contain"
      }
    />
  );
}
export function Preview({ value }: { value: QuestionInput }) {
  const options = value.options.filter(
    (option) => option.content.trim() || option.imageUrl || option.isCorrect,
  );
  if (!value.content.trim() && !value.imageUrl && !options.length)
    return (
      <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        Chưa có nội dung để xem trước.
      </p>
    );

  return (
    <div className="space-y-4 break-words">
      <p className="font-medium whitespace-pre-wrap">
        {value.content || "Nội dung câu hỏi"}
      </p>
      <Picture src={value.imageUrl} />
      <ol className="space-y-2">
        {options.map((o) => (
          <li
            key={o.sortOrder}
            className={`flex gap-3 rounded-lg border p-3 ${o.isCorrect ? "border-emerald-300 bg-emerald-50" : ""}`}
          >
            <strong>{letters[o.sortOrder - 1]}.</strong>
            <div className="min-w-0">
              <p className="whitespace-pre-wrap">{o.content}</p>
              <Picture src={o.imageUrl} />
              {o.isCorrect && (
                <span className="flex items-center gap-1 text-xs text-emerald-700">
                  <Check size={14} />
                  Đáp án đúng
                </span>
              )}
              {o.isCorrect && o.explanation?.trim() && (
                <div className="mt-2 border-t pt-2">
                  <h3 className="font-semibold">Giải thích đáp án</h3>
                  <p className="whitespace-pre-wrap">{o.explanation}</p>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
