import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  CircleCheck,
  FilePenLine,
  Lightbulb,
  MessageCircleMore,
  Send,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type ViewMode = "month" | "list";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const postStatuses: { label: string; icon: LucideIcon; style: string }[] = [
  { label: "Идея", icon: Lightbulb, style: "bg-room-butter text-room-ink" },
  {
    label: "В разработке",
    icon: FilePenLine,
    style: "bg-room-lavender text-room-purple",
  },
  {
    label: "На согласовании",
    icon: MessageCircleMore,
    style: "bg-room-rose text-room-ink",
  },
  {
    label: "Готово",
    icon: CircleCheck,
    style: "bg-room-mint text-room-ink",
  },
  {
    label: "Опубликовано",
    icon: Send,
    style: "bg-room-purple text-white",
  },
];

export default function ContentPlanPage() {
  const [view, setView] = useState<ViewMode>("month");
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );

  const calendarDays = useMemo(() => {
    const firstWeekday = (month.getDay() + 6) % 7;
    const daysInMonth = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: cellCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      return day > 0 && day <= daysInMonth ? day : null;
    });
  }, [month]);

  const monthLabel = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(month);

  function changeMonth(amount: number) {
    setMonth((current) =>
      new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          SOCIAL ROOM
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
          Контент-план
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
          Планируйте публикации в календаре или просматривайте их списком.
        </p>
      </div>

      <section className="rounded-2xl border border-room-line bg-white p-4 shadow-soft sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-room-lavender text-room-purple">
              <CalendarDays aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Публикации</h2>
              <p className="mt-0.5 text-xs capitalize text-room-muted">
                {monthLabel}
              </p>
            </div>
          </div>
          <div
            aria-label="Вид контент-плана"
            className="inline-flex w-fit rounded-xl bg-room-canvas p-1"
          >
            <button
              type="button"
              aria-pressed={view === "month"}
              onClick={() => setView("month")}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple ${
                view === "month"
                  ? "bg-white text-room-purple shadow-soft"
                  : "text-room-muted"
              }`}
            >
              <CalendarDays aria-hidden="true" size={15} />
              Месяц
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple ${
                view === "list"
                  ? "bg-white text-room-purple shadow-soft"
                  : "text-room-muted"
              }`}
            >
              <ClipboardList aria-hidden="true" size={15} />
              Список
            </button>
          </div>
        </div>

        {view === "month" ? (
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Предыдущий месяц"
                className="rounded-lg p-2 text-room-muted hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
              >
                <ArrowLeft size={17} />
              </button>
              <p className="text-sm font-semibold capitalize">{monthLabel}</p>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Следующий месяц"
                className="rounded-lg p-2 text-room-muted hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
              >
                <ArrowRight size={17} />
              </button>
            </div>
            <div className="grid grid-cols-7 border-b border-room-line pb-2 text-center text-[11px] font-semibold text-room-muted">
              {weekdays.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {calendarDays.map((day, index) => (
                <div
                  key={`${month.getFullYear()}-${month.getMonth()}-${index}`}
                  className="flex min-h-12 items-start justify-center border-b border-r border-room-line py-2 text-xs last:border-r-0 sm:min-h-20 sm:justify-start sm:p-3"
                >
                  {day !== null && (
                    <span
                      className={
                        day === new Date().getDate() &&
                        month.getFullYear() === new Date().getFullYear() &&
                        month.getMonth() === new Date().getMonth()
                          ? "flex size-7 items-center justify-center rounded-full bg-room-purple font-semibold text-white"
                          : "flex size-7 items-center justify-center text-room-ink"
                      }
                    >
                      {day}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <p className="py-6 text-center text-xs text-room-muted">
              На этот месяц публикаций пока нет.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex min-h-56 flex-col items-center justify-center rounded-xl bg-room-canvas/70 px-5 text-center">
            <ClipboardList
              aria-hidden="true"
              className="text-room-purple"
              size={24}
            />
            <p className="mt-3 text-sm font-semibold">Список пока пуст</p>
            <p className="mt-1 text-xs text-room-muted">
              Запланированные публикации появятся здесь.
            </p>
          </div>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-room-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold">Статусы публикаций</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {postStatuses.map(({ label, icon: Icon, style }) => (
            <span
              key={label}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium ${style}`}
            >
              <Icon aria-hidden="true" size={14} />
              {label}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
