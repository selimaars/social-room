import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { FormEvent } from "react";
import type {
  ContentFormat,
  ContentStatus,
  Database,
  IdeaCategory,
} from "../types/database";
import Modal from "../components/feedback/Modal";
import {
  formatDateTime,
  getDataErrorMessage,
  optionalValue,
  toIsoOrNull,
} from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";
import { useAuth } from "../features/auth/AuthProvider";

type Idea = Database["public"]["Tables"]["ideas"]["Row"];
type Client = Database["public"]["Tables"]["clients"]["Row"];
type Post = Database["public"]["Tables"]["content_posts"]["Row"];
type IdeaForm = {
  title: string;
  description: string;
  client_id: string;
  category: IdeaCategory;
  content_post_id: string;
};
type ConversionForm = {
  social_network: string;
  format: ContentFormat;
  scheduled_at: string;
  materials_url: string;
};

const categoryLabels: Record<IdeaCategory, string> = {
  reels: "Reels",
  stories: "Stories",
  carousel: "Карусели",
  post: "Посты",
  advertising: "Рекламные идеи",
};
const formatByCategory: Record<IdeaCategory, ContentFormat> = {
  reels: "reels",
  stories: "story",
  carousel: "carousel",
  post: "post",
  advertising: "post",
};
const emptyForm: IdeaForm = {
  title: "",
  description: "",
  client_id: "",
  category: "reels",
  content_post_id: "",
};

