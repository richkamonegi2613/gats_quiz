import "dotenv/config";

import { hash } from "bcryptjs";

import { Prisma, UserRole } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import { PASSWORD_HASH_ROUNDS } from "../src/modules/auth/constants";
import { bootstrapAccountSchema } from "../src/modules/auth/schemas";

class BootstrapInputError extends Error {}

async function bootstrapAccount() {
  const role = process.argv[2];
  if (role !== UserRole.ADMIN && role !== UserRole.OFFICER) {
    throw new BootstrapInputError("Vai trò phải là ADMIN hoặc OFFICER.");
  }
  if (
    role === UserRole.OFFICER &&
    !["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(process.env.DATABASE_URL ?? "").hostname,
    )
  ) {
    throw new BootstrapInputError(
      "Tài khoản OFFICER kiểm thử chỉ dùng với PostgreSQL local.",
    );
  }
  const parsed = bootstrapAccountSchema.safeParse({
    username: process.env[`${role}_USERNAME`],
    password: process.env[`${role}_PASSWORD`],
    fullName: process.env[`${role}_FULL_NAME`],
  });

  if (!parsed.success) {
    throw new BootstrapInputError(
      parsed.error.issues.map((issue) => issue.message).join(" "),
    );
  }

  const { username, password, fullName } = parsed.data;
  const existingUser = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (existingUser) {
    console.log(
      `Tài khoản "${username}" đã tồn tại. Không thay đổi tài khoản hoặc mật khẩu.`,
    );
    return;
  }

  const passwordHash = await hash(password, PASSWORD_HASH_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        username,
        passwordHash,
        fullName,
        role,
      },
      select: { id: true, username: true, role: true },
    });

    console.log(
      `Đã tạo tài khoản ${user.role} "${user.username}" với ID ${user.id.toString()}.`,
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      console.log(
        `Tài khoản "${username}" đã tồn tại. Không thay đổi tài khoản hoặc mật khẩu.`,
      );
      return;
    }

    throw error;
  }
}

bootstrapAccount()
  .catch((error: unknown) => {
    console.error(
      error instanceof BootstrapInputError
        ? error.message
        : "Không thể khởi tạo tài khoản. Vui lòng kiểm tra cấu hình và kết nối Database.",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
