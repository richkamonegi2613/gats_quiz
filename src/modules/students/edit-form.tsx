"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button, Card, DatePicker, Form, Input } from "antd";
import { IdcardOutlined, SaveOutlined } from "@ant-design/icons";
import viVN from "antd/es/date-picker/locale/vi_VN";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { phoneNumberSchema } from "@/modules/users/schema";
import { updateStudent } from "./actions";
import type { studentForEdit } from "./service";

type Student = Awaited<ReturnType<typeof studentForEdit>>;
type Values = {
  citizenId: string;
  fullName: string;
  phoneNumber: string;
  dateOfBirth: Dayjs;
  gender: string;
  address: string;
};

export function StudentEditForm({ student }: { student: Student }) {
  const router = useRouter();
  const { notification } = App.useApp();
  const [pending, start] = useTransition();
  const [form] = Form.useForm<Values>();

  function submit({ dateOfBirth, ...fields }: Values) {
    if (pending) return;
    start(async () => {
      try {
        const result = await updateStudent(student.id, {
          ...fields,
          dateOfBirth: dateOfBirth.format("YYYY-MM-DD"),
        });
        if (!result.success) {
          notification.error({
            message: "Không thể cập nhật thí sinh",
            description: result.message,
          });
          return;
        }
        notification.success({ message: result.message });
        router.push("/admin/students");
        router.refresh();
      } catch {
        notification.error({
          message: "Không thể cập nhật thí sinh",
          description: "Vui lòng thử lại.",
        });
      }
    });
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <IdcardOutlined className="text-blue-700" aria-hidden="true" />
          Hồ sơ thí sinh
        </span>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          citizenId: student.citizenId,
          fullName: student.fullName,
          phoneNumber: student.phoneNumber ?? "",
          dateOfBirth: dayjs(student.dateOfBirth),
          gender: student.gender,
          address: student.address ?? "",
        }}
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
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
          <Button
            htmlType="submit"
            type="primary"
            icon={<SaveOutlined />}
            loading={pending}
          >
            Lưu thay đổi
          </Button>
        </div>
      </Form>
    </Card>
  );
}
