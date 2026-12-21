import type { ReactNode } from "react";

export default function ExamLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontFamily: "var(--font-inter), sans-serif" }}>{children}</div>
  );
}
