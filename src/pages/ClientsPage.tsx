import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { FormEvent } from "react";
import type { ClientStatus, Database } from "../types/database";
import Modal from "../components/feedback/Modal";
import { getDataErrorMessage, optionalValue } from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";
import { useAuth } from "../features/auth/AuthProvider";

type Client = Database["public"]["Tables"]["clients"]["Row"];
type ClientForm = Pick<
  Client,
  | "name"
  | "niche"
  | "description"
  | "social_network"
  | "account_url"
  | "contact_name"
  | "contact_info"
  | "start_date"
  | "status"
>;
type StatusFilter = "all" | ClientStatus;

const emptyForm: ClientForm = {
  name: "",
  niche: "",
  description: "",
  social_network: "",
  account_url: "",
  contact_name: "",
  contact_info: "",
  start_date: "",
  status: "active",
};

const statusLabels: Record<ClientStatus, string> = {
  active: "Активный",
  paused: "Приостановлен",
  completed: "Завершён",
};

const statusStyles: Record<ClientStatus, string> = {
  active: "bg-room-mint text-room-ink",
  paused: "bg-room-butter text-room-ink",
  completed: "bg-room-canvas text-room-muted",
};

export default function ClientsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientForm>(emptyForm);

  async function loadClients() {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await getSupabaseClient()
        .from("clients")
        .select("*")
        .order("name");
      if (queryError) {
        throw queryError;
      }
      setClients(data);
      setHasLoadedData(true);
    } catch (loadError) {
      setError(getDataErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadClients();
  }, []);

  const visibleClients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru");
    return clients.filter((client) => {
      const matchesName = client.name.toLocaleLowerCase("ru").includes(query);
      return (
        matchesName &&
        (statusFilter === "all" || client.status === statusFilter)
      );
    });
  }, [clients, search, statusFilter]);

  function openCreateForm() {
    setEditingClient(null);
    setForm(emptyForm);
    setIsFormOpen(true);
    setError(null);
    setNotice(null);
  }

  function openEditForm(client: Client) {
    setEditingClient(client);
    setIsFormOpen(true);
    setForm({
      name: client.name,
      niche: client.niche ?? "",
      description: client.description ?? "",
      social_network: client.social_network ?? "",
      account_url: client.account_url ?? "",
      contact_name: client.contact_name ?? "",
      contact_info: client.contact_info ?? "",
      start_date: client.start_date ?? "",
      status: client.status,
    });
    setError(null);
    setNotice(null);
  }

  function updateForm<K extends keyof ClientForm>(
    key: K,
    value: ClientForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("Сессия не найдена. Войдите снова.");
      return;
    }
    const name = form.name.trim();
    if (!name) {
      setError("Укажите название бренда.");
      return;
    }

    setError(null);
    setIsSaving(true);
    const payload = {
      name,
      niche: optionalValue(form.niche),
      description: optionalValue(form.description),
      social_network: optionalValue(form.social_network),
      account_url: optionalValue(form.account_url),
      contact_name: optionalValue(form.contact_name),
      contact_info: optionalValue(form.contact_info),
      start_date: form.start_date || null,
      status: form.status,
    };

    try {
      const client = getSupabaseClient();
      const result = editingClient
        ? await client
            .from("clients")
            .update(payload)
            .eq("id", editingClient.id)
            .select("id")
            .single()
        : await client
            .from("clients")
            .insert({ ...payload, owner_id: user.id })
            .select("id")
            .single();
      if (result.error) {
        throw result.error;
      }
      setIsFormOpen(false);
      setEditingClient(null);
      setNotice(editingClient ? "Изменения сохранены." : "Клиент добавлен.");
      await loadClients();
    } catch (saveError) {
      setError(getDataErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(client: Client) {
    if (
      !window.confirm(
        `Удалить клиента «${client.name}»? Его задачи, публикации и отчёты будут удалены, а идеи останутся без привязки.`,
      )
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from("clients")
        .delete()
        .eq("id", client.id)
        .select("id")
        .single();
      if (deleteError) {
        throw deleteError;
      }
      setNotice("Клиент удалён.");
      await loadClients();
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
            Клиенты
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
            Проекты, контакты и рабочая информация в одном месте.
          </p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white transition hover:bg-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
          onClick={openCreateForm}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Добавить клиента
        </button>
      </div>

      {error && (
        <div
          className="mb-4 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm"
          role="alert"
        >
          <p>{error}</p>
          <button className="mt-2 font-semibold underline" onClick={() => void loadClients()} type="button">Обновить список</button>
        </div>
      )}
      {notice && (
        <p
          className="mb-4 rounded-xl bg-room-mint/60 px-4 py-3 text-sm"
          role="status"
        >
          {notice}
        </p>
      )}

      <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-room-line bg-white p-4 shadow-soft sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-room-muted"
            size={17}
          />
          <input
            aria-label="Поиск по названию"
            className="w-full rounded-xl border border-room-line py-3 pl-10 pr-3 text-sm outline-none focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Найти клиента"
            value={search}
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-room-muted">
          Статус
          <select
            className="rounded-xl border border-room-line bg-white px-3 py-3 text-sm text-room-ink outline-none focus:border-room-purple"
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            value={statusFilter}
          >
            <option value="all">Все статусы</option>
            <option value="active">Активные</option>
            <option value="paused">Приостановленные</option>
            <option value="completed">Завершённые</option>
          </select>
        </label>
      </section>

      {isLoading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">
          Загружаем клиентов…
        </p>
      ) : !hasLoadedData ? (
        <div className="py-16 text-center text-sm text-room-muted">
          <p>Клиентов не удалось загрузить. Исправьте ошибку выше и повторите запрос.</p>
          <button className="mt-3 font-semibold text-room-purple underline" onClick={() => void loadClients()} type="button">Повторить</button>
        </div>
      ) : visibleClients.length === 0 ? (
        <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-room-line bg-white px-6 py-10 text-center shadow-soft">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-room-lavender text-room-purple">
            <UsersRound aria-hidden="true" size={25} />
          </span>
          <h2 className="mt-5 text-base font-semibold">
            {clients.length === 0
              ? "Список клиентов пока пуст"
              : "Клиенты не найдены"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-room-muted">
            {clients.length === 0
              ? "Добавьте первого клиента, чтобы начать собирать рабочие материалы."
              : "Попробуйте изменить поисковый запрос или фильтр статуса."}
          </p>
        </section>
      ) : (
        <section
          aria-label="Список клиентов"
          className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3"
        >
          {visibleClients.map((client) => (
            <article
              className="min-w-0 rounded-2xl border border-room-line bg-white p-5 shadow-soft"
              key={client.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-room-lavender text-room-purple">
                    <BriefcaseBusiness aria-hidden="true" size={19} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">
                      {client.name}
                    </h2>
                    <p className="mt-1 truncate text-xs text-room-muted">
                      {client.niche || "Ниша не указана"}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[client.status]}`}
                >
                  {statusLabels[client.status]}
                </span>
              </div>

              {client.description && (
                <p className="mt-4 line-clamp-2 text-xs leading-5 text-room-muted">
                  {client.description}
                </p>
              )}
              <div className="mt-4 space-y-2 text-xs text-room-muted">
                {client.social_network && (
                  <p>{client.social_network}</p>
                )}
                {client.contact_name && <p>{client.contact_name}</p>}
                {client.contact_info && (
                  <p className="flex min-w-0 items-center gap-2 break-all">
                    <Mail aria-hidden="true" size={14} />
                    {client.contact_info}
                  </p>
                )}
                {client.start_date && (
                  <p className="flex items-center gap-2">
                    <CalendarDays aria-hidden="true" size={14} />
                    Сотрудничество с {client.start_date}
                  </p>
                )}
              </div>

              <footer className="mt-5 flex items-center justify-between border-t border-room-line pt-4">
                <Link
                  className="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-room-purple hover:text-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
                  to={`/clients/${client.id}`}
                >
                  Открыть проект
                  <ArrowUpRight aria-hidden="true" size={14} />
                </Link>
                <div className="flex gap-1">
                  <button
                    aria-label={`Редактировать ${client.name}`}
                    className="rounded-lg p-2 text-room-muted hover:bg-room-canvas hover:text-room-purple focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
                    onClick={() => openEditForm(client)}
                    type="button"
                  >
                    <Pencil aria-hidden="true" size={15} />
                  </button>
                  <button
                    aria-label={`Удалить ${client.name}`}
                    className="rounded-lg p-2 text-room-muted hover:bg-room-rose hover:text-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
                    onClick={() => void handleDelete(client)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={15} />
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </section>
      )}

      {isFormOpen && (
        <Modal
          onClose={() => setIsFormOpen(false)}
          title={editingClient ? "Редактировать клиента" : "Новый клиент"}
        >
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-xs font-semibold">
              Название бренда *
              <input
                autoFocus
                className="mt-2 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal outline-none focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                maxLength={150}
                onChange={(event) => updateForm("name", event.target.value)}
                required
                value={form.name}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Ниша"
                onChange={(value) => updateForm("niche", value)}
                value={form.niche ?? ""}
              />
              <TextField
                label="Социальная сеть"
                onChange={(value) => updateForm("social_network", value)}
                value={form.social_network ?? ""}
              />
              <TextField
                label="Ссылка на аккаунт"
                onChange={(value) => updateForm("account_url", value)}
                type="url"
                value={form.account_url ?? ""}
              />
              <TextField
                label="Контактное лицо"
                onChange={(value) => updateForm("contact_name", value)}
                value={form.contact_name ?? ""}
              />
              <TextField
                label="Контактная информация"
                onChange={(value) => updateForm("contact_info", value)}
                value={form.contact_info ?? ""}
              />
              <label className="block text-xs font-semibold">
                Дата начала
                <input
                  className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal outline-none focus:border-room-purple"
                  onChange={(event) =>
                    updateForm("start_date", event.target.value)
                  }
                  type="date"
                  value={form.start_date ?? ""}
                />
              </label>
              <label className="block text-xs font-semibold">
                Статус
                <select
                  className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal outline-none focus:border-room-purple"
                  onChange={(event) =>
                    updateForm("status", event.target.value as ClientStatus)
                  }
                  value={form.status}
                >
                  <option value="active">Активный</option>
                  <option value="paused">Приостановлен</option>
                  <option value="completed">Завершён</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Описание проекта
              <textarea
                className="mt-2 min-h-24 w-full resize-y rounded-xl border border-room-line px-4 py-3 text-sm font-normal outline-none focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                rows={3}
                value={form.description ?? ""}
              />
            </label>
            {error && (
              <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-room-line pt-4">
              <button
                className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas"
                onClick={() => setIsFormOpen(false)}
                type="button"
              >
                Отмена
              </button>
              <button
                className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving
                  ? "Сохраняем…"
                  : editingClient
                    ? "Сохранить"
                    : "Добавить клиента"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "url";
}) {
  return (
    <label className="block text-xs font-semibold">
      {label}
      <input
        className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal outline-none focus:border-room-purple"
        maxLength={300}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  );
}
