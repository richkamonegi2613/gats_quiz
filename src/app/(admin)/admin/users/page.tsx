import { AccountOverview } from "@/modules/users/account-overview";
import { listAccounts } from "@/modules/users/service";
import {
  parsePageNumber,
  parsePageSize,
} from "@/modules/admin/pagination-config";

export const instant = false;

export default async function Page({
  searchParams,
}: PageProps<"/admin/users">) {
  const params = await searchParams;
  const requestedPage = parsePageNumber(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const { accounts, currentUserId, total, page } = await listAccounts(
    requestedPage,
    pageSize,
  );
  return (
    <AccountOverview
      accounts={accounts}
      currentUserId={currentUserId}
      total={total}
      page={page}
      pageSize={pageSize}
    />
  );
}
