import type { Section } from "./navigation";

type Crumb = { title: string; href: string };

const pageTitles: Record<Section, Record<string, string>> = {
  rooms: {
    new: "Tạo phòng thi",
    edit: "Chỉnh sửa phòng thi",
    students: "Danh sách thí sinh",
    "students/new": "Thêm thí sinh",
    "students/import": "Thêm thí sinh bằng Excel",
  },
  students: { edit: "Chỉnh sửa thí sinh" },
  questions: { new: "Thêm câu hỏi", edit: "Chỉnh sửa câu hỏi" },
  questionCategories: { new: "Thêm danh mục", edit: "Chỉnh sửa danh mục" },
  users: {
    new: "Tạo tài khoản",
    edit: "Chỉnh sửa tài khoản",
    password: "Đặt lại mật khẩu",
  },
  account: {
    edit: "Chỉnh sửa thông tin và quyền tài khoản",
    password: "Đổi mật khẩu",
  },
};

export function adminBreadcrumbs(
  pathname: string,
  section?: Crumb & { key: Section },
): Crumb[] {
  const crumbs = [{ title: "Quản trị", href: "/admin" }];
  if (!section) return crumbs;
  crumbs.push({ title: section.title, href: section.href });

  const segments = pathname
    .slice(section.href.length)
    .split("/")
    .filter(Boolean);
  let href = section.href;
  let subpage = "";
  for (const segment of segments) {
    href += "/" + segment;
    if (/^\d+$/.test(segment)) {
      if (
        section.key === "rooms" ||
        section.key === "questions" ||
        section.key === "students"
      ) {
        const entity =
          section.key === "rooms"
            ? "Phòng thi"
            : section.key === "questions"
              ? "Câu hỏi"
              : "Thí sinh";
        crumbs.push({ title: `${entity} #${segment}`, href });
      }
      continue;
    }
    subpage = subpage ? subpage + "/" + segment : segment;
    const title = pageTitles[section.key][subpage];
    if (title) crumbs.push({ title, href });
  }
  return crumbs;
}
