"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Table,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import viVN from "antd/es/date-picker/locale/vi_VN";
import "dayjs/locale/vi";
import { readSheet } from "read-excel-file/browser";
import {
  enrollStudentsFromImport,
  removeEnrollment,
  updateStudent,
} from "./actions";
import { parseStudentImportSheet } from "./import-schema";

type RosterRow = {
  examId: string;
  studentId: string;
  citizenId: string;
  fullName: string;
  phoneNumber: string | null;
  dateOfBirth: string;
  gender: string;
  address: string | null;
};

type EditValues = {
  citizenId: string;
  fullName: string;
  phoneNumber: string;
  dateOfBirth: Dayjs;
  gender: string;
  address: string;
};

type ImportIssue = { rowNumber: number; error: string };

export function StudentExcelImport({
  room,
  rows,
  canImport,
  canRemoveEnrollment,
  canEditProfile,
}: {
  room: string;
  rows: RosterRow[];
  canImport: boolean;
  canRemoveEnrollment: boolean;
  canEditProfile: boolean;
}) {
  const router = useRouter();
  const { modal, notification } = App.useApp();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [issues, setIssues] = useState<ImportIssue[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editing, setEditing] = useState<RosterRow | null>(null);
  const [updating, setUpdating] = useState(false);
  const [form] = Form.useForm<EditValues>();

  async function importFile() {
    if (!file || importing) return;
    setImporting(true);
    setIssues([]);
    try {
      if (!file.name.toLocaleLowerCase().endsWith(".xlsx")) {
        notification.error({
          message: "File không hợp lệ",
          description: "Vui lòng chọn file Excel có định dạng .xlsx.",
        });
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        notification.error({
          message: "File quá lớn",
          description: "Dung lượng file tối đa là 2 MB.",
        });
        return;
      }

      const parsedSheet = parseStudentImportSheet(await readSheet(file));
      if (!parsedSheet.success) {
        notification.error({
          message: "Không thể nhập file Excel",
          description: parsedSheet.error,
        });
        return;
      }
      if (
        new TextEncoder().encode(JSON.stringify(parsedSheet.rows)).byteLength >
        700_000
      ) {
        notification.error({
          message: "Dữ liệu nhập quá lớn",
          description: "Vui lòng chia danh sách thành các file nhỏ hơn.",
        });
        return;
      }

      const result = await enrollStudentsFromImport(room, parsedSheet.rows);
      if (!result.success) {
        notification.error({
          message: "Không thể nhập thí sinh",
          description: result.error,
        });
        return;
      }

      const failures = result.results.filter((row) => !row.success);
      const successes = result.results.length - failures.length;
      setIssues(
        failures.map((row) => ({
          rowNumber: row.rowNumber,
          error: row.success ? "" : row.error,
        })),
      );
      if (successes) {
        notification.success({
          message: `Đã thêm ${successes} thí sinh vào phòng.`,
        });
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
      }
      if (failures.length) {
        notification.warning({
          message: `Không thêm được ${failures.length} dòng`,
          description: failures
            .map((row) =>
              row.success ? "" : `Dòng ${row.rowNumber}: ${row.error}`,
            )
            .join(" · "),
        });
      }
      if (result.results.length) router.refresh();
    } catch (error) {
      notification.error({
        message: "Không thể nhập file Excel",
        description:
          error instanceof Error ? error.message : "Vui lòng thử lại.",
      });
    } finally {
      setImporting(false);
    }
  }

  function remove(row: RosterRow) {
    modal.confirm({
      title: "Hủy ghi danh thí sinh?",
      content: `Hủy ghi danh ${row.fullName} khỏi phòng này? Hồ sơ thí sinh vẫn được giữ lại.`,
      okText: "Hủy ghi danh",
      cancelText: "Quay lại",
      okButtonProps: { danger: true },
      onOk: async () => {
        setDeleting(row.examId);
        try {
          const result = await removeEnrollment(room, row.examId);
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
            description: "Vui lòng tải lại và thử lại.",
          });
        } finally {
          setDeleting(null);
        }
      },
    });
  }

  function openEdit(row: RosterRow) {
    setEditing(row);
    form.setFieldsValue({
      citizenId: row.citizenId,
      fullName: row.fullName,
      phoneNumber: row.phoneNumber ?? "",
      dateOfBirth: dayjs(row.dateOfBirth),
      gender: row.gender,
      address: row.address ?? "",
    });
  }

  async function saveEdit(values: EditValues) {
    if (!editing || updating) return;
    setUpdating(true);
    try {
      const result = await updateStudent(editing.studentId, {
        ...values,
        dateOfBirth: values.dateOfBirth.format("YYYY-MM-DD"),
      });
      if (!result.success) {
        notification.error({
          message: "Không thể cập nhật thí sinh",
          description: result.message,
        });
        return;
      }
      notification.success({ message: result.message });
      setEditing(null);
      router.refresh();
    } catch {
      notification.error({
        message: "Không thể cập nhật thí sinh",
        description: "Vui lòng tải lại và thử lại.",
      });
    } finally {
      setUpdating(false);
    }
  }

  function confirmTemplateDownload() {
    modal.confirm({
      title: "Lưu ý khi nhập file mẫu",
      content: (
        <ul className="list-disc space-y-1 pl-5">
          <li>CCCD phải đủ 12 chữ số; đặt ô dạng Văn bản để giữ số 0 ở đầu.</li>
          <li>
            Ngày sinh nhập theo DD/MM/YYYY, ví dụ 19/12/2000, hoặc dùng định
            dạng ngày của Excel.
          </li>
          <li>
            Số điện thoại không bắt buộc; nên đặt dạng Văn bản để giữ số 0 ở
            đầu.
          </li>
          <li>
            Mỗi dòng là một thí sinh. Họ tên, ngày sinh, giới tính và địa chỉ là
            bắt buộc.
          </li>
          <li>
            Không sửa tên hoặc thứ tự các cột; mỗi file tối đa 50 thí sinh.
          </li>
        </ul>
      ),
      okText: "Tải file mẫu",
      cancelText: "Hủy",
      onOk: () => {
        const link = document.createElement("a");
        link.href = "/mau-nhap-thi-sinh.xlsx";
        link.download = "mau-nhap-thi-sinh.xlsx";
        link.click();
      },
    });
  }

  const columns: TableColumnsType<RosterRow> = [
    { title: "CCCD", dataIndex: "citizenId", width: 140 },
    { title: "Họ tên", dataIndex: "fullName", width: 200 },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      width: 150,
      render: (value: string | null) => value || "—",
    },
    {
      title: "Ngày sinh",
      dataIndex: "dateOfBirth",
      width: 120,
      render: (value: string) => dayjs(value).format("DD/MM/YYYY"),
    },
    { title: "Giới tính", dataIndex: "gender", width: 110 },
    {
      title: "Địa chỉ",
      dataIndex: "address",
      width: 260,
      render: (value: string | null) => value || "—",
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: 100,
      render: (_, row) => (
        <div className="flex items-center gap-1">
          {canEditProfile && (
            <Button
              type="text"
              aria-label={`Chỉnh sửa ${row.fullName}`}
              icon={<EditOutlined />}
              onClick={() => openEdit(row)}
            />
          )}
          {canRemoveEnrollment && (
            <Button
              type="text"
              danger
              aria-label={`Hủy ghi danh ${row.fullName}`}
              icon={<DeleteOutlined />}
              loading={deleting === row.examId}
              onClick={() => remove(row)}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button icon={<DownloadOutlined />} onClick={confirmTemplateDownload}>
          Tải file mẫu
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setIssues([]);
          }}
        />
        <Button
          icon={<UploadOutlined />}
          disabled={!canImport || importing}
          onClick={() => fileInput.current?.click()}
        >
          {file ? file.name : "Chọn file Excel"}
        </Button>
        <Button
          type="primary"
          disabled={!file || !canImport}
          loading={importing}
          onClick={importFile}
        >
          Nhập thí sinh
        </Button>
        <span className="text-sm text-slate-500">
          CCCD và số điện thoại nên được định dạng dạng văn bản; ngày sinh nhập
          DD/MM/YYYY hoặc định dạng ngày trong Excel.
        </span>
      </div>

      {issues.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="Một số dòng chưa được thêm"
          description={
            <ul className="list-disc pl-5">
              {issues.map((issue) => (
                <li key={issue.rowNumber}>
                  Dòng {issue.rowNumber}: {issue.error}
                </li>
              ))}
            </ul>
          }
        />
      )}

      <Table
        rowKey="examId"
        columns={columns}
        dataSource={rows}
        scroll={{ x: 1080 }}
        pagination={false}
        locale={{ emptyText: "Chưa có thí sinh trong phòng." }}
      />

      <Modal
        title="Chỉnh sửa hồ sơ thí sinh"
        open={editing !== null}
        okText="Lưu thay đổi"
        cancelText="Hủy"
        confirmLoading={updating}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        destroyOnHidden
      >
        <Alert
          className="mb-5"
          type="info"
          showIcon
          title="Thông tin hồ sơ dùng chung sẽ được cập nhật ở mọi phòng có thí sinh này."
        />
        <Form
          key={editing?.examId}
          form={form}
          layout="vertical"
          onFinish={saveEdit}
          disabled={updating}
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
            <Form.Item name="phoneNumber" label="Số điện thoại">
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
        </Form>
      </Modal>
    </div>
  );
}
