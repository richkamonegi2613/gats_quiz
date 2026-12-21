"use client";

import { Alert, App, Button, Card, Checkbox, Input, Radio, Select } from "antd";
import { useState, useTransition } from "react";
import { maxImageBytes } from "./image-path";
import { saveQuestion, uploadQuestionImage } from "./actions";
import {
  letters,
  minOptions,
  questionSchema,
  type QuestionInput,
} from "./schema";
import { Preview } from "./presentation";
import {
  CheckCircleOutlined,
  FileTextOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  PictureOutlined,
} from "@ant-design/icons";

function ImageField({
  onUploading,
  path,
  value,
  error,
  onChange,
}: {
  onUploading: (busy: boolean) => void;
  path: string;
  value: string;
  error?: string;
  onChange: (url: string) => void;
}) {
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(Boolean(value));
  return (
    <details
      className="min-w-0 open:w-full"
      open={open || Boolean(error)}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="w-fit cursor-pointer text-sm text-blue-700">
        Ảnh minh họa (tùy chọn)
      </summary>
      <label className="mt-3 grid gap-2">
        Tệp ảnh (JPEG, PNG hoặc WebP, tối đa 4 MB)
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            if (!file.size || file.size > maxImageBytes) {
              setStatus("Chọn ảnh có dung lượng tối đa 4 MB.");
              return;
            }
            onUploading(true);
            setStatus("Đang tải ảnh…");
            try {
              const data = new FormData();
              data.set("image", file);
              const result = await uploadQuestionImage(data);
              if ("url" in result) {
                onChange(result.url);
                setStatus("Đã tải ảnh lên.");
              } else setStatus(result.error);
            } catch {
              setStatus("Tải ảnh thất bại. Vui lòng thử lại.");
            } finally {
              onUploading(false);
            }
          }}
        />
      </label>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
      <label className="mt-3 grid gap-2">
        Đường dẫn ảnh
        <Input
          name={path}
          inputMode="url"
          placeholder="https://…"
          value={value}
          onChange={(e) => {
            setStatus("");
            onChange(e.target.value);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? path + "-error" : undefined}
        />
      </label>
      {error && (
        <small id={path + "-error"} className="text-red-700">
          {error}
        </small>
      )}
    </details>
  );
}

function emptyOption(sortOrder: number) {
  return { content: "", imageUrl: "", sortOrder, isCorrect: false };
}

