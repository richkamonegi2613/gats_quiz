"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Card, Form, Input, InputNumber, Switch } from "antd";
import { AppstoreOutlined, SaveOutlined } from "@ant-design/icons";
import { saveQuestionCategory } from "./actions";
import type { QuestionCategoryFeedback, QuestionCategoryInput } from "./schema";

export function QuestionCategoryForm({
  id = null,
  initial,
}: {
  id?: string | null;
  initial?: QuestionCategoryInput;
}) {
  const [form] = Form.useForm<QuestionCategoryInput>();
  const [feedback, report] = useState("");
  const [pending, start] = useTransition();

  function submit(values: QuestionCategoryInput) {
    if (pending) return;
    report("");
    start(async () => {
      const result: QuestionCategoryFeedback = await saveQuestionCategory(
        id,
        values,
      );
      report(result.message);
      form.setFields(
        Object.entries(result.fields ?? {}).map(([name, error]) => ({
          name: name as keyof QuestionCategoryInput,
          errors: [error],
        })),
      );
    });
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <AppstoreOutlined className="text-blue-700" aria-hidden="true" />
          Thông tin danh mục
        </span>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={
          initial ?? { name: "", description: "", sortOrder: 0, isActive: true }
        }
        onFinish={submit}
        disabled={pending}
      >
        <Form.Item
          name="name"
          label="Tên danh mục"
          rules={[
            { required: true, whitespace: true, message: "Nhập tên danh mục." },
          ]}
        >
          <Input maxLength={120} />
        </Form.Item>
        <Form.Item name="description" label="Mô tả danh mục (không bắt buộc)">
          <Input.TextArea rows={4} maxLength={2000} showCount />
        </Form.Item>
        <div className="grid gap-x-6 sm:grid-cols-2">
          <Form.Item
            name="sortOrder"
            label="Thứ tự hiển thị"
            rules={[
              {
                required: true,
                type: "integer",
                min: 0,
                max: 9999,
                message: "Nhập số nguyên từ 0 đến 9999.",
              },
            ]}
          >
            <InputNumber
              min={0}
              max={9999}
              step={1}
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="Đang hoạt động"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </div>
        {feedback && (
          <Alert className="mb-4" type="error" showIcon title={feedback} />
        )}
        <div className="flex justify-end border-t border-slate-200 pt-4">
          <Button
            type="primary"
            htmlType="submit"
            icon={<SaveOutlined />}
            loading={pending}
          >
            Lưu danh mục
          </Button>
        </div>
      </Form>
    </Card>
  );
}
