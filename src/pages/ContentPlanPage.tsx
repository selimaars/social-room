import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  FilePenLine,
  Lightbulb,
  MessageCircleMore,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { FormEvent } from "react";
import type { ContentFormat, ContentStatus, Database } from "../types/database";
import Modal from "../components/feedback/Modal";
import {
  formatDateTime,
  getDataErrorMessage,
  optionalValue,
  toDateTimeLocal,
  toIsoOrNull,
} from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";
import { useAuth } from "../features/auth/AuthProvider";

type ViewMode = "month" | "list";
type Post = Database["public"]["Tables"]["content_posts"]["Row"];
type Client = Database["public"]["Tables"]["clients"]["Row"];
type PostForm = {
  title: string;
  text: string;
  client_id: string;
  social_network: string;
  format: ContentFormat;
  status: ContentStatus;
  scheduled_at: string;
  materials_url: string;
};

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const formatLabels: Record<ContentFormat, string> = {
  reels: "Reels",
  story: "Stories",
  post: "Пост",
  carousel: "Карусель",
  video: "Видео",
};
const statusDetails: Record<
  ContentStatus,
  { label: string; icon: LucideIcon; style: string }
> = {
  idea: { label: "Идея", icon: Lightbulb, style: "bg-room-butter text-room-ink" },
  in_progress: {
    label: "В разработке",
    icon: FilePenLine,
    style: "bg-room-lavender text-room-purple",
  },
  review: {
    label: "На согласовании",
    icon: MessageCircleMore,
    style: "bg-room-rose text-room-ink",
  },
  ready: {
    label: "Готово",
    icon: CircleCheck,
    style: "bg-room-mint text-room-ink",
  },
  published: {
    label: "Опубликовано",
    icon: Send,
    style: "bg-room-purple text-white",
  },
};
const emptyForm: PostForm = {
  title: "",
  text: "",
  client_id: "",
  social_network: "",
  format: "post",
  status: "idea",
  scheduled_at: "",
  materials_url: "",
};

