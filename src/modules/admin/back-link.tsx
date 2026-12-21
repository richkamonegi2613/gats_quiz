"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import Link from "next/link";
import type { ReactNode } from "react";

export function AdminBackLink({
  href,
  children = "Quay lại",
}: {
  href: string;
  children?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 justify-self-start text-sm text-[#526078] hover:text-[#1554ad]"
    >
      <ArrowLeftOutlined />
      {children}
    </Link>
  );
}
