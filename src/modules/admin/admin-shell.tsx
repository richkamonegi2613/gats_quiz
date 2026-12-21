"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  App as AntApp,
  Avatar,
  Breadcrumb,
  Button,
  ConfigProvider,
  Divider,
  Drawer,
  Layout,
  Menu,
  Popover,
  Space,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import {
  DownOutlined,
  KeyOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { LogoutButton } from "@/modules/auth/components/logout-button";
import { adminBreadcrumbs } from "./breadcrumbs";
import { icons } from "./icons";
import type { Section } from "./navigation";

type Item = { key: Section; title: string; href: string; group: string };

function Brand({ compact }: { compact: boolean }) {
  if (compact) return null;

  return (
    <div className="flex h-[72px] items-center justify-center border-b border-slate-200 px-4 text-center">
      <Typography.Text strong className="text-sm leading-5">
        Hệ thống thi sát hạch
      </Typography.Text>
    </div>
  );
}

function Sidebar({
  items,
  current,
  compact,
  close,
}: {
  items: Item[];
  current?: Item;
  compact: boolean;
  close?: () => void;
}) {
  const groupedItems = new Map<string, NonNullable<MenuProps["items"]>>();
  for (const item of items) {
    const Icon = icons[item.key];
    const menuItem: NonNullable<MenuProps["items"]>[number] = {
      key: item.key,
      icon: <Icon />,
      title: item.title,
      label: (
        <Link
          href={item.href}
          onClick={close}
          aria-current={current?.key === item.key ? "page" : undefined}
        >
          {item.title}
        </Link>
      ),
    };
    const group = groupedItems.get(item.group);
    if (group) group.push(menuItem);
    else groupedItems.set(item.group, [menuItem]);
  }
  const menuItems: MenuProps["items"] = Array.from(
    groupedItems,
    ([label, children]) => ({
      type: "group" as const,
      label,
      children,
    }),
  );

  return (
    <Menu
      aria-label="Điều hướng quản trị"
      mode="inline"
      inlineCollapsed={compact}
      selectedKeys={current ? [current.key] : []}
      items={menuItems}
      style={{
        borderInlineEnd: 0,
        padding: "12px 8px",
      }}
    />
  );
}

function Account({
  name,
  role,
  canChangePassword,
}: {
  name: string;
  role: string;
  canChangePassword: boolean;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      content={
        <div className="min-w-52">
          <Typography.Text strong>{name}</Typography.Text>
          <Typography.Text type="secondary" className="block text-xs">
            {role}
          </Typography.Text>
          <Divider className="my-3" />
          <Space direction="vertical" size="middle" className="w-full">
            <Link
              href="/admin/account"
              className="flex items-center gap-2 text-sm text-blue-700 hover:underline"
            >
              <UserOutlined aria-hidden="true" />
              Thông tin tài khoản
            </Link>
            {canChangePassword && (
              <Link
                href="/admin/account/password"
                className="flex items-center gap-2 text-sm text-blue-700 hover:underline"
              >
                <KeyOutlined aria-hidden="true" />
                Đổi mật khẩu
              </Link>
            )}
            <LogoutButton />
          </Space>
        </div>
      }
    >
      <Button
        type="text"
        aria-label={`Tài khoản ${name}, ${role}`}
        className="!h-auto !px-1 !py-1"
      >
        <Avatar className="bg-blue-100 font-semibold text-blue-800">
          {initials}
        </Avatar>
        <span className="hidden text-left sm:block">
          <Typography.Text strong className="block max-w-48 truncate text-sm">
            {name}
          </Typography.Text>
          <Typography.Text type="secondary" className="block text-xs">
            {role}
          </Typography.Text>
        </span>
        <DownOutlined className="text-xs" />
      </Button>
    </Popover>
  );
}

export function AdminShell({
  items,
  name,
  role,
  canChangePassword,
  children,
}: {
  items: Item[];
  name: string;
  role: string;
  canChangePassword: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAccountPage = /^\/admin\/(account|users)(\/|$)/.test(pathname);
  let contentWidth = "max-w-7xl";
  if (
    [
      "/admin/users",
      "/admin/questions",
      "/admin/rooms",
      "/admin/students",
      "/admin/question-categories",
    ].includes(pathname) ||
    /^\/admin\/rooms\/[^/]+\/students\/?$/.test(pathname)
  ) {
    contentWidth = "max-w-none";
  } else if (isAccountPage) {
    if (pathname.endsWith("/password") || pathname === "/admin/account/edit") {
      contentWidth = "max-w-2xl";
    } else {
      contentWidth = pathname === "/admin/account" ? "max-w-5xl" : "max-w-4xl";
    }
  } else if (pathname.startsWith("/admin/question-categories/")) {
    contentWidth = "max-w-2xl";
  }
  const current = items.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + "/"),
  );
  const crumbs = adminBreadcrumbs(pathname, current);
  const activeCrumb = crumbs[crumbs.length - 1];
  const breadcrumbItems = crumbs.map(({ title, href }, index) => ({
    key: href,
    title:
      index === crumbs.length - 1 ? (
        <span aria-current="page" title={title}>
          {title}
        </span>
      ) : (
        <Link href={href} title={title}>
          {title}
        </Link>
      ),
  }));
  const [compact, setCompact] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  function toggle() {
    if (window.matchMedia("(min-width: 768px)").matches)
      setCompact((value) => !value);
    else setMobileOpen(true);
  }
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#1d4ed8",
          borderRadius: 10,
          fontFamily: "var(--font-inter), sans-serif",
        },
      }}
    >
      <AntApp>
        <div className="flex min-h-dvh bg-slate-50 text-slate-900">
          <div className="hidden md:block">
            <Layout.Sider
              theme="light"
              width={256}
              collapsed={compact}
              collapsedWidth={72}
              className="h-dvh shrink-0 border-r border-slate-200"
              style={{
                position: "sticky",
                top: 0,
                height: "100dvh",
                overflowY: "auto",
              }}
            >
              <Brand compact={compact} />
              <Sidebar items={items} current={current} compact={compact} />
            </Layout.Sider>
          </div>
          <Drawer
            title="Hệ thống thi sát hạch"
            placement="left"
            size={280}
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            styles={{ body: { padding: 0 } }}
          >
            <Sidebar
              items={items}
              current={current}
              compact={false}
              close={() => setMobileOpen(false)}
            />
          </Drawer>
          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-10 flex h-18 items-center justify-between gap-2 border-b bg-white px-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <Button
                  type="text"
                  onClick={toggle}
                  aria-label="Thu gọn hoặc mở rộng menu"
                  icon={compact ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                />
                <nav aria-label="Đường dẫn" className="min-w-0">
                  <Breadcrumb
                    className="hidden sm:block"
                    items={breadcrumbItems}
                  />
                  <Breadcrumb
                    className="sm:hidden"
                    items={[
                      {
                        key: activeCrumb.href,
                        title: (
                          <span aria-current="page" title={activeCrumb.title}>
                            {activeCrumb.title}
                          </span>
                        ),
                      },
                    ]}
                  />
                </nav>
              </div>
              <Account
                name={name}
                role={role}
                canChangePassword={canChangePassword}
              />
            </header>
            <main className="px-5 py-8 sm:px-10 sm:py-10">
              <div className={`mx-auto w-full ${contentWidth}`}>{children}</div>
            </main>
          </div>
        </div>
      </AntApp>
    </ConfigProvider>
  );
}
