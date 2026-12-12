import { useEffect, useMemo, useState } from "react";
import {
  CheckSquare2,
  CircleCheck,
  CircleDashed,
  Clock3,
  MessageCircleMore,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { FormEvent } from "react";
import type { Database, TaskPriority, TaskStatus } from "../types/database";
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

type Task = Database["public"]["Tables"]["tasks"]["Row"];
type Client = Database["public"]["Tables"]["clients"]["Row"];
type TaskForm = {
  title: string;
  description: string;
  client_id: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string;
};

const taskColumns: {
  status: TaskStatus;
  title: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { status: "todo", title: "Нужно сделать", icon: CircleDashed, color: "bg-room-butter" },
  { status: "in_progress", title: "В работе", icon: Clock3, color: "bg-room-lavender" },
  { status: "review", title: "На согласовании", icon: MessageCircleMore, color: "bg-room-rose" },
  { status: "done", title: "Готово", icon: CircleCheck, color: "bg-room-mint" },
];
const statusLabels: Record<TaskStatus, string> = {
  todo: "Нужно сделать",
  in_progress: "В работе",
  review: "На согласовании",
  done: "Готово",
};
const priorityLabels: Record<TaskPriority, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};
const priorityStyles: Record<TaskPriority, string> = {
  low: "bg-room-canvas text-room-muted",
  medium: "bg-room-butter text-room-ink",
  high: "bg-room-rose text-room-ink",
};
const emptyForm: TaskForm = {
  title: "",
  description: "",
  client_id: "",
  status: "todo",
  priority: "medium",
  deadline: "",
};

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [taskResult, clientResult] = await Promise.all([
        supabase.from("tasks").select("*").order("status").order("position"),
        supabase.from("clients").select("*").order("name"),
      ]);
      if (taskResult.error) throw taskResult.error;
      if (clientResult.error) throw clientResult.error;
      setTasks(taskResult.data);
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

  const groupedTasks = useMemo(
    () =>
      taskColumns.map((column) => ({
        ...column,
        tasks: tasks.filter((task) => task.status === column.status),
      })),
    [tasks],
  );

  function openCreateForm() {
    setEditingTask(null);
    setForm(emptyForm);
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function openEditForm(task: Task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description ?? "",
      client_id: task.client_id ?? "",
      status: task.status,
      priority: task.priority,
      deadline: toDateTimeLocal(task.deadline),
    });
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function nextPosition(status: TaskStatus, excludingTaskId?: string): number {
    return (
      Math.max(
        -1,
        ...tasks
          .filter(
            (task) =>
              task.status === status && task.id !== excludingTaskId,
          )
          .map((task) => task.position),
      ) + 1
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("Сессия не найдена. Войдите снова.");
      return;
    }
    if (!form.title.trim()) {
      setError("Укажите название задачи.");
      return;
    }
    const position =
      editingTask && editingTask.status === form.status
        ? editingTask.position
        : nextPosition(form.status, editingTask?.id);

    setError(null);
    setIsSaving(true);
    const payload = {
      title: form.title.trim(),
      description: optionalValue(form.description),
      client_id: optionalValue(form.client_id),
      status: form.status,
      priority: form.priority,
      deadline: toIsoOrNull(form.deadline),
      position,
    };
    try {
      const supabase = getSupabaseClient();
      const result = editingTask
        ? await supabase
            .from("tasks")
            .update(payload)
            .eq("id", editingTask.id)
            .select("id")
            .single()
        : await supabase
            .from("tasks")
            .insert({ ...payload, owner_id: user.id })
            .select("id")
            .single();
      if (result.error) throw result.error;
      setIsFormOpen(false);
      setEditingTask(null);
      await loadData();
      setNotice(editingTask ? "Задача обновлена." : "Задача создана.");
    } catch (saveError) {
      setError(getDataErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function moveTask(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    setError(null);
    setNotice(null);
    try {
      const { error: updateError } = await getSupabaseClient()
        .from("tasks")
        .update({ status, position: nextPosition(status, task.id) })
        .eq("id", task.id)
        .select("id")
        .single();
      if (updateError) throw updateError;
      await loadData();
      setNotice(`Задача перемещена: ${statusLabels[status].toLocaleLowerCase("ru")}.`);
    } catch (moveError) {
      setError(getDataErrorMessage(moveError));
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from("tasks")
        .delete()
        .eq("id", task.id)
        .select("id")
        .single();
      if (deleteError) throw deleteError;
      if (editingTask?.id === task.id) {
        setIsFormOpen(false);
        setEditingTask(null);
      }
      await loadData();
      setNotice("Задача удалена.");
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
            Задачи
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
            Держите работу по проектам в поле зрения на Kanban-доске.
          </p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink"
          onClick={openCreateForm}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Новая задача
        </button>
      </div>

      {error && <div className="mb-4 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm" role="alert"><p>{error}</p><button className="mt-2 font-semibold underline" onClick={() => void loadData()} type="button">Обновить задачи</button></div>}
      {notice && <p className="mb-4 rounded-xl bg-room-mint/60 px-4 py-3 text-sm" role="status">{notice}</p>}

      {isLoading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">
          Загружаем задачи…
        </p>
      ) : !hasLoadedData ? (
        <div className="py-16 text-center text-sm text-room-muted">
          <p>Задачи не удалось загрузить. Исправьте ошибку выше и повторите запрос.</p>
          <button className="mt-3 font-semibold text-room-purple underline" onClick={() => void loadData()} type="button">Повторить</button>
        </div>
      ) : (
        <section aria-label="Колонки доски задач" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {groupedTasks.map(({ status, title, icon: Icon, color, tasks: columnTasks }) => (
            <article className="min-h-64 min-w-0 rounded-2xl border border-room-line bg-white p-4 shadow-soft" key={status}>
              <header className="flex items-center justify-between gap-3 border-b border-room-line pb-4">
                <div className="flex items-center gap-2.5">
                  <span className={`flex size-8 items-center justify-center rounded-lg ${color} text-room-ink`}>
                    <Icon aria-hidden="true" size={16} />
                  </span>
                  <h2 className="text-xs font-semibold">{title}</h2>
                </div>
                <span className="rounded-full bg-room-canvas px-2 py-1 text-[10px] text-room-muted">
                  {columnTasks.length}
                </span>
              </header>
              {columnTasks.length ? (
                <ul className="min-w-0 space-y-3 pt-4">
                  {columnTasks.map((task) => {
                    const overdue =
                      task.status !== "done" &&
                      !!task.deadline &&
                      new Date(task.deadline).getTime() < Date.now();
                    const clientName = clients.find((client) => client.id === task.client_id)?.name;
                    return (
                      <li className="min-w-0 rounded-xl border border-room-line p-3" key={task.id}>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="min-w-0 break-words text-xs font-semibold leading-5">{task.title}</h3>
                          <div className="flex shrink-0">
                            <button aria-label={`Изменить ${task.title}`} className="rounded-md p-1.5 text-room-muted hover:bg-room-canvas" onClick={() => openEditForm(task)} type="button">
                              <Pencil aria-hidden="true" size={14} />
                            </button>
                            <button aria-label={`Удалить ${task.title}`} className="rounded-md p-1.5 text-room-muted hover:bg-room-rose" onClick={() => void handleDelete(task)} type="button">
                              <Trash2 aria-hidden="true" size={14} />
                            </button>
                          </div>
                        </div>
                        {task.description && <p className="mt-2 line-clamp-3 break-words text-[11px] leading-4 text-room-muted">{task.description}</p>}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-1 text-[9px] font-medium ${priorityStyles[task.priority]}`}>
                            Приоритет: {priorityLabels[task.priority]}
                          </span>
                          {clientName && <span className="min-w-0 break-words rounded-full bg-room-canvas px-2 py-1 text-[9px] text-room-muted">{clientName}</span>}
                        </div>
                        <p className={`mt-2 text-[10px] ${overdue ? "font-semibold text-red-700" : "text-room-muted"}`}>
                          {overdue ? "Просрочено · " : "Срок · "}{formatDateTime(task.deadline)}
                        </p>
                        <label className="mt-3 block text-[10px] font-medium text-room-muted">
                          Переместить
                          <select
                            aria-label={`Статус задачи ${task.title}`}
                            className="mt-1 w-full rounded-lg border border-room-line bg-white px-2 py-2 text-[11px] text-room-ink"
                            onChange={(event) => void moveTask(task, event.target.value as TaskStatus)}
                            value={task.status}
                          >
                            {taskColumns.map((column) => <option key={column.status} value={column.status}>{column.title}</option>)}
                          </select>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex min-h-44 flex-col items-center justify-center px-3 text-center">
                  <CheckSquare2 aria-hidden="true" className="text-room-line" size={21} />
                  <p className="mt-3 text-xs font-medium text-room-muted">Пока нет задач</p>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {isFormOpen && (
        <Modal onClose={() => setIsFormOpen(false)} title={editingTask ? "Редактировать задачу" : "Новая задача"}>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-xs font-semibold">
              Название *
              <input autoFocus className="mt-2 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal" maxLength={200} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required value={form.title} />
            </label>
            <label className="block text-xs font-semibold">
              Описание
              <textarea className="mt-2 min-h-24 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={3} value={form.description} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                Клиент
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, client_id: event.target.value }))} value={form.client_id}>
                  <option value="">Без клиента</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Статус
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as TaskStatus }))} value={form.status}>
                  {taskColumns.map((column) => <option key={column.status} value={column.status}>{column.title}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Приоритет
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as TaskPriority }))} value={form.priority}>
                  <option value="low">Низкий</option>
                  <option value="medium">Средний</option>
                  <option value="high">Высокий</option>
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Дедлайн
                <input className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))} type="datetime-local" value={form.deadline} />
              </label>
            </div>
            {error && <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">{error}</p>}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-room-line pt-4 sm:flex-row">
              {editingTask ? (
                <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-room-rose px-4 py-3 text-sm font-semibold hover:bg-room-rose/60" onClick={() => void handleDelete(editingTask)} type="button">
                  <Trash2 aria-hidden="true" size={15} /> Удалить
                </button>
              ) : <span />}
              <div className="flex justify-end gap-3">
                <button className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas" onClick={() => setIsFormOpen(false)} type="button">Отмена</button>
                <button className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60" disabled={isSaving} type="submit">{isSaving ? "Сохраняем…" : editingTask ? "Сохранить" : "Создать"}</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