export default function IdeasPage() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<IdeaCategory | "all">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const [form, setForm] = useState<IdeaForm>(emptyForm);
  const [convertingIdea, setConvertingIdea] = useState<Idea | null>(null);
  const [conversionForm, setConversionForm] = useState<ConversionForm>({
    social_network: "",
    format: "reels",
    scheduled_at: "",
    materials_url: "",
  });
  const [isConverting, setIsConverting] = useState(false);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [ideaResult, clientResult, postResult] = await Promise.all([
        supabase.from("ideas").select("*").order("updated_at", { ascending: false }),
        supabase.from("clients").select("*").order("name"),
        supabase.from("content_posts").select("*").order("created_at", { ascending: false }),
      ]);
      if (ideaResult.error) throw ideaResult.error;
      if (clientResult.error) throw clientResult.error;
      if (postResult.error) throw postResult.error;
      setIdeas(ideaResult.data);
      setClients(clientResult.data);
      setPosts(postResult.data);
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

  const visibleIdeas = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru");
    return ideas.filter((idea) => {
      const matchesSearch =
        idea.title.toLocaleLowerCase("ru").includes(query) ||
        (idea.description ?? "").toLocaleLowerCase("ru").includes(query);
      return (
        matchesSearch &&
        (categoryFilter === "all" || idea.category === categoryFilter)
      );
    });
  }, [ideas, search, categoryFilter]);

  function openCreateForm() {
    setEditingIdea(null);
    setForm(emptyForm);
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function openEditForm(idea: Idea) {
    setEditingIdea(idea);
    setForm({
      title: idea.title,
      description: idea.description ?? "",
      client_id: idea.client_id ?? "",
      category: idea.category,
      content_post_id: idea.content_post_id ?? "",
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
    if (!form.title.trim()) {
      setError("Укажите название идеи.");
      return;
    }
    setError(null);
    setIsSaving(true);
    const payload = {
      title: form.title.trim(),
      description: optionalValue(form.description),
      client_id: optionalValue(form.client_id),
      category: form.category,
      content_post_id: optionalValue(form.content_post_id),
    };
    try {
      const supabase = getSupabaseClient();
      const result = editingIdea
        ? await supabase
            .from("ideas")
            .update(payload)
            .eq("id", editingIdea.id)
            .select("id")
            .single()
        : await supabase
            .from("ideas")
            .insert({ ...payload, owner_id: user.id })
            .select("id")
            .single();
      if (result.error) throw result.error;
      setIsFormOpen(false);
      setEditingIdea(null);
      await loadData();
      setNotice(editingIdea ? "Идея обновлена." : "Идея добавлена.");
    } catch (saveError) {
      setError(getDataErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  function openConversion(idea: Idea) {
    const client = clients.find((candidate) => candidate.id === idea.client_id);
    setConvertingIdea(idea);
    setConversionForm({
      social_network: client?.social_network ?? "",
      format: formatByCategory[idea.category],
      scheduled_at: "",
      materials_url: "",
    });
    setError(null);
    setNotice(null);
  }

  async function handleConvert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !convertingIdea) {
      setError("Сессия не найдена. Войдите снова.");
      return;
    }
    if (!conversionForm.social_network.trim()) {
      setError("Укажите социальную сеть для публикации.");
      return;
    }
    setError(null);
    setIsConverting(true);
    let createdPostId: string | null = null;
    try {
      const supabase = getSupabaseClient();
      const { data: post, error: postError } = await supabase
        .from("content_posts")
        .insert({
          owner_id: user.id,
          client_id: convertingIdea.client_id,
          title: convertingIdea.title,
          text: convertingIdea.description,
          social_network: conversionForm.social_network.trim(),
          format: conversionForm.format,
          status: "idea" satisfies ContentStatus,
          scheduled_at: toIsoOrNull(conversionForm.scheduled_at),
          materials_url: optionalValue(conversionForm.materials_url),
        })
        .select("id")
        .single();
      if (postError) throw postError;
      createdPostId = post.id;

      const { error: linkError } = await supabase
        .from("ideas")
        .update({ content_post_id: createdPostId })
        .eq("id", convertingIdea.id)
        .select("id")
        .single();
      if (linkError) {
        throw linkError;
      }

      setConvertingIdea(null);
      await loadData();
      setNotice("Идея переведена в публикацию.");
    } catch (convertError) {
      setError(
        createdPostId
          ? `Публикация создана, но связь с идеей не сохранена. Откройте редактирование идеи и выберите созданную публикацию. ${getDataErrorMessage(convertError)}`
          : getDataErrorMessage(convertError),
      );
    } finally {
      setIsConverting(false);
    }
  }

  async function handleDelete(idea: Idea) {
    if (!window.confirm(`Удалить идею «${idea.title}»?`)) return;
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from("ideas")
        .delete()
        .eq("id", idea.id)
        .select("id")
        .single();
      if (deleteError) throw deleteError;
      await loadData();
      setNotice("Идея удалена.");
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
            Банк идей
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
            Сохраняйте задумки для контента и находите их по категориям.
          </p>
        </div>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink" onClick={openCreateForm} type="button">
          <Plus aria-hidden="true" size={17} /> Новая идея
        </button>
      </div>

      {error && <div className="mb-4 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm" role="alert"><p>{error}</p><button className="mt-2 font-semibold underline" onClick={() => void loadData()} type="button">Обновить идеи</button></div>}
      {notice && <p className="mb-4 rounded-xl bg-room-mint/60 px-4 py-3 text-sm" role="status">{notice}</p>}

      <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-room-line bg-white p-4 shadow-soft sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-room-muted" size={17} />
          <input aria-label="Поиск по идеям" className="w-full rounded-xl border border-room-line py-3 pl-10 pr-3 text-sm outline-none focus:border-room-purple" onChange={(event) => setSearch(event.target.value)} placeholder="Найти идею" value={search} />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-room-muted">
          Категория
          <select className="rounded-xl border border-room-line bg-white px-3 py-3 text-sm text-room-ink" onChange={(event) => setCategoryFilter(event.target.value as IdeaCategory | "all")} value={categoryFilter}>
            <option value="all">Все категории</option>
            {Object.entries(categoryLabels).map(([category, label]) => <option key={category} value={category}>{label}</option>)}
          </select>
        </label>
      </section>

      {isLoading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">Загружаем идеи…</p>
      ) : !hasLoadedData ? (
        <div className="py-16 text-center text-sm text-room-muted">
          <p>Идеи не удалось загрузить. Исправьте ошибку выше и повторите запрос.</p>
          <button className="mt-3 font-semibold text-room-purple underline" onClick={() => void loadData()} type="button">Повторить</button>
        </div>
      ) : visibleIdeas.length === 0 ? (
        <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-room-line bg-white px-6 py-10 text-center shadow-soft">
          <Lightbulb aria-hidden="true" className="text-room-purple" size={26} />
          <h2 className="mt-4 text-base font-semibold">{ideas.length ? "Идеи не найдены" : "Идей пока нет"}</h2>
          <p className="mt-2 text-sm text-room-muted">Добавьте идею или измените поиск и фильтр.</p>
        </section>
      ) : (
        <section aria-label="Список идей" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visibleIdeas.map((idea) => {
            const linkedPost = posts.find((post) => post.id === idea.content_post_id);
            return (
              <article className="rounded-2xl border border-room-line bg-white p-5 shadow-soft" key={idea.id}>
                <header className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-room-butter text-room-ink">
                      <Lightbulb aria-hidden="true" size={18} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold">{idea.title}</h2>
                      <span className="mt-1 inline-block rounded-full bg-room-lavender px-2.5 py-1 text-[10px] font-medium text-room-purple">
                        {categoryLabels[idea.category]}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button aria-label={`Изменить идею ${idea.title}`} className="rounded-lg p-2 text-room-muted hover:bg-room-canvas" onClick={() => openEditForm(idea)} type="button"><Pencil aria-hidden="true" size={15} /></button>
                    <button aria-label={`Удалить идею ${idea.title}`} className="rounded-lg p-2 text-room-muted hover:bg-room-rose" onClick={() => void handleDelete(idea)} type="button"><Trash2 aria-hidden="true" size={15} /></button>
                  </div>
                </header>
                {idea.description && <p className="mt-4 whitespace-pre-wrap text-xs leading-5 text-room-muted">{idea.description}</p>}
                <p className="mt-3 text-[11px] text-room-muted">
                  {clients.find((client) => client.id === idea.client_id)?.name ?? "Без привязки к клиенту"}
                </p>
                <footer className="mt-4 border-t border-room-line pt-4">
                  {linkedPost ? (
                    <div className="flex flex-col gap-2 text-xs">
                      <span className="font-medium">Связана с публикацией: {linkedPost.title}</span>
                      <Link className="inline-flex items-center gap-1 font-semibold text-room-purple hover:text-room-ink" to="/content-plan">
                        Открыть контент-план <ArrowUpRight aria-hidden="true" size={13} />
                      </Link>
                    </div>
                  ) : (
                    <button className="inline-flex items-center gap-2 rounded-lg text-xs font-semibold text-room-purple hover:text-room-ink" onClick={() => openConversion(idea)} type="button">
                      <ArrowUpRight aria-hidden="true" size={14} /> Создать публикацию
                    </button>
                  )}
                  <p className="mt-2 text-[10px] text-room-muted">
                    Обновлено {formatDateTime(idea.updated_at)}
                  </p>
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {isFormOpen && (
        <Modal onClose={() => setIsFormOpen(false)} title={editingIdea ? "Редактировать идею" : "Новая идея"}>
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
                Категория
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as IdeaCategory }))} value={form.category}>
                  {Object.entries(categoryLabels).map(([category, label]) => <option key={category} value={category}>{label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Клиент
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, client_id: event.target.value }))} value={form.client_id}>
                  <option value="">Без клиента</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Связанная публикация
              <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setForm((current) => ({ ...current, content_post_id: event.target.value }))} value={form.content_post_id}>
                <option value="">Не связана</option>
                {posts.map((post) => <option key={post.id} value={post.id}>{post.title}</option>)}
              </select>
            </label>
            {error && <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">{error}</p>}
            <div className="flex justify-end gap-3 border-t border-room-line pt-4">
              <button className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas" onClick={() => setIsFormOpen(false)} type="button">Отмена</button>
              <button className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60" disabled={isSaving} type="submit">{isSaving ? "Сохраняем…" : editingIdea ? "Сохранить" : "Добавить идею"}</button>
            </div>
          </form>
        </Modal>
      )}

      {convertingIdea && (
        <Modal onClose={() => setConvertingIdea(null)} title="Перевести идею в публикацию">
          <form className="space-y-4" onSubmit={handleConvert}>
            <p className="rounded-xl bg-room-canvas p-3 text-sm font-semibold">{convertingIdea.title}</p>
            <label className="block text-xs font-semibold">
              Социальная сеть *
              <input autoFocus className="mt-2 w-full rounded-xl border border-room-line px-4 py-3 text-sm font-normal" maxLength={80} onChange={(event) => setConversionForm((current) => ({ ...current, social_network: event.target.value }))} required value={conversionForm.social_network} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                Формат
                <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setConversionForm((current) => ({ ...current, format: event.target.value as ContentFormat }))} value={conversionForm.format}>
                  <option value="reels">Reels</option>
                  <option value="story">Stories</option>
                  <option value="post">Пост</option>
                  <option value="carousel">Карусель</option>
                  <option value="video">Видео</option>
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Дата и время
                <input className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal" onChange={(event) => setConversionForm((current) => ({ ...current, scheduled_at: event.target.value }))} type="datetime-local" value={conversionForm.scheduled_at} />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Ссылка на материалы
              <input className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal" onChange={(event) => setConversionForm((current) => ({ ...current, materials_url: event.target.value }))} type="url" value={conversionForm.materials_url} />
            </label>
            {error && <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">{error}</p>}
            <div className="flex justify-end gap-3 border-t border-room-line pt-4">
              <button className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas" onClick={() => setConvertingIdea(null)} type="button">Отмена</button>
              <button className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60" disabled={isConverting} type="submit">{isConverting ? "Создаём…" : "Создать публикацию"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
