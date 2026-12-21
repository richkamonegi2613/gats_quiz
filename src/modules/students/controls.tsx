"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button, DatePicker, Form, Input } from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import viVN from "antd/es/date-picker/locale/vi_VN";
import type { Dayjs } from "dayjs";
import "dayjs/locale/vi";
import styles from "@/modules/rooms/room-detail.module.css";
import { phoneNumberSchema } from "@/modules/users/schema";
import { enrollStudent, removeEnrollment } from "./actions";

export function Reception({ room }: { room: string }) {
  const router = useRouter();
  const { notification } = App.useApp();
  const [pending, start] = useTransition();

  type Values = {
    citizenId: string;
    fullName: string;
    phoneNumber: string;
    dateOfBirth: Dayjs;
    gender: string;
    address: string;
  };
  const [form] = Form.useForm<Values>();

  function submit({ dateOfBirth, phoneNumber, ...fields }: Values) {
    if (pending) return;
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    data.set("phoneNumber", phoneNumber ?? "");
    data.set("dateOfBirth", dateOfBirth.format("YYYY-MM-DD"));
    start(async () => {
      try {
        const result = await enrollStudent(room, data);
        if (!result.success) {
          notification.error({
            message: "Không thể thêm thí sinh",
            description: result.error,
          });
          return;
        }
        form.resetFields();
        notification.success({ message: result.message });
        router.refresh();
      } catch {
        notification.error({
          message: "Không thể thêm thí sinh",
          description: "Vui lòng thử lại.",
        });
      }
    });
  }

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={submit}
      disabled={pending}
      validateMessages={{ required: "Vui lòng nhập ${label}." }}
    >
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Form.Item
          name="citizenId"
          label="CCCD"
          rules={[
            { required: true },
            {
              pattern: /^[0-9]{12}$/,
              message: "CCCD phải có đúng 12 chữ số.",
            },
          ]}
        >
          <Input inputMode="numeric" autoComplete="off" maxLength={12} />
        </Form.Item>
        <Form.Item
          name="fullName"
          label="Họ tên"
          rules={[{ required: true, whitespace: true }]}
        >
          <Input autoComplete="name" />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label="Số điện thoại (không bắt buộc)"
          rules={[
            {
              validator: (_, value) => {
                const parsed = phoneNumberSchema.safeParse(value ?? "");
                return parsed.success
                  ? Promise.resolve()
                  : Promise.reject(
                      new Error(
                        parsed.error.issues[0]?.message ??
                          "Số điện thoại không hợp lệ.",
                      ),
                    );
              },
            },
          ]}
        >
          <Input type="tel" autoComplete="tel" />
        </Form.Item>
        <Form.Item
          name="dateOfBirth"
          label="Ngày sinh"
          rules={[{ required: true }]}
        >
          <DatePicker
            locale={viVN}
            format="DD/MM/YYYY"
            placeholder="DD/MM/YYYY"
            style={{ width: "100%" }}
          />
        </Form.Item>
        <Form.Item
          name="gender"
          label="Giới tính"
          rules={[{ required: true, whitespace: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="address"
          label="Địa chỉ"
          className="sm:col-span-2"
          rules={[{ required: true, whitespace: true }]}
        >
          <Input autoComplete="street-address" />
        </Form.Item>
      </div>
      <div className={styles.actions}>
        <Button
          htmlType="submit"
          type="primary"
          icon={<UserAddOutlined />}
          loading={pending}
        >
          Thêm thí sinh
        </Button>
      </div>
    </Form>
  );
}

export function RemoveEnrollment({
  room,
  exam,
  name,
}: {
  room: string;
  exam: string;
  name: string;
}) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const [pending, setPending] = useState(false);

  function confirmRemoval() {
    modal.confirm({
      title: "Hủy ghi danh?",
      content: `Hủy ghi danh của ${name} trong phòng này?`,
      okText: "Hủy ghi danh",
      cancelText: "Quay lại",
      okButtonProps: { danger: true },
      onOk: async () => {
        setPending(true);
        try {
          const result = await removeEnrollment(room, exam);
          if (!result.success) {
            notification.error({
              message: "Không thể hủy ghi danh",
              description: result.error,
            });
            return;
          }
          notification.success({ message: result.message });
          router.refresh();
        } catch {
          notification.error({
            message: "Không thể hủy ghi danh",
            description: "Vui lòng thử lại.",
          });
        } finally {
          setPending(false);
        }
      },
    });
  }

  return (
    <Button danger loading={pending} onClick={confirmRemoval}>
      Hủy ghi danh
    </Button>
  );
}
