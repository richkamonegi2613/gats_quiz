"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

import { loginSchema } from "@/modules/auth/schemas";

const LOGIN_ERROR_MESSAGE =
  "Tên đăng nhập hoặc mật khẩu không đúng. Vui lòng thử lại.";

const fieldClass =
  "h-[46px] w-full rounded-full border border-transparent bg-black/25 px-5 text-left text-[13px] text-white no-underline placeholder:text-white/80 focus:border-white focus:outline-none";

export function LoginForm({
  callbackUrl = "/admin/rooms",
}: {
  callbackUrl?: string;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      username: formData.get("username"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Dữ liệu đăng nhập không hợp lệ.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await signIn("credentials", {
        ...parsed.data,
        redirect: false,
      });

      if (!result?.ok || result.error) {
        setErrorMessage(LOGIN_ERROR_MESSAGE);
        return;
      }

      router.replace(callbackUrl);
      router.refresh();
    } catch {
      setErrorMessage(LOGIN_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="text-[13px]" onSubmit={handleSubmit} noValidate>
      <input
        className={fieldClass}
        aria-label="Tài khoản"
        placeholder="Tài khoản"
        name="username"
        type="text"
        autoComplete="username"
        autoCorrect="off"
        spellCheck={false}
        autoCapitalize="none"
        maxLength={128}
        disabled={isSubmitting}
        required
      />
      <div className="group relative mt-5">
        <input
          className={`${fieldClass} pr-12`}
          aria-label="Mật khẩu"
          placeholder="Mật khẩu"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          disabled={isSubmitting}
          required
        />
        <button
          type="button"
          className="absolute inset-y-0 right-2 grid w-10 place-items-center rounded-full opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
          aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={showPassword}
          disabled={isSubmitting}
          onClick={() => setShowPassword((visible) => !visible)}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <label className="mt-4 ml-4 flex w-fit cursor-pointer items-center gap-3 text-white/80">
        <input
          type="checkbox"
          className="size-[18px] appearance-none rounded-[3px] border border-white/80 bg-transparent checked:bg-white checked:shadow-[inset_0_0_0_3px_#cf4b13]"
        />
        Ghi nhớ tài khoản
      </label>
      {errorMessage && (
        <p className="mt-4 rounded-lg bg-black/30 p-3" role="alert">
          {errorMessage}
        </p>
      )}
      <button
        className="mx-auto mt-[50px] flex h-[46px] w-44 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/60 bg-transparent text-[13px] text-white hover:border-white disabled:cursor-wait"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting && (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        )}
        {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}
