import {
  CheckSquare2,
  CircleCheck,
  CircleDashed,
  Clock3,
  MessageCircleMore,
} from "lucide-react";

const taskColumns = [
  { title: "Нужно сделать", icon: CircleDashed, color: "bg-room-butter" },
  { title: "В работе", icon: Clock3, color: "bg-room-lavender" },
  {
    title: "На согласовании",
    icon: MessageCircleMore,
    color: "bg-room-rose",
  },
  { title: "Готово", icon: CircleCheck, color: "bg-room-mint" },
];

export default function TasksPage() {
  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          SOCIAL ROOM
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
          Задачи
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
          Держите работу по проектам в поле зрения на Kanban-доске.
        </p>
      </div>

      <section
        aria-label="Колонки доски задач"
        className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4"
      >
        {taskColumns.map(({ title, icon: Icon, color }) => (
          <article
            key={title}
            className="min-h-64 rounded-2xl border border-room-line bg-white p-4 shadow-soft"
          >
            <header className="flex items-center justify-between gap-3 border-b border-room-line pb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex size-8 items-center justify-center rounded-lg ${color} text-room-ink`}
                >
                  <Icon aria-hidden="true" size={16} />
                </span>
                <h2 className="text-xs font-semibold">{title}</h2>
              </div>
              <span className="rounded-full bg-room-canvas px-2 py-1 text-[10px] text-room-muted">
                —
              </span>
            </header>
            <div className="flex min-h-44 flex-col items-center justify-center px-3 text-center">
              <CheckSquare2
                aria-hidden="true"
                className="text-room-line"
                size={21}
              />
              <p className="mt-3 text-xs font-medium text-room-muted">
                Пока нет задач
              </p>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
