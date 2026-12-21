import {
  BookOutlined,
  IdcardOutlined,
  ScheduleOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { Section } from "./navigation";

export const icons = {
  questions: BookOutlined,
  questionCategories: TagsOutlined,
  rooms: ScheduleOutlined,
  students: IdcardOutlined,
  users: TeamOutlined,
  account: UserOutlined,
} satisfies Record<Section, typeof BookOutlined>;