export function QuestionForm({
  id = null,
  initial,
  categories,
}: {
  id?: string | null;
  initial?: QuestionInput;
  categories: { id: string; name: string; isActive: boolean }[];
}) {
  const { modal } = App.useApp();
  const [value, set] = useState<QuestionInput>(
    initial ?? {
      categoryId: categories.length === 1 ? categories[0].id : "",
      content: "",
      imageUrl: "",
      isActive: true,
      options: Array.from({ length: minOptions }, (_, i) => emptyOption(i + 1)),
    },
  );
  const [uploading, setUploading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [message, report] = useState("");
  const [pending, start] = useTransition();
  const issues = attempted
    ? questionSchema.safeParse(value).error?.issues
    : undefined;
  const errors = Object.fromEntries(
    (issues ?? []).map((issue) => [issue.path.join("."), issue.message]),
  );

  function changeOption(
    i: number,
    key: "content" | "imageUrl" | "explanation",
    text: string,
  ) {
    set({
      ...value,
      options: value.options.map((o, index) =>
        index === i ? { ...o, [key]: text } : o,
      ),
    });
  }
  function field(path: string) {
    return {
      name: path,
      "aria-invalid": Boolean(errors[path]),
      "aria-describedby": errors[path] ? path + "-error" : undefined,
    };
  }
  function error(path: string) {
    return (
      errors[path] && (
        <small id={path + "-error"} className="block text-red-700">
          {errors[path]}
        </small>
      )
    );
  }
  return (
    <form
      noValidate
      aria-busy={pending || uploading}
      onChange={() => report("")}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || uploading) return;
        const result = questionSchema.safeParse(value);
        setAttempted(true);
        if (!result.success) {
          const form = event.currentTarget;
          requestAnimationFrame(() =>
            form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
          );
          return;
        }
        const save = () =>
          start(async () =>
            report((await saveQuestion(id, result.data)).message),
          );
        if (initial && initial.isActive !== value.isActive) {
          modal.confirm({
            title: "Xác nhận thay đổi trạng thái câu hỏi?",
            content: value.isActive
              ? "Câu hỏi sẽ được đưa vào sử dụng trong ngân hàng câu hỏi."
              : "Câu hỏi sẽ không còn được sử dụng cho các kỳ thi mới.",
            okText: "Lưu thay đổi",
            cancelText: "Tiếp tục chỉnh sửa",
            onOk: save,
          });
        } else {
          save();
        }
      }}
    >
      <fieldset disabled={pending || uploading} className="min-w-0">
        <div className="grid items-start gap-6 lg:gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="grid min-w-0 gap-6 lg:gap-8">
            <Card
              title={
                <span className="flex items-center gap-2">
                  <FileTextOutlined
                    className="text-blue-700"
                    aria-hidden="true"
                  />
                  Thông tin câu hỏi
                </span>
              }
            >
              <div className="grid gap-5">
                <label className="grid gap-2">
                  Danh mục
                  <Select
                    {...field("categoryId")}
                    aria-label="Danh mục câu hỏi"
                    aria-required
                    disabled={pending || uploading}
                    status={errors.categoryId ? "error" : undefined}
                    value={value.categoryId || undefined}
                    placeholder="Chọn danh mục"
                    options={categories.map((category) => ({
                      value: category.id,
                      label:
                        category.name +
                        (category.isActive ? "" : " (Ngừng hoạt động)"),
                    }))}
                    onChange={(categoryId) => {
                      report("");
                      set({ ...value, categoryId });
                    }}
                  />
                  {error("categoryId")}
                </label>
                <label className="grid gap-2">
                  Nội dung câu hỏi
                  <Input.TextArea
                    {...field("content")}
                    required
                    rows={4}
                    value={value.content}
                    onChange={(e) => set({ ...value, content: e.target.value })}
                  />
                  {error("content")}
                </label>
                <ImageField
                  onUploading={setUploading}
                  path="imageUrl"
                  value={value.imageUrl}
                  error={errors.imageUrl}
                  onChange={(imageUrl) => set({ ...value, imageUrl })}
                />
                <Checkbox
                  checked={value.isActive}
                  onChange={(e) =>
                    set({ ...value, isActive: e.target.checked })
                  }
                >
                  Đang hoạt động
                </Checkbox>
              </div>
            </Card>
            <Card
              title={
                <span className="flex items-center gap-2">
                  <CheckCircleOutlined
                    className="text-blue-700"
                    aria-hidden="true"
                  />
                  Phương án trả lời
                </span>
              }
            >
              <div className="grid gap-5">
                <p className="text-sm text-slate-600">
                  Nhập từ 2 đến 4 phương án. Chọn một đáp án đúng.
                </p>
                {value.options.map((o, i) => (
                  <fieldset
                    key={o.sortOrder}
                    className={`min-w-0 rounded-lg border p-4 sm:p-5 ${o.isCorrect ? "border-blue-300 bg-blue-50/40" : "border-slate-200"}`}
                  >
                    <legend className="px-1 font-semibold">
                      Phương án {letters[i]}
                    </legend>
                    <div className="grid gap-4">
                      <label className="grid gap-2">
                        Nội dung
                        <Input
                          {...field(`options.${i}.content`)}
                          value={o.content}
                          onChange={(e) =>
                            changeOption(i, "content", e.target.value)
                          }
                        />
                        {error(`options.${i}.content`)}
                      </label>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <ImageField
                          onUploading={setUploading}
                          path={`options.${i}.imageUrl`}
                          value={o.imageUrl}
                          error={errors[`options.${i}.imageUrl`]}
                          onChange={(url) => changeOption(i, "imageUrl", url)}
                        />
                        <Radio
                          {...field("options")}
                          checked={o.isCorrect}
                          onChange={() =>
                            set({
                              ...value,
                              options: value.options.map((item, n) => ({
                                ...item,
                                isCorrect: n === i,
                              })),
                            })
                          }
                        >
                          Đáp án đúng{" "}
                          <span className="sr-only">{letters[i]}</span>
                        </Radio>
                      </div>
                      {o.isCorrect && (
                        <label className="grid gap-2">
                          Giải thích (tùy chọn)
                          <Input.TextArea
                            name={`options.${i}.explanation`}
                            rows={3}
                            value={o.explanation ?? ""}
                            onChange={(e) =>
                              changeOption(i, "explanation", e.target.value)
                            }
                          />
                        </label>
                      )}
                    </div>
                  </fieldset>
                ))}
                <div className="flex flex-wrap gap-2">
                  {value.options.length < letters.length && (
                    <Button
                      htmlType="button"
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() =>
                        set({
                          ...value,
                          options: [
                            ...value.options,
                            emptyOption(value.options.length + 1),
                          ],
                        })
                      }
                    >
                      Thêm phương án
                    </Button>
                  )}
                  {value.options.length > minOptions && (
                    <Button
                      htmlType="button"
                      type="text"
                      icon={<MinusCircleOutlined />}
                      onClick={() =>
                        set({ ...value, options: value.options.slice(0, -1) })
                      }
                    >
                      Xóa phương án {letters[value.options.length - 1]}
                    </Button>
                  )}
                </div>
                {error("options")}
              </div>
            </Card>
          </div>
          <Card
            title={
              <span className="flex items-center gap-2">
                <PictureOutlined className="text-blue-700" aria-hidden="true" />
                Xem trước
              </span>
            }
            className="min-w-0 xl:sticky xl:top-24"
          >
            <Preview value={value} />
          </Card>
        </div>
        <div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 lg:mt-8">
          {message && <Alert type="error" showIcon title={message} />}
          <div className="flex justify-end gap-3">
            <Button
              htmlType="submit"
              type="primary"
              loading={pending}
              disabled={pending || uploading}
            >
              {pending ? "Đang lưu…" : "Lưu câu hỏi"}
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
