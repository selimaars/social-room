import { useState } from "react";
import {
  ArrowLeft,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import type { FormEvent } from "react";
import { useAuth } from "../features/auth/AuthProvider";
import { getAuthErrorMessage } from "../features/auth/authErrors";
import { getSupabaseClient } from "../services/supabase";

type AuthPageProps = { mode: "login" | "register" };

export default function AuthPage({ mode }: AuthPageProps) {
  const isLogin = mode === "login";
  const { user, isLoading, initializationError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectPath = (location.state as { from?: unknown } | null)?.from;
  const destination =
    typeof redirectPath === "string" &&
    redirectPath.startsWith("/") &&
    !redirectPath.startsWith("//")
      ? redirectPath
      : "/";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const supabase = getSupabaseClient();
      if (isLogin) {
        const { data, error: authError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (authError) {
          throw authError;
        }
        if (!data.session) {
          throw new Error("Supabase не создал сессию для этого входа.");
        }
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
          },
        });
        if (authError) {
          throw authError;
        }
        if (!data.session) {
          throw new Error(
            "Регистрация прошла без сессии. Проверьте настройку Confirm email в Supabase.",
          );
        }
      }

      navigate(destination, { replace: true });
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <main
        aria-live="polite"
        className="flex min-h-screen items-center justify-center bg-room-canvas px-5 text-sm text-room-muted"
      >
        Проверяем сессию…
      </main>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-room-canvas px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-room-line bg-white p-7 shadow-card sm:p-9">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-room-muted hover:text-room-purple focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          На главную
        </Link>
        <div className="mt-8 flex size-11 items-center justify-center rounded-2xl bg-room-purple text-sm font-bold text-white">
          SR
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          {isLogin ? "С возвращением" : "Создать аккаунт"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-room-muted">
          {isLogin
            ? "Войдите в своё рабочее пространство."
            : "Зарегистрируйтесь, чтобы создать своё рабочее пространство."}
        </p>

        {initializationError && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm text-room-ink"
          >
            Не удалось восстановить сессию: {initializationError}
          </p>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {!isLogin && (
            <label className="block text-xs font-semibold">
              Имя
              <span className="relative mt-2 block">
                <UserRound
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-room-muted"
                  size={17}
                />
                <input
                  autoComplete="name"
                  className="w-full rounded-xl border border-room-line bg-white py-3 pl-10 pr-3 text-sm font-normal outline-none transition focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                  maxLength={100}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                  value={fullName}
                />
              </span>
            </label>
          )}
          <label className="block text-xs font-semibold">
            Электронная почта
            <span className="relative mt-2 block">
              <Mail
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-room-muted"
                size={17}
              />
              <input
                autoComplete="email"
                className="w-full rounded-xl border border-room-line bg-white py-3 pl-10 pr-3 text-sm font-normal outline-none transition focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </span>
          </label>
          <label className="block text-xs font-semibold">
            Пароль
            <span className="relative mt-2 block">
              <LockKeyhole
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-room-muted"
                size={17}
              />
              <input
                autoComplete={isLogin ? "current-password" : "new-password"}
                className="w-full rounded-xl border border-room-line bg-white py-3 pl-10 pr-3 text-sm font-normal outline-none transition focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                minLength={6}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm text-room-ink"
            >
              {error}
            </p>
          )}

          <button
            className="w-full rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white transition hover:bg-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-room-purple disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? "Подождите…"
              : isLogin
                ? "Войти"
                : "Зарегистрироваться"}
          </button>
        </form>

        <p className="mt-6 text-sm text-room-muted">
          {isLogin ? "Ещё нет аккаунта?" : "Уже есть аккаунт?"}{" "}
          <Link
            to={isLogin ? "/register" : "/login"}
            className="font-semibold text-room-purple hover:text-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
          >
            {isLogin ? "Регистрация" : "Войти"}
          </Link>
        </p>
      </section>
    </main>
  );
}
