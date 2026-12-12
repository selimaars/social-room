import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckSquare2,
  CircleHelp,
  FileText,
  FolderKanban,
  Lightbulb,
  Sparkles,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  active?: boolean;
};

const navigationGroups: { label: string; items: NavigationItem[] }[] = [
  {
    label: "Рабочее пространство",
    items: [{ label: "Обзор", icon: FolderKanban, active: true }],
  },
  {
    label: "Планирование",
    items: [
      { label: "Клиенты", icon: UsersRound },
      { label: "Контент-план", icon: CalendarDays },
      { label: "Задачи", icon: CheckSquare2 },
    ],
  },
  {
    label: "Инструменты",
    items: [
      { label: "Отчёты", icon: BarChart3 },
      { label: "Банк идей", icon: Lightbulb },
    ],
  },
];

const overviewCards = [
  { label: "Активные клиенты", icon: UsersRound, color: "bg-room-lavender" },
  { label: "Задачи в работе", icon: CheckSquare2, color: "bg-room-butter" },
  { label: "Публикации в плане", icon: CalendarDays, color: "bg-room-mint" },
  { label: "Отчёты", icon: BarChart3, color: "bg-room-rose" },
] as const;

export default function App() {
  return (
    <div className="min-h-screen bg-room-canvas text-room-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-[264px] flex-col border-r border-room-line bg-white px-5 py-7 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-room-purple text-sm font-bold tracking-tight text-white shadow-soft">
            SR
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-[0.12em]">
              SOCIAL ROOM
            </p>
            <p className="mt-0.5 text-xs text-room-muted">Рабочее пространство</p>
          </div>
        </div>

        <div className="mt-12 space-y-8">
          {navigationGroups.map((group) => (
            <section key={group.label}>
              <h2 className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-room-muted">
                {group.label}
              </h2>
              <ul className="space-y-1">
                {group.items.map(({ label, icon: Icon, active }) => (
                  <li
                    key={label}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium ${
                      active
                        ? "bg-room-lavender text-room-purple"
                        : "text-room-muted"
                    }`}
                  >
                    <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-auto rounded-2xl bg-room-canvas p-4">
          <div className="flex size-8 items-center justify-center rounded-xl bg-white text-room-purple">
            <CircleHelp aria-hidden="true" size={17} />
          </div>
          <p className="mt-3 text-xs font-semibold">Всё под контролем</p>
          <p className="mt-1 text-[11px] leading-5 text-room-muted">
            Пространство для спокойной и собранной работы.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="flex h-[76px] items-center justify-between border-b border-room-line bg-white/80 px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex size-9 items-center justify-center rounded-xl bg-room-purple text-xs font-bold text-white">
              SR
            </div>
            <span className="text-xs font-extrabold tracking-[0.12em]">
              SOCIAL ROOM
            </span>
          </div>
          <p className="hidden text-sm font-medium text-room-muted lg:block">
            Твоё пространство <span className="px-2 text-room-line">/</span>{" "}
            Обзор
          </p>
          <div className="ml-auto flex items-center gap-2 rounded-full border border-room-line bg-white px-3 py-1.5 text-xs font-medium text-room-muted">
            <span className="size-2 rounded-full bg-room-mint-strong" />
            Подготовка пространства
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
              Хороший день, чтобы навести порядок
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
              Всё начинается здесь<span className="text-room-purple">.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
              Соберите проекты, идеи и планы в одном месте. Ваши рабочие данные
              появятся здесь после подключения аккаунта.
            </p>
          </div>

          <section className="relative isolate overflow-hidden rounded-[28px] bg-room-purple px-6 py-8 text-white shadow-card sm:px-9 sm:py-10 lg:px-12 lg:py-12">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-20 -z-10 size-64 rounded-full border border-white/15 sm:size-80"
            />
            <div
              aria-hidden="true"
              className="absolute right-20 top-10 -z-10 size-28 rotate-12 rounded-[34px] border border-white/20 sm:right-48 sm:size-36"
            />
            <div className="absolute bottom-0 right-0 hidden h-full w-[36%] items-center justify-center lg:flex">
              <div className="relative flex size-48 items-center justify-center rounded-[42px] border border-white/20 bg-white/10">
                <div className="flex size-28 items-center justify-center rounded-[30px] bg-room-yellow text-room-ink shadow-lg">
                  <Sparkles aria-hidden="true" size={44} strokeWidth={1.4} />
                </div>
                <span className="absolute -right-4 top-4 flex size-12 items-center justify-center rounded-2xl bg-room-pink text-room-ink shadow-lg">
                  <FileText aria-hidden="true" size={21} />
                </span>
                <span className="absolute -bottom-3 left-1 flex size-12 items-center justify-center rounded-2xl bg-room-mint-strong text-room-ink shadow-lg">
                  <CalendarDays aria-hidden="true" size={21} />
                </span>
              </div>
            </div>
            <div className="max-w-[550px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide">
                <Sparkles aria-hidden="true" size={13} />
                ТВОЯ НОВАЯ РАБОЧАЯ СРЕДА
              </span>
              <h2 className="mt-5 text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Планируй. Создавай.
                <br className="hidden sm:block" /> Расти в своём ритме.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
                Клиенты, контент и задачи — бережно организованы и всегда под
                рукой. Без лишнего шума, только твой фокус.
              </p>
              <div className="mt-7 inline-flex items-center gap-2 text-xs font-semibold text-white/90">
                Пространство готовится к работе
                <ArrowUpRight aria-hidden="true" size={15} />
              </div>
            </div>
          </section>

          <section aria-label="Обзор показателей" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overviewCards.map(({ label, icon: Icon, color }) => (
              <article
                key={label}
                className="rounded-2xl border border-room-line bg-white p-5 shadow-soft"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl ${color} text-room-ink`}
                  >
                    <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
                  </span>
                  <span
                    aria-label="Пока нет данных"
                    className="text-2xl font-semibold text-room-line"
                  >
                    —
                  </span>
                </div>
                <h3 className="mt-5 text-[13px] font-semibold">{label}</h3>
                <p className="mt-1 text-[11px] text-room-muted">
                  Показатели появятся после подключения данных
                </p>
              </article>
            ))}
          </section>

          <section className="mt-7 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <article className="rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Твой рабочий ритм</h2>
                  <p className="mt-1 text-xs text-room-muted">
                    Здесь соберётся активность по проектам
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-room-lavender text-room-purple">
                  <BarChart3 aria-hidden="true" size={18} />
                </span>
              </div>
              <div className="mt-7 flex h-36 items-center justify-center rounded-xl border border-dashed border-room-line bg-room-canvas/70 px-5 text-center">
                <p className="max-w-xs text-xs leading-5 text-room-muted">
                  График появится, когда в рабочем пространстве будут данные о
                  задачах и публикациях.
                </p>
              </div>
            </article>

            <article className="rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Ближайшие планы</h2>
                  <p className="mt-1 text-xs text-room-muted">
                    Задачи и публикации на подходе
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-room-butter text-room-ink">
                  <CalendarDays aria-hidden="true" size={18} />
                </span>
              </div>
              <div className="mt-7 flex h-36 flex-col items-center justify-center rounded-xl bg-room-canvas/70 px-5 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-white text-room-purple">
                  <CalendarDays aria-hidden="true" size={18} />
                </div>
                <p className="mt-3 text-xs font-medium">Пока планов нет</p>
                <p className="mt-1 text-[11px] text-room-muted">
                  Здесь отобразятся реальные записи из базы
                </p>
              </div>
            </article>
          </section>

          <footer className="pb-2 pt-8 text-center text-[11px] text-room-muted">
            SOCIAL ROOM <span className="px-1.5">·</span> Всё для твоих проектов. В
            одном пространстве.
          </footer>
        </main>
      </div>
    </div>
  );
}
