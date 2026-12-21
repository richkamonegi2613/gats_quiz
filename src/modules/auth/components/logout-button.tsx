"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { LogoutOutlined } from "@ant-design/icons";
import { Button } from "antd";

export function LogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogout() {
    setIsSubmitting(true);

    try {
      await signOut({ redirect: false });
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Button
      icon={<LogoutOutlined />}
      loading={isSubmitting}
      block
      onClick={handleLogout}
    >
      Đăng xuất
    </Button>
  );
}
