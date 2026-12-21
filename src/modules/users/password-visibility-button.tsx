"use client";

import { Eye, EyeOff } from "lucide-react";

export function PasswordVisibilityButton({
  label,
  visible,
  onClick,
}: {
  label: string;
  visible: boolean;
  onClick: () => void;
}) {
  const action = visible ? "Ẩn" : "Hiện";

  return (
    <button
      type="button"
      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      aria-label={`${action} ${label}`}
      aria-pressed={visible}
      onClick={onClick}
    >
      {visible ? (
        <EyeOff size={16} aria-hidden="true" />
      ) : (
        <Eye size={16} aria-hidden="true" />
      )}
    </button>
  );
}
