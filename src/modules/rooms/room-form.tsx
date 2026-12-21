"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Tag,
} from "antd";
import {
  CalendarOutlined,
  SettingOutlined,
  HomeOutlined,
  EditOutlined,
} from "@ant-design/icons";
import viVN from "antd/es/date-picker/locale/vi_VN";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";
import { formSchema } from "./schema";
import { saveRoom } from "./actions";

type RoomFormValues = {
  name: string;
  examName: string;
  maxStudents: number;
  questionCount: number;
  passingScore: number;
  startAt: Dayjs;
  endAt: Dayjs;
};

const numericFields = [
  { name: "maxStudents", label: "Sức chứa tối đa", unit: "thí sinh", max: 50 },
  { name: "questionCount", label: "Số câu hỏi", unit: "câu" },
  { name: "passingScore", label: "Điểm đạt", unit: "câu đúng" },
];

type EditableRoom = Omit<RoomFormValues, "startAt" | "endAt"> & {
  id: string;
  version: string;
  startAt: string;
  endAt: string;
};

export function RoomForm({ room }: { room?: EditableRoom }) {
  const [version, setVersion] = useState(room?.version ?? null);
  const router = useRouter();
  const [form] = Form.useForm<RoomFormValues>();
  const { notification } = App.useApp();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit({ startAt, endAt, ...fields }: RoomFormValues) {
    const values = {
      ...fields,
      startAt: startAt.format("YYYY-MM-DDTHH:mm"),
      endAt: endAt.format("YYYY-MM-DDTHH:mm"),
    };
    const result = formSchema.safeParse(values);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => ({
        name: issue.path[0] as keyof RoomFormValues,
        errors: [issue.message],
      }));
      form.setFields(fields);
      form.scrollToField(fields[0].name, { focus: true });
      return;
    }
    const data = new FormData();
    for (const [key, value] of Object.entries(values))
      data.set(key, String(value));
    setError("");
    startTransition(async () => {
      const saved = await saveRoom(room?.id ?? null, version, data);
      if ("error" in saved) {
        setError(saved.error);
        return;
      }
      if (room) {
        setVersion(saved.version);
        form.setFieldsValue({
          name: result.data.name,
          examName: result.data.examName,
        });
        notification.success({
          message: `Đã cập nhật phòng thi “${result.data.name}”.`,
        });
        return;
      }
      notification.success({
        message: `Đã tạo phòng thi “${result.data.name}”.`,
      });
      router.push("/admin/rooms");
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      {!room && (
        <header className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">
            Tạo phòng thi
          </h1>
          <Tag>Bản nháp</Tag>
        </header>
      )}
      <Form
        form={form}
        layout="vertical"
        size="large"
        onFinish={submit}
        disabled={pending}
        scrollToFirstError={{ focus: true }}
        validateMessages={{ required: "Vui lòng nhập ${label}." }}
        onValuesChange={() => setError("")}
        initialValues={
          room
            ? {
                ...room,
                startAt: dayjs(room.startAt),
                endAt: dayjs(room.endAt),
              }
            : { maxStudents: 50, questionCount: 30, passingScore: 27 }
        }
      >
        <Card
          styles={{ body: { padding: 0 } }}
          extra={room ? <Tag>Bản nháp</Tag> : undefined}
          title={
            room ? (
              <h1 className="flex items-center gap-2 text-xl font-semibold">
                <EditOutlined className="text-blue-700" aria-hidden="true" />
                Chỉnh sửa phòng thi
              </h1>
            ) : (
              <span>
                <HomeOutlined className="mr-2 text-blue-700" />
                Thông tin phòng thi
              </span>
            )
          }
        >
          <div className="grid gap-x-8 gap-y-6 p-5 sm:grid-cols-2 sm:p-8">
            <Form.Item
              style={{ marginBottom: 0 }}
              name="name"
              label="Tên phòng"
              rules={[{ required: true, whitespace: true }]}
            >
              <Input placeholder="Ví dụ: Phòng A01" />
            </Form.Item>
            <Form.Item
              style={{ marginBottom: 0 }}
              name="examName"
              label="Tên kỳ thi"
              rules={[{ required: true, whitespace: true }]}
            >
              <Input placeholder="Nhập tên kỳ thi" />
            </Form.Item>
          </div>
          <section className="border-t border-slate-200 p-5 sm:p-8">
            <h2 className="mb-5 flex items-center gap-3 text-base font-semibold">
              <SettingOutlined className="text-blue-700" />
              Cấu hình phòng thi
            </h2>
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
              {numericFields.map((field) => (
                <Form.Item
                  style={{ marginBottom: 0 }}
                  key={field.name}
                  name={field.name}
                  label={field.label}
                  rules={[{ required: true }]}
                >
                  <InputNumber
                    min={1}
                    max={field.max}
                    suffix={field.unit}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              ))}
            </div>
          </section>
          <section className="border-t border-slate-200 p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-base font-semibold">
                <CalendarOutlined className="text-blue-700" />
                Lịch thi
              </h2>
              <span className="text-sm text-slate-500">Giờ Việt Nam</span>
            </div>
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <Form.Item
                style={{ marginBottom: 0 }}
                name="startAt"
                label="Thời gian bắt đầu"
                rules={[{ required: true }]}
              >
                <DatePicker
                  locale={viVN}
                  format="DD/MM/YYYY HH:mm"
                  showTime={{ format: "HH:mm" }}
                  showNow={false}
                  placeholder="Chọn ngày và giờ"
                  style={{ width: "100%" }}
                />
              </Form.Item>
              <Form.Item
                style={{ marginBottom: 0 }}
                name="endAt"
                label="Thời gian kết thúc"
                rules={[{ required: true }]}
              >
                <DatePicker
                  locale={viVN}
                  format="DD/MM/YYYY HH:mm"
                  showTime={{ format: "HH:mm" }}
                  showNow={false}
                  placeholder="Chọn ngày và giờ"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </div>
          </section>
          <footer className="grid gap-5 border-t border-slate-200 px-5 py-6 sm:px-8">
            {error && (
              <Alert showIcon type="error" title={error} role="alert" />
            )}
            <div className="flex flex-wrap justify-end gap-4">
              <Button type="primary" htmlType="submit" loading={pending}>
                {room
                  ? pending
                    ? "Đang lưu…"
                    : "Lưu thay đổi"
                  : pending
                    ? "Đang tạo phòng…"
                    : "Tạo phòng thi"}
              </Button>
            </div>
          </footer>
        </Card>
      </Form>
    </div>
  );
}
