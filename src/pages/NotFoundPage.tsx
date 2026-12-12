import { ArrowLeft, CircleHelp } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-room-canvas px-5 py-10">
      <section className="max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-room-lavender text-room-purple">
          <CircleHelp aria-hidden="true" size={26} />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Такой страницы нет</h1>
        <p className="mt-2 text-sm leading-6 text-room-muted">
          Возможно, адрес был изменён или страница пока недоступна.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-room-purple px-4 py-2.5 text-sm font-semibold text-white hover:bg-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          На главную
        </Link>
      </section>
    </main>
  );
}
