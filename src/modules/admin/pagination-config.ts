export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export function parsePageNumber(value: unknown) {
  const parsed = typeof value === "string" ? Number(value) : NaN;
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parsePageSize(value: unknown) {
  const parsed = typeof value === "string" ? Number(value) : NaN;
  return (
    PAGE_SIZE_OPTIONS.find((option) => option === parsed) ?? DEFAULT_PAGE_SIZE
  );
}
