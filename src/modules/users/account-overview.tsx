"use client";

import {
  App,
  Button,
  Dropdown,
  Card,
  Empty,
  Table,
  Tag,
  type MenuProps,
  type TableColumnsType,
} from "antd";
import viVN from "antd/locale/vi_VN";
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  PlusOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import { PAGE_SIZE_OPTIONS } from "@/modules/admin/pagination-config";
import type { listAccounts } from "./service";
import { deleteAccount } from "./actions";

type AccountList = Awaited<ReturnType<typeof listAccounts>>;

export function AccountOverview({
  accounts,
  currentUserId,
  total,
  page,
  pageSize,
}: Pick<AccountList, "accounts" | "currentUserId" | "total" | "page"> & {
  pageSize: number;
}) {
  const router = useRouter();
  const { modal, notification } = App.useApp();

  function confirmDelete(account: AccountList["accounts"][number]) {
    modal.confirm({
      title: `Xóa tài khoản “${account.fullName}”?`,
      content:
        "Tài khoản sẽ bị khóa và không thể đăng nhập hoặc xuất hiện trong danh sách.",
      okText: "Xóa",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        const result = await deleteAccount(account.id);
        if (!result.success) {
          notification.error({
            message: "Không thể xóa tài khoản",
            description: result.message,
          });
          return;
        }
        notification.success({ message: result.message });
        router.refresh();
      },
    });
  }

  const columns: TableColumnsType<AccountList["accounts"][number]> = [
    { title: "Họ và tên", dataIndex: "fullName" },
    { title: "Tên đăng nhập", dataIndex: "username" },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      render: (phone: string | null) => phone || "—",
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      render: (role: string) => (role === "ADMIN" ? "Quản trị viên" : "Cán bộ"),
    },
    {
      title: "Trạng thái",
      dataIndex: "isActive",
      render: (active: boolean) => (
        <Tag color={active ? "green" : "default"}>
          {active ? "Hoạt động" : "Đã khóa"}
        </Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 84,
      align: "center",
      fixed: "right",
      render: (_, account) => {
        const editHref =
          account.id === currentUserId
            ? "/admin/account/edit"
            : `/admin/users/${account.id}/edit`;
        const items: MenuProps["items"] = [
          {
            key: "edit",
            label: "Chỉnh sửa",
            icon: <EditOutlined />,
          },
          ...(account.id !== currentUserId
            ? [
                {
                  key: "delete",
                  label: "Xóa",
                  icon: <DeleteOutlined />,
                  danger: true,
                },
              ]
            : []),
        ];
        return (
          <Dropdown
            trigger={["click"]}
            placement="bottomRight"
            menu={{
              items,
              onClick: ({ key }) => {
                if (key === "edit") router.push(editHref);
                if (key === "delete") confirmDelete(account);
              },
            }}
          >
            <Button
              type="text"
              aria-label={`Thao tác với tài khoản ${account.fullName}`}
              icon={<EllipsisOutlined />}
            />
          </Dropdown>
        );
      },
    },
  ];
  return (
    <div className="min-w-0">
      <Card
        title={
          <h1 className="flex items-center gap-2">
            <TeamOutlined className="text-blue-700" aria-hidden="true" />
            Danh sách tài khoản
          </h1>
        }
        extra={
          <Button
            type="primary"
            href="/admin/users/new"
            icon={<PlusOutlined />}
          >
            Tạo tài khoản
          </Button>
        }
        styles={{ body: { padding: 0 } }}
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={accounts}
          scroll={{ x: 840 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có tài khoản."
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: [...PAGE_SIZE_OPTIONS],
            locale: viVN.Pagination,
            showTotal: (count) => `${count} tài khoản`,
            onChange: (next, size) =>
              router.push(
                `/admin/users?page=${size === pageSize ? next : 1}&pageSize=${size}`,
                { scroll: false },
              ),
          }}
        />
      </Card>
    </div>
  );
}
