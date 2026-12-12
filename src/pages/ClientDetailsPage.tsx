import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckSquare2,
  Globe2,
  Mail,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Database } from "../types/database";
import { formatDate, formatDateTime, getDataErrorMessage } from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";

type Client = Database["public"]["Tables"]["clients"]["Row"];
type Task = Database["public"]["Tables"]["tasks"]["Row"];
type Post = Database["public"]["Tables"]["content_posts"]["Row"];
type Report = Database["public"]["Tables"]["reports"]["Row"];

export default function ClientDetailsPage() {
  const { clientId } = useParams();
  const [client, setClient] = useState<Client | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadClient() {
      if (!clientId) {
        setError("Не указан идентификатор клиента.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const supabase = getSupabaseClient();
        const { data: clientData, error: clientError } = await supabase
          .from("clients")
          .select("*")
          .eq("id", clientId)
          .maybeSingle();
        if (clientError) {
          throw clientError;
        }
        if (!clientData) {
          throw new Error("Клиент не найден или у вас нет доступа.");
        }

        const [taskResult, postResult, reportResult] = await Promise.all([
          supabase
            .from("tasks")
            .select("*")
            .eq("client_id", clientId)
            .order("position"),
          supabase
            .from("content_posts")
            .select("*")
            .eq("client_id", clientId)
            .order("scheduled_at"),
          supabase
            .from("reports")
            .select("*")
            .eq("client_id", clientId)
            .order("period_end", { ascending: false }),
        ]);
        if (taskResult.error) throw taskResult.error;
        if (postResult.error) throw postResult.error;
        if (reportResult.error) throw reportResult.error;

        if (active) {
          setClient(clientData);
          setTasks(taskResult.data);
          setPosts(postResult.data);
          setReports(reportResult.data);
        }
      } catch (loadError) {
        if (active) {
          setError(getDataErrorMessage(loadError));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadClient();
    return () => {
      active = false;
    };
  }, [clientId]);

  return (
    <div>
      <Link
        to="/clients"
        className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-room-purple hover:text-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        К списку клиентов
      </Link>

      {isLoading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">
          Загружаем карточку клиента…
        </p>
      ) : error ? (
        <p
          className="rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm"
          role="alert"
        >
          Не удалось открыть клиента: {error}
        </p>
      ) : client ? (
        <>
          <div className="mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
                Карточка клиента
              </p>
              <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-[38px]">
                {client.name}
              </h1>
              <p className="mt-3 break-words text-sm text-room-muted">
                {client.niche || "Ниша не указана"}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-room-line bg-white p-5 shadow-soft sm:p-7">
            <h2 className="text-sm font-semibold">О проекте</h2>
            {client.description && (
              <p className="mt-3 max-w-3xl break-words whitespace-pre-wrap text-sm leading-6 text-room-muted">
                {client.description}
              </p>
            )}
            <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail
                icon={Globe2}
                label="Социальная сеть"
                value={client.social_network}
              />
              <Detail
                icon={UserRound}
                label="Контактное лицо"
                value={client.contact_name}
              />
              <Detail
                icon={Mail}
                label="Контактная информация"
                value={client.contact_info}
              />
              <Detail
                icon={CalendarDays}
                label="Начало сотрудничества"
                value={formatDate(client.start_date)}
              />
              <Detail
                icon={CheckSquare2}
                label="Статус"
                value={
                  client.status === "active"
                    ? "Активный"
                    : client.status === "paused"
                      ? "Приостановлен"
                      : "Завершён"
                }
              />
              {client.account_url && (
                <div>
                  <dt className="text-xs text-room-muted">Ссылка на аккаунт</dt>
                  <dd className="mt-1 break-all text-sm">
                    <a
                      className="font-medium text-room-purple underline-offset-2 hover:underline"
                      href={client.account_url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {client.account_url}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="mt-5 grid gap-5 xl:grid-cols-3">
            <RelatedList
              icon={CheckSquare2}
              title="Задачи"
              emptyText="У клиента пока нет задач."
              count={tasks.length}
            >
              {tasks.map((task) => (
                <li className="min-w-0 rounded-xl bg-room-canvas p-3" key={task.id}>
                  <p className="break-words text-xs font-semibold">{task.title}</p>
                  <p className="mt-1 break-words text-[11px] text-room-muted">
                    {taskStatusLabel(task.status)} ·{" "}
                    {formatDateTime(task.deadline)}
                  </p>
                </li>
              ))}
            </RelatedList>
            <RelatedList
              icon={CalendarDays}
              title="Публикации"
              emptyText="У клиента пока нет публикаций."
              count={posts.length}
            >
              {posts.map((post) => (
                <li className="min-w-0 rounded-xl bg-room-canvas p-3" key={post.id}>
                  <p className="break-words text-xs font-semibold">{post.title}</p>
                  <p className="mt-1 break-words text-[11px] text-room-muted">
                    {formatDateTime(post.scheduled_at)} · {postStatusLabel(post.status)}
                  </p>
                </li>
              ))}
            </RelatedList>
            <RelatedList
              icon={BarChart3}
              title="Отчёты"
              emptyText="У клиента пока нет отчётов."
              count={reports.length}
            >
              {reports.map((report) => (
                <li className="min-w-0 rounded-xl bg-room-canvas p-3" key={report.id}>
                  <p className="break-words text-xs font-semibold">
                    {formatDate(report.period_start)} — {formatDate(report.period_end)}
                  </p>
                  <p className="mt-1 text-[11px] text-room-muted">
                    Охват: {report.reach.toLocaleString("ru-RU")}
                  </p>
                </li>
              ))}
            </RelatedList>
          </section>
        </>
      ) : null}
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon aria-hidden="true" className="mt-0.5 text-room-purple" size={15} />
      <div className="min-w-0">
        <dt className="text-xs text-room-muted">{label}</dt>
        <dd className="mt-1 break-words text-sm">{value || "Не указано"}</dd>
      </div>
    </div>
  );
}

function RelatedList({
  icon: Icon,
  title,
  emptyText,
  count,
  children,
}: {
  icon: LucideIcon;
  title: string;
  emptyText: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-room-line bg-white p-5 shadow-soft">
      <header className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon aria-hidden="true" className="text-room-purple" size={17} />
          {title}
        </h2>
        <span className="rounded-full bg-room-canvas px-2.5 py-1 text-[10px] text-room-muted">
          {count}
        </span>
      </header>
      {count ? (
        <ul className="mt-4 min-w-0 space-y-2">{children}</ul>
      ) : (
        <p className="mt-4 text-xs leading-5 text-room-muted">{emptyText}</p>
      )}
    </article>
  );
}

function taskStatusLabel(status: Task["status"]): string {
  return {
    todo: "Нужно сделать",
    in_progress: "В работе",
    review: "На согласовании",
    done: "Готово",
  }[status];
}

function postStatusLabel(status: Post["status"]): string {
  return {
    idea: "Идея",
    in_progress: "В разработке",
    review: "На согласовании",
    ready: "Готово",
    published: "Опубликовано",
  }[status];
}
