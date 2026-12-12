import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckSquare2,
  Clock3,
  FileText,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Database } from "../types/database";
import { formatDateTime, getDataErrorMessage } from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";
import { useAuth } from "../features/auth/AuthProvider";

type Client = Pick<
  Database["public"]["Tables"]["clients"]["Row"],
  "id" | "name" | "status"
>;
type Task = Pick<
  Database["public"]["Tables"]["tasks"]["Row"],
  "id" | "title" | "status" | "client_id" | "deadline" | "updated_at"
>;
type Post = Pick<
  Database["public"]["Tables"]["content_posts"]["Row"],
  "id" | "title" | "status" | "client_id" | "scheduled_at" | "updated_at"
>;
type DashboardData = {
  clients: Client[];
  tasks: Task[];
  posts: Post[];
};
type Activity = {
  id: string;
  title: string;
  updated_at: string;
  kind: "task" | "post";
};

const startOfDay = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [clientResult, taskResult, postResult] = await Promise.all([
        supabase
          .from("clients")
          .select("id, name, status")
          .order("name"),
        supabase
          .from("tasks")
          .select("id, title, status, client_id, deadline, updated_at")
          .order("updated_at", { ascending: false }),
        supabase
          .from("content_posts")
          .select("id, title, status, client_id, scheduled_at, updated_at")
          .order("updated_at", { ascending: false }),
      ]);
      if (clientResult.error) throw clientResult.error;
      if (taskResult.error) throw taskResult.error;
      if (postResult.error) throw postResult.error;
      setData({
        clients: clientResult.data,
        tasks: taskResult.data,
        posts: postResult.data,
      });
    } catch (loadError) {
      setError(getDataErrorMessage(loadError));
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const today = startOfDay(new Date());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const todayTasks =
    data?.tasks.filter(
      (task) =>
        task.status !== "done" &&
        task.deadline &&
        new Date(task.deadline) >= today &&
        new Date(task.deadline) < tomorrow,
    ) ?? [];
  const openTasks =
    data?.tasks.filter((task) => task.status !== "done") ?? [];
  const activeClients =
    data?.clients.filter((client) => client.status === "active").length ?? 0;
  const completedTasks =
    data?.tasks.filter((task) => task.status === "done").length ?? 0;

  const activities = useMemo(() => {
    if (!data) return [];
    return [
      ...data.tasks.map((task): Activity => ({
        id: `task-${task.id}`,
        title: task.title,
        updated_at: task.updated_at,
        kind: "task",
      })),
      ...data.posts.map((post): Activity => ({
        id: `post-${post.id}`,
        title: post.title,
        updated_at: post.updated_at,
        kind: "post",
      })),
    ]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, 5);
  }, [data]);

  const projectActivity = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const task of data.tasks) {
      if (task.status !== "done") {
        const key = task.client_id ?? "unassigned";
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const projects = Array.from(counts, ([clientId, count]) => ({
      clientId,
      count,
      name:
        clientId === "unassigned"
          ? "Без клиента"
          : data.clients.find((client) => client.id === clientId)?.name ??
            "Клиент",
    }));
    return projects.sort((a, b) => b.count - a.count).slice(0, 5);
  }, [data]);
  const maxProjectTasks = Math.max(1, ...projectActivity.map(({ count }) => count));

  const upcoming = useMemo(() => {
    if (!data) return [];
    const tasks = data.tasks
      .filter(
        (task) =>
          task.status !== "done" &&
          task.deadline &&
          new Date(task.deadline) >= today,
      )
      .map((task) => ({
        id: `task-${task.id}`,
        title: task.title,
        date: task.deadline as string,
        kind: "Задача",
      }));
    const posts = data.posts
      .filter((post) => post.scheduled_at && new Date(post.scheduled_at) >= today)
      .map((post) => ({
        id: `post-${post.id}`,
        title: post.title,
        date: post.scheduled_at as string,
        kind: "Публикация",
      }));
    return [...tasks, ...posts]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [data, today.toDateString()]);
  const weekSchedule = useMemo(() => {
    if (!data) return [];
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(date.getDate() + index);
      const tasksCount = data.tasks.filter(
        (task) =>
          task.status !== "done" &&
          task.deadline &&
          startOfDay(new Date(task.deadline)).getTime() === date.getTime(),
      ).length;
      const postsCount = data.posts.filter(
        (post) =>
          post.scheduled_at &&
          startOfDay(new Date(post.scheduled_at)).getTime() === date.getTime(),
      ).length;
      return { date, tasksCount, postsCount };
    });
  }, [data, today.toDateString()]);

  const emailName = user?.email?.split("@")[0];
  const displayName =
    typeof user?.user_metadata.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name
      : emailName;

  return (
    <>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          {displayName ? `Хороший день, ${displayName}` : "Добро пожаловать"}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
          Всё начинается здесь<span className="text-room-purple">.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
          Обзор проектов, задач и публикаций на основе данных вашего рабочего пространства.
        </p>
      </div>

      <section className="relative isolate overflow-hidden rounded-[28px] bg-room-purple px-6 py-8 text-white shadow-card sm:px-9 sm:py-10 lg:px-12 lg:py-12">
        <div aria-hidden="true" className="absolute -right-10 -top-20 -z-10 size-64 rounded-full border border-white/15 sm:size-80" />
        <div aria-hidden="true" className="absolute right-20 top-10 -z-10 size-28 rotate-12 rounded-[34px] border border-white/20 sm:right-48 sm:size-36" />
        <div className="absolute bottom-0 right-0 hidden h-full w-[36%] items-center justify-center lg:flex">
          <div className="relative flex size-48 items-center justify-center rounded-[42px] border border-white/20 bg-white/10">
            <div className="flex size-28 items-center justify-center rounded-[30px] bg-room-yellow text-room-ink shadow-lg">
              <Sparkles aria-hidden="true" size={44} strokeWidth={1.4} />
            </div>
            <span className="absolute -right-4 top-4 flex size-12 items-center justify-center rounded-2xl bg-room-pink text-room-ink shadow-lg"><FileText aria-hidden="true" size={21} /></span>
            <span className="absolute -bottom-3 left-1 flex size-12 items-center justify-center rounded-2xl bg-room-mint-strong text-room-ink shadow-lg"><CalendarDays aria-hidden="true" size={21} /></span>
          </div>
        </div>
        <div className="max-w-[550px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide">
            <Sparkles aria-hidden="true" size={13} /> ТВОЯ НОВАЯ РАБОЧАЯ СРЕДА
          </span>
          <h2 className="mt-5 text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">
            Планируй. Создавай.
            <br className="hidden sm:block" /> Расти в своём ритме.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
            Клиенты, контент и задачи — бережно организованы и всегда под рукой.
          </p>
          <Link className="mt-7 inline-flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-white" to="/clients">
            Открыть клиентов <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </section>

      {error && (
        <div className="mt-6 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm" role="alert">
          <p>Не удалось загрузить показатели: {error}</p>
          <button className="mt-2 font-semibold underline" onClick={() => void loadDashboard()} type="button">Повторить</button>
        </div>
      )}

      {isLoading ? (
        <p aria-live="polite" className="mt-7 py-10 text-center text-sm text-room-muted">Загружаем реальные данные…</p>
      ) : data ? (
        <>
          <section aria-label="Обзор показателей" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Активные клиенты" icon={UsersRound} value={activeClients} color="bg-room-lavender" />
            <StatCard label="Текущие задачи" icon={CheckSquare2} value={openTasks.length} color="bg-room-butter" />
            <StatCard label="Публикации" icon={CalendarDays} value={data.posts.length} color="bg-room-mint" />
            <StatCard label="Завершённые задачи" icon={BarChart3} value={completedTasks} color="bg-room-rose" />
          </section>

          <section className="mt-7 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <article className="rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Ближайшие планы</h2>
                  <p className="mt-1 text-xs text-room-muted">Сроки и публикации из базы данных</p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-room-butter text-room-ink"><CalendarDays aria-hidden="true" size={18} /></span>
              </div>
              <div aria-label="Расписание на ближайшие семь дней" className="mt-5 grid grid-cols-7 gap-1">
                {weekSchedule.map(({ date, tasksCount, postsCount }) => (
                  <div className="rounded-lg bg-room-canvas px-1 py-2 text-center" key={date.toISOString()}>
                    <p className="text-[9px] text-room-muted">
                      {new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(date)}
                    </p>
                    <p className="mt-1 text-xs font-semibold">{date.getDate()}</p>
                    <p className="mt-1 text-[9px] text-room-purple">
                      {tasksCount + postsCount > 0 ? tasksCount + postsCount : "—"}
                    </p>
                  </div>
                ))}
              </div>
              {upcoming.length ? (
                <ul className="mt-5 space-y-3">
                  {upcoming.map((item) => (
                    <li className="flex items-center justify-between gap-4 rounded-xl bg-room-canvas/70 px-4 py-3" key={item.id}>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{item.title}</p>
                        <p className="mt-1 text-[10px] text-room-muted">{item.kind}</p>
                      </div>
                      <time className="shrink-0 text-[10px] text-room-muted">{formatDateTime(item.date)}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote text="Запланированных задач и публикаций нет." />
              )}
              <div className="mt-5 border-t border-room-line pt-4">
                  <h3 className="text-xs font-semibold">Задачи на сегодня</h3>
                  {todayTasks.length ? (
                    <ul className="mt-2 space-y-2">
                      {todayTasks.map((task) => <li className="text-xs text-room-muted" key={task.id}>• {task.title}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-room-muted">На сегодня задач нет.</p>
                  )}
              </div>
            </article>

            <article className="rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Активность по проектам</h2>
                  <p className="mt-1 text-xs text-room-muted">Незавершённые задачи по клиентам</p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-room-lavender text-room-purple"><BarChart3 aria-hidden="true" size={18} /></span>
              </div>
              {projectActivity.length ? (
                <ul className="mt-6 space-y-4">
                  {projectActivity.map((project) => (
                    <li key={project.clientId}>
                      <div className="mb-1.5 flex justify-between gap-3 text-xs">
                        <span className="truncate">{project.name}</span>
                        <span className="font-semibold">{project.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-room-canvas">
                        <div className="h-full rounded-full bg-room-purple" style={{ width: `${(project.count / maxProjectTasks) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote text="Незавершённых задач пока нет." />
              )}
            </article>
          </section>

          <section className="mt-5 rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Последние действия</h2>
                <p className="mt-1 text-xs text-room-muted">Записи отсортированы по дате обновления</p>
              </div>
              <Clock3 aria-hidden="true" className="text-room-purple" size={19} />
            </div>
            {activities.length ? (
              <ul className="mt-4 divide-y divide-room-line">
                {activities.map((activity) => (
                  <li className="flex items-center justify-between gap-4 py-3" key={activity.id}>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-room-canvas text-room-purple">
                        {activity.kind === "task" ? <CheckSquare2 aria-hidden="true" size={15} /> : <CalendarDays aria-hidden="true" size={15} />}
                      </span>
                      <span className="truncate text-xs font-medium">{activity.title}</span>
                    </div>
                    <time className="shrink-0 text-[10px] text-room-muted">{formatDateTime(activity.updated_at)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote text="Пока нет обновлённых задач или публикаций." />
            )}
          </section>
        </>
      ) : null}

      <footer className="pb-2 pt-8 text-center text-[11px] text-room-muted">
        SOCIAL ROOM <span className="px-1.5">·</span> Всё для твоих проектов. В одном пространстве.
      </footer>
    </>
  );
}

function StatCard({
  label,
  icon: Icon,
  value,
  color,
}: {
  label: string;
  icon: typeof UsersRound;
  value: number;
  color: string;
}) {
  return (
    <article className="rounded-2xl border border-room-line bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <span className={`flex size-10 items-center justify-center rounded-xl ${color} text-room-ink`}>
          <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
        </span>
        <span className="text-2xl font-semibold">{value.toLocaleString("ru-RU")}</span>
      </div>
      <h3 className="mt-5 text-[13px] font-semibold">{label}</h3>
    </article>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="mt-6 rounded-xl bg-room-canvas/70 px-4 py-8 text-center text-xs text-room-muted">{text}</p>;
}
