import { Permission } from "@/modules/auth/permissions";

export const sections = {
  questions: {
    title: "Ngân hàng câu hỏi",
    href: "/admin/questions",
    permission: Permission.MANAGE_QUESTIONS,
    group: "Câu hỏi",
    description: "Quản lý bộ câu hỏi phục vụ các kỳ thi sát hạch.",
  },
  questionCategories: {
    title: "Danh mục câu hỏi",
    href: "/admin/question-categories",
    permission: Permission.MANAGE_QUESTIONS,
    group: "Câu hỏi",
    description: "Phân loại và tổ chức ngân hàng câu hỏi.",
  },
  rooms: {
    title: "Quản lý phòng thi",
    href: "/admin/rooms",
    permission: Permission.MANAGE_ROOMS,
    group: "Phòng thi",
    description: "Theo dõi và tổ chức các phòng thi sát hạch.",
  },
  students: {
    title: "Danh sách thí sinh",
    href: "/admin/students",
    permission: Permission.MANAGE_STUDENTS,
    group: "Thí sinh",
    description: "Tra cứu và cập nhật hồ sơ thí sinh toàn hệ thống.",
  },
  users: {
    title: "Danh sách tài khoản",
    href: "/admin/users",
    permission: Permission.MANAGE_USERS,
    group: "Tài khoản",
    description: "Quản lý tài khoản truy cập hệ thống.",
  },
  account: {
    title: "Thông tin tài khoản",
    href: "/admin/account",
    permission: undefined,
    group: "Tài khoản",
    description: "Xem và cập nhật thông tin tài khoản của bạn.",
  },
} as const;
export type Section = keyof typeof sections;
