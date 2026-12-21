import { Button, Card, Descriptions, Tag } from "antd";
import {
  EditOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from "@/modules/admin/ant-icons";
import { ownAccount } from "@/modules/users/service";

export const instant = false;

export default async function Page() {
  const account = await ownAccount();
  return (
    <Card
      title={
        <h1 className="flex items-center gap-2">
          <UserOutlined className="text-blue-700" aria-hidden="true" />
          Thông tin tài khoản
        </h1>
      }
      extra={
        <Button
          type="primary"
          href="/admin/account/edit"
          icon={<EditOutlined />}
        >
          Chỉnh sửa
        </Button>
      }
    >
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <UserOutlined className="text-blue-700" aria-hidden="true" />
            Thông tin cá nhân
          </h2>
          <Descriptions
            colon={false}
            column={1}
            items={[
              { key: "name", label: "Họ và tên", children: account.fullName },
              {
                key: "username",
                label: "Tên đăng nhập",
                children: account.username,
              },
              {
                key: "phone",
                label: "Số điện thoại",
                children: account.phoneNumber || "Chưa cập nhật",
              },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <SafetyCertificateOutlined
              className="text-blue-700"
              aria-hidden="true"
            />
            Quyền truy cập
          </h2>
          <Descriptions
            colon={false}
            column={1}
            items={[
              {
                key: "role",
                label: "Vai trò",
                children: account.role === "ADMIN" ? "Quản trị viên" : "Cán bộ",
              },
              {
                key: "active",
                label: "Trạng thái",
                children: (
                  <Tag color={account.isActive ? "green" : "default"}>
                    {account.isActive ? "Hoạt động" : "Đã khóa"}
                  </Tag>
                ),
              },
            ]}
          />
          {account.role === "ADMIN" && (
            <div className="mt-4">
              <Button href="/admin/account/password" icon={<KeyOutlined />}>
                Đổi mật khẩu
              </Button>
            </div>
          )}
        </section>
      </div>
    </Card>
  );
}
