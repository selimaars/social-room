import { ArrowLeft, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";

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
            ? "Вход станет доступен после подключения Supabase Auth."
            : "Регистрация станет доступна после подключения Supabase Auth."}
        </p>
        <div className="mt-6 rounded-2xl bg-room-canvas p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-room-muted">
            Способ входа
          </p>
          <div className="flex items-center gap-3 text-xs text-room-muted">
            <Mail aria-hidden="true" className="text-room-purple" size={16} />
            <LockKeyhole
              aria-hidden="true"
              className="text-room-purple"
              size={16}
            />
            Email и пароль через Supabase Auth
          </div>
          {!isLogin && (
            <div className="mt-3 flex items-center gap-2 text-xs text-room-muted">
              <UserRound
                aria-hidden="true"
                className="text-room-purple"
                size={16}
              />
              Профиль будет создан при регистрации
            </div>
          )}
        </div>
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
