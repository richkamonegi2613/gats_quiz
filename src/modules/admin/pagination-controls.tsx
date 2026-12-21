"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { PAGE_SIZE_OPTIONS } from "./pagination-config";

type SearchParams = Record<string, string | string[] | undefined>;

function hrefFor(
  basePath: string,
  searchParams: SearchParams,
  page: number,
  pageSize: number,
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || key === "pageSize" || key === "notice") continue;
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value))
      for (const item of value) query.append(key, item);
  }
  query.set("page", String(page));
  query.set("pageSize", String(pageSize));
  return `${basePath}?${query.toString()}`;
}

export function PaginationControls({
  basePath,
  searchParams,
  page,
  pages,
  pageSize,
}: {
  basePath: string;
  searchParams: SearchParams;
  page: number;
  pages: number;
  pageSize: number;
}) {
  const router = useRouter();
  const visibleCount = Math.min(5, pages);
  const firstPage = Math.max(1, Math.min(page - 2, pages - visibleCount + 1));
  const visiblePages = Array.from(
    { length: visibleCount },
    (_, index) => firstPage + index,
  );
  const navigate = (nextPage: number, nextPageSize = pageSize) => {
    router.push(hrefFor(basePath, searchParams, nextPage, nextPageSize), {
      scroll: false,
    });
  };

  return (
    <nav
      aria-label="Phân trang"
      className="flex flex-wrap items-center justify-between gap-4 rounded-b-lg border-t bg-slate-50/80 px-4 py-3"
    >
      <label className="flex items-center gap-3 text-sm text-slate-600">
        <select
          aria-label="Số dòng mỗi trang"
          className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-slate-900"
          value={pageSize}
          onChange={(event) => navigate(1, Number(event.currentTarget.value))}
        >
          {PAGE_SIZE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        dòng / trang
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => navigate(page - 1)}
          className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-white disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <ChevronLeft size={18} />
        </button>
        {visiblePages.map((number) => (
          <button
            key={number}
            type="button"
            aria-label={`Trang ${number}`}
            aria-current={page === number ? "page" : undefined}
            onClick={() => navigate(number)}
            className={`grid size-10 place-items-center rounded-lg text-sm font-medium ${page === number ? "bg-blue-600 text-white" : "text-slate-800 hover:bg-white"}`}
          >
            {number}
          </button>
        ))}
        <button
          type="button"
          aria-label="Trang sau"
          disabled={page >= pages}
          onClick={() => navigate(page + 1)}
          className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-white disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  );
}
