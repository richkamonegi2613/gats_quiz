import { Be_Vietnam_Pro } from "next/font/google";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { LoginForm } from "@/modules/auth/components/login-form";
import { getCurrentUser } from "@/modules/auth/session";

const loginFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700"],
});

export const metadata = { title: "Đăng nhập quản trị | GATS" };

export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  await connection();
  const user = await getCurrentUser();

  if (user) {
    redirect("/admin/rooms");
  }

  const callbackUrl =
    typeof params.callbackUrl === "string" &&
    params.callbackUrl.startsWith("/") &&
    !params.callbackUrl.startsWith("//")
      ? params.callbackUrl
      : "/admin/rooms";

  return (
    <main
      className={`${loginFont.className} min-h-svh bg-linear-[120deg] from-[#f57f20] to-[#d62b08] px-6 pt-[clamp(40px,6vw,110px)] pb-10 text-center text-white`}
    >
      <div className="mx-auto w-full max-w-[430px]">
        <header>
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <Image
              src="/logogat.png"
              alt=""
              width={1463}
              height={1536}
              loading="eager"
              unoptimized
              className="size-[clamp(52px,18vw,80px)] shrink-0 object-contain p-[clamp(2.6px,0.9vw,4px)] mix-blend-screen [filter:grayscale(1)_brightness(3)]"
            />
            <div className="text-left">
              <div className="text-[clamp(48px,16vw,64px)] leading-none font-bold tracking-[-0.065em]">
                GATS
              </div>
              <p className="text-[clamp(12px,4vw,16px)] leading-tight">
                Cộng tác cùng phát triển
              </p>
            </div>
          </div>
          <h1 className="mt-[52px] mb-[70px] text-xl font-medium">
            Đăng nhập quản trị
          </h1>
        </header>
        {params.passwordChanged === "1" && (
          <p role="status" className="mb-5 rounded-lg bg-black/30 p-3 text-sm">
            Mật khẩu đã được đổi. Vui lòng đăng nhập lại bằng mật khẩu mới.
          </p>
        )}
        <LoginForm callbackUrl={callbackUrl} />
      </div>
    </main>
  );
}
