import { Permission, hasPermission } from "@/modules/auth/permissions";
import { getCurrentUser } from "@/modules/auth/session";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      {
        error: {
          code: "UNAUTHENTICATED",
          message: "Vui lòng đăng nhập để tiếp tục.",
        },
      },
      { status: 401 },
    );
  }

  if (!hasPermission(user, Permission.MANAGE_USERS)) {
    return Response.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "Bạn không có quyền thực hiện thao tác này.",
        },
      },
      { status: 403 },
    );
  }

  return Response.json({
    data: {
      role: user.role,
      permission: Permission.MANAGE_USERS,
    },
  });
}
