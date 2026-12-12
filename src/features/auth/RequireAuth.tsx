import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthProvider";

export default function RequireAuth() {
  const { user, isLoading, initializationError } = useAuth();
  const location = useLocation();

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

  if (initializationError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-room-canvas px-5 py-10">
        <section
          role="alert"
          className="w-full max-w-md rounded-2xl border border-room-line bg-white p-6 text-center shadow-soft"
        >
          <h1 className="text-lg font-semibold">Не удалось проверить сессию</h1>
          <p className="mt-2 text-sm leading-6 text-room-muted">
            {initializationError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-room-purple px-4 py-2.5 text-sm font-semibold text-white hover:bg-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
          >
            Повторить
          </button>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
