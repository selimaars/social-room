import { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckSquare2,
  CircleHelp,
  FolderKanban,
  Lightbulb,
  Menu,
  UsersRound,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../features/auth/AuthProvider";

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  to: string;
};

const navigationGroups: { label: string; items: NavigationItem[] }[] = [
  {
    label: "Рабочее пространство",
    items: [{ label: "Обзор", icon: FolderKanban, to: "/" }],
  },
  {
    label: "Планирование",
    items: [
      { label: "Клиенты", icon: UsersRound, to: "/clients" },
      { label: "Контент-план", icon: CalendarDays, to: "/content-plan" },
      { label: "Задачи", icon: CheckSquare2, to: "/tasks" },
    ],
  },
  {
    label: "Инструменты",
    items: [
      { label: "Отчёты", icon: BarChart3, to: "/reports" },
      { label: "Банк идей", icon: Lightbulb, to: "/ideas" },
    ],
  },
];

const pageTitles: Record<string, string> = {
  "/": "Обзор",
  "/clients": "Клиенты",
  "/content-plan": "Контент-план",
  "/tasks": "Задачи",
  "/reports": "Отчёты",
  "/ideas": "Банк идей",
  "/profile": "Профиль",
};

function NavigationSidebar({
  onNavigate,
  mobile = false,
}: {
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-white px-5 py-6">
      <div className="flex items-center justify-between gap-3 px-2">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
        >
          <span className="flex size-10 items-center justify-center rounded-2xl bg-room-purple text-sm font-bold tracking-tight text-white shadow-soft">
            SR
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-[0.12em]">
              SOCIAL ROOM
            </span>
            <span className="mt-0.5 block text-xs text-room-muted">
              Рабочее пространство
            </span>
          </span>
        </Link>
        {mobile && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-lg p-2 text-room-muted hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
            aria-label="Закрыть меню"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav
        id={mobile ? "mobile-navigation" : undefined}
        aria-label="Основная навигация"
        className="mt-10 space-y-8"
      >
        {navigationGroups.map((group) => (
          <section key={group.label}>
            <h2 className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-room-muted">
              {group.label}
            </h2>
            <ul className="space-y-1">
              {group.items.map(({ label, icon: Icon, to }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === "/"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple ${
                        isActive
                          ? "bg-room-lavender text-room-purple"
                          : "text-room-muted hover:bg-room-canvas hover:text-room-ink"
                      }`
                    }
                  >
                    <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-room-muted">
            Аккаунт
          </h2>
          <NavLink
            to="/profile"
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple ${
                isActive
                  ? "bg-room-lavender text-room-purple"
                  : "text-room-muted hover:bg-room-canvas hover:text-room-ink"
              }`
            }
          >
            <UsersRound aria-hidden="true" size={17} strokeWidth={1.8} />
            Профиль
          </NavLink>
        </section>
      </nav>

      <div className="mt-auto rounded-2xl bg-room-canvas p-4">
        <div className="flex size-8 items-center justify-center rounded-xl bg-white text-room-purple">
          <CircleHelp aria-hidden="true" size={17} />
        </div>
        <p className="mt-3 text-xs font-semibold">Всё под контролем</p>
        <p className="mt-1 text-[11px] leading-5 text-room-muted">
          Пространство для спокойной и собранной работы.
        </p>
      </div>
    </div>
  );
}

export default function WorkspaceLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title =
    pageTitles[pathname] ??
    (pathname.startsWith("/clients/") ? "Карточка клиента" : "Раздел");

  return (
    <div className="min-h-screen bg-room-canvas text-room-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-[264px] border-r border-room-line lg:block">
        <NavigationSidebar />
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Закрыть меню"
            className="absolute inset-0 bg-room-ink/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[min(84vw,320px)] shadow-card">
            <NavigationSidebar
              mobile
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="flex h-[76px] items-center justify-between border-b border-room-line bg-white/80 px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl p-2 text-room-muted hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple lg:hidden"
              aria-label="Открыть меню"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              <Menu size={20} />
            </button>
            <p className="text-sm font-medium text-room-muted">
              <span className="hidden sm:inline">Твоё пространство</span>
              <span className="hidden px-2 text-room-line sm:inline">/</span>
              {title}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2 rounded-full border border-room-line bg-white px-3 py-1.5 text-xs font-medium text-room-muted">
            <span className="size-2 rounded-full bg-room-mint-strong" />
            <span className="hidden max-w-48 truncate sm:inline">
              {user?.email ?? "Сессия активна"}
            </span>
            <span className="sm:hidden">Сессия активна</span>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