export default function ContentPlanPage() {
  const { user } = useAuth();
  const [view, setView] = useState<ViewMode>("month");
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [posts, setPosts] = useState<Post[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [form, setForm] = useState<PostForm>(emptyForm);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [postResult, clientResult] = await Promise.all([
        supabase.from("content_posts").select("*").order("scheduled_at"),
        supabase.from("clients").select("*").order("name"),
      ]);
      if (postResult.error) throw postResult.error;
      if (clientResult.error) throw clientResult.error;
      setPosts(postResult.data);
      setClients(clientResult.data);
      setHasLoadedData(true);
    } catch (loadError) {
      setError(getDataErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const monthLabel = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(month);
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

  const monthPosts = useMemo(
    () =>
      posts.filter((post) => {
        if (!post.scheduled_at) return false;
        const date = new Date(post.scheduled_at);
        return (
          date.getFullYear() === month.getFullYear() &&
          date.getMonth() === month.getMonth()
        );
      }),
    [posts, month],
  );

  function postsForDay(day: number) {
    return monthPosts.filter(
      (post) => new Date(post.scheduled_at as string).getDate() === day,
    );
  }

  function changeMonth(amount: number) {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  }

  function openCreateForm(scheduledDay?: number) {
    setEditingPost(null);
    const initial = { ...emptyForm };
    if (scheduledDay) {
      const selectedDate = new Date(
        month.getFullYear(),
        month.getMonth(),
        scheduledDay,
        12,
      );
      initial.scheduled_at = toDateTimeLocal(selectedDate.toISOString());
    }
    setForm(initial);
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function openEditForm(post: Post) {
    setEditingPost(post);
    setForm({
      title: post.title,
      text: post.text ?? "",
      client_id: post.client_id ?? "",
      social_network: post.social_network,
      format: post.format,
      status: post.status,
      scheduled_at: toDateTimeLocal(post.scheduled_at),
      materials_url: post.materials_url ?? "",
    });
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("Сессия не найдена. Войдите снова.");
      return;
    }
    if (!form.title.trim() || !form.social_network.trim()) {
      setError("Укажите тему публикации и социальную сеть.");
      return;
    }

    setError(null);
    setIsSaving(true);
    const payload = {
      title: form.title.trim(),
      text: optionalValue(form.text),
      client_id: optionalValue(form.client_id),
      social_network: form.social_network.trim(),
      format: form.format,
      status: form.status,
      scheduled_at: toIsoOrNull(form.scheduled_at),
      materials_url: optionalValue(form.materials_url),
    };
    try {
      const supabase = getSupabaseClient();
      const result = editingPost
        ? await supabase
            .from("content_posts")
            .update(payload)
            .eq("id", editingPost.id)
            .select("id")
            .single()
        : await supabase
            .from("content_posts")
            .insert({ ...payload, owner_id: user.id })
            .select("id")
            .single();
      if (result.error) throw result.error;
      setIsFormOpen(false);
      setEditingPost(null);
      await loadData();
      setNotice(editingPost ? "Публикация обновлена." : "Публикация создана.");
    } catch (saveError) {
      setError(getDataErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(post: Post) {
    if (!window.confirm(`Удалить публикацию «${post.title}»?`)) return;
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from("content_posts")
        .delete()
        .eq("id", post.id)
        .select("id")
        .single();
      if (deleteError) throw deleteError;
      if (editingPost?.id === post.id) {
        setIsFormOpen(false);
        setEditingPost(null);
      }
      await loadData();
      setNotice("Публикация удалена.");
    } catch (deleteError) {
      setError(getDataErrorMessage(deleteError));
    }
  }

  return (
    <div>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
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
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink"
          onClick={() => openCreateForm()}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Новая публикация
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm" role="alert">
          <p>{error}</p>
          <button className="mt-2 font-semibold underline" onClick={() => void loadData()} type="button">Обновить контент-план</button>
        </div>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-room-mint/60 px-4 py-3 text-sm" role="status">
          {notice}
        </p>
      )}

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
          <div className="flex flex-wrap items-center gap-2">
            <div aria-label="Вид контент-плана" className="inline-flex rounded-xl bg-room-canvas p-1">
              {(["month", "list"] as const).map((mode) => (
                <button
                  aria-pressed={view === mode}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                    view === mode ? "bg-white text-room-purple shadow-soft" : "text-room-muted"
                  }`}
                  key={mode}
                  onClick={() => setView(mode)}
                  type="button"
                >
                  {mode === "month" ? (
                    <CalendarDays aria-hidden="true" size={15} />
                  ) : (
                    <ClipboardList aria-hidden="true" size={15} />
                  )}
                  {mode === "month" ? "Месяц" : "Список"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoading ? (
          <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">
            Загружаем публикации…
          </p>
        ) : !hasLoadedData ? (
          <div className="py-16 text-center text-sm text-room-muted">
            <p>Контент-план не удалось загрузить. Исправьте ошибку выше и повторите запрос.</p>
            <button className="mt-3 font-semibold text-room-purple underline" onClick={() => void loadData()} type="button">Повторить</button>
          </div>
        ) : view === "month" ? (
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <button
                aria-label="Предыдущий месяц"
                className="rounded-lg p-2 text-room-muted hover:bg-room-canvas"
                onClick={() => changeMonth(-1)}
                type="button"
              >
                <ArrowLeft aria-hidden="true" size={17} />
              </button>
              <p className="text-sm font-semibold capitalize">{monthLabel}</p>
              <button
                aria-label="Следующий месяц"
                className="rounded-lg p-2 text-room-muted hover:bg-room-canvas"
                onClick={() => changeMonth(1)}
                type="button"
              >
                <ArrowRight aria-hidden="true" size={17} />
              </button>
            </div>
            <div className="grid grid-cols-7 border-b border-room-line pb-2 text-center text-[11px] font-semibold text-room-muted">
              {weekdays.map((day) => <span key={day}>{day}</span>)}
            </div>
            <div className="grid grid-cols-7">
              {calendarDays.map((day, index) => (
                <div
                  className="min-h-24 border-b border-r border-room-line p-1.5 last:border-r-0 sm:min-h-32 sm:p-2"
                  key={`${month.getFullYear()}-${month.getMonth()}-${index}`}
                >
                  {day !== null && (
                    <>
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex size-7 items-center justify-center rounded-full text-xs ${
                            day === new Date().getDate() &&
                            month.getFullYear() === new Date().getFullYear() &&
                            month.getMonth() === new Date().getMonth()
                              ? "bg-room-purple font-semibold text-white"
                              : "text-room-ink"
                          }`}
                        >
                          {day}
                        </span>
                        <button
                          aria-label={`Добавить публикацию ${day} ${monthLabel}`}
                          className="rounded-md p-1 text-room-muted hover:bg-room-lavender hover:text-room-purple"
                          onClick={() => openCreateForm(day)}
                          type="button"
                        >
                          <Plus aria-hidden="true" size={14} />
                        </button>
                      </div>
                      <div className="mt-1 space-y-1">
                        {postsForDay(day).map((post) => {
                          const detail = statusDetails[post.status];
                          const StatusIcon = detail.icon;
                          return (
                            <button
                              className={`flex w-full items-center gap-1 truncate rounded-md px-1.5 py-1 text-left text-[9px] font-medium sm:text-[10px] ${detail.style}`}
                              key={post.id}
                              onClick={() => openEditForm(post)}
                              title={`${post.title} — ${detail.label}`}
                              type="button"
                            >
                              <StatusIcon aria-hidden="true" className="shrink-0" size={12} />
                              <span className="truncate">{post.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            {monthPosts.length === 0 && (
              <p className="py-5 text-center text-xs text-room-muted">
                На этот месяц публикаций пока нет.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6">
            {posts.length === 0 ? (
              <p className="rounded-xl bg-room-canvas/70 px-5 py-10 text-center text-sm text-room-muted">
                Публикаций пока нет. Создайте первую запись.
              </p>
            ) : (
              <ul className="space-y-3">
                {posts.map((post) => {
                  const detail = statusDetails[post.status];
                  const StatusIcon = detail.icon;
                  return (
                    <li
                      className="flex flex-col justify-between gap-3 rounded-xl border border-room-line p-4 sm:flex-row sm:items-center"
                      key={post.id}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold">{post.title}</h3>
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${detail.style}`}>
                            <StatusIcon aria-hidden="true" size={12} />
                            {detail.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-room-muted">
                          {clients.find((client) => client.id === post.client_id)?.name ?? "Без клиента"}
                          {" · "}{post.social_network} · {formatLabels[post.format]}
                          {" · "}{formatDateTime(post.scheduled_at)}
                        </p>
                      </div>
                      <PostActions post={post} onEdit={openEditForm} onDelete={handleDelete} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-room-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold">Статусы публикаций</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(statusDetails) as ContentStatus[]).map((status) => {
            const detail = statusDetails[status];
            const StatusIcon = detail.icon;
            return (
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium ${detail.style}`} key={status}>
                <StatusIcon aria-hidden="true" size={14} />
                {detail.label}
              </span>
            );
          })}
        </div>
      </section>

      {isFormOpen && (
        <Modal
          onClose={() => setIsFormOpen(false)}
          title={editingPost ? "Редактировать публикацию" : "Новая публикация"}
        >
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-xs font-semibold">
              Тема *
              <input
                autoFocus
                className="mt-2 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal outline-none focus:border-room-purple"
                maxLength={200}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                required
                value={form.title}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                Клиент
                <select
                  className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal"
                  onChange={(event) => {
                    const selected = clients.find((client) => client.id === event.target.value);
                    setForm((current) => ({
                      ...current,
                      client_id: event.target.value,
                      social_network: current.social_network || selected?.social_network || "",
                    }));
                  }}
                  value={form.client_id}
                >
                  <option value="">Без клиента</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Социальная сеть *
                <input
                  className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal"
                  maxLength={80}
                  onChange={(event) => setForm((current) => ({ ...current, social_network: event.target.value }))}
                  required
                  value={form.social_network}
                />
              </label>
              <label className="block text-xs font-semibold">
                Формат
                <select
                  className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal"
                  onChange={(event) => setForm((current) => ({ ...current, format: event.target.value as ContentFormat }))}
                  value={form.format}
                >
                  {Object.entries(formatLabels).map(([format, label]) => <option key={format} value={format}>{label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Статус
                <select
                  className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal"
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as ContentStatus }))}
                  value={form.status}
                >
                  {(Object.keys(statusDetails) as ContentStatus[]).map((status) => <option key={status} value={status}>{statusDetails[status].label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Дата и время
                <input
                  className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal"
                  onChange={(event) => setForm((current) => ({ ...current, scheduled_at: event.target.value }))}
                  type="datetime-local"
                  value={form.scheduled_at}
                />
              </label>
              <label className="block text-xs font-semibold">
                Ссылка на материалы
                <input
                  className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal"
                  onChange={(event) => setForm((current) => ({ ...current, materials_url: event.target.value }))}
                  type="url"
                  value={form.materials_url}
                />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Текст публикации
              <textarea
                className="mt-2 min-h-28 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal"
                onChange={(event) => setForm((current) => ({ ...current, text: event.target.value }))}
                rows={4}
                value={form.text}
              />
            </label>
            {error && <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">{error}</p>}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-room-line pt-4 sm:flex-row">
              {editingPost ? (
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-room-rose px-4 py-3 text-sm font-semibold text-room-ink hover:bg-room-rose/60"
                  onClick={() => void handleDelete(editingPost)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} /> Удалить
                </button>
              ) : <span />}
              <div className="flex justify-end gap-3">
                <button className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas" onClick={() => setIsFormOpen(false)} type="button">
                  Отмена
                </button>
                <button className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60" disabled={isSaving} type="submit">
                  {isSaving ? "Сохраняем…" : editingPost ? "Сохранить" : "Создать"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function PostActions({
  post,
  onEdit,
  onDelete,
}: {
  post: Post;
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <button aria-label={`Изменить ${post.title}`} className="rounded-lg p-2 text-room-muted hover:bg-room-canvas hover:text-room-purple" onClick={() => onEdit(post)} type="button">
        <Pencil aria-hidden="true" size={15} />
      </button>
      <button aria-label={`Удалить ${post.title}`} className="rounded-lg p-2 text-room-muted hover:bg-room-rose" onClick={() => void onDelete(post)} type="button">
        <Trash2 aria-hidden="true" size={15} />
      </button>
    </div>
  );
}
