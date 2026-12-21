"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./home.module.css";

export default function CandidatePageShell({
  children,
}: {
  children?: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.brandEyebrow}>CỔNG THÍ SINH</span>
          <span className={styles.brandName}>HỆ THỐNG THI SÁT HẠCH</span>
        </div>
        {pathname !== "/lam-bai" && (
          <nav aria-label="Chức năng thí sinh" className={styles.headerActions}>
            <Link className={styles.headerAction} href="/tra-cuu-ket-qua">
              Tra cứu kết quả
            </Link>
            <Link className={styles.headerAction} href="/thi">
              Vào phòng thi
            </Link>
          </nav>
        )}
      </header>
      <div className={styles.pageContent}>{children}</div>
    </div>
  );
}
