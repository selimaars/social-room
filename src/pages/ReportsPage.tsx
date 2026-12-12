import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Calculator,
  CircleHelp,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { FormEvent } from "react";
import type { Database } from "../types/database";
import Modal from "../components/feedback/Modal";
import { formatDate, getDataErrorMessage } from "../services/dataHelpers";
import { getSupabaseClient } from "../services/supabase";
import { useAuth } from "../features/auth/AuthProvider";

type Report = Database["public"]["Tables"]["reports"]["Row"];
type Client = Database["public"]["Tables"]["clients"]["Row"];
type ReportForm = {
  client_id: string;
  period_start: string;
  period_end: string;
  followers: string;
  reach: string;
  views: string;
  likes: string;
  comments: string;
  saves: string;
  profile_visits: string;
};
type MetricKey = Exclude<keyof ReportForm, "client_id" | "period_start" | "period_end">;

const emptyForm: ReportForm = {
  client_id: "",
  period_start: "",
  period_end: "",
  followers: "",
  reach: "",
  views: "",
  likes: "",
  comments: "",
  saves: "",
  profile_visits: "",
};
const metrics: { key: MetricKey; label: string }[] = [
  { key: "followers", label: "Подписчики" },
  { key: "reach", label: "Охват" },
  { key: "views", label: "Просмотры" },
  { key: "likes", label: "Лайки" },
  { key: "comments", label: "Комментарии" },
  { key: "saves", label: "Сохранения" },
  { key: "profile_visits", label: "Переходы в профиль" },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientFilter, setClientFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [form, setForm] = useState<ReportForm>(emptyForm);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [reportResult, clientResult] = await Promise.all([
        supabase
          .from("reports")
          .select("*")
          .order("period_start", { ascending: false }),
        supabase.from("clients").select("*").order("name"),
      ]);
      if (reportResult.error) throw reportResult.error;
      if (clientResult.error) throw clientResult.error;
      setReports(reportResult.data);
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

  const visibleReports = useMemo(
    () =>
      reports.filter(
        (report) => !clientFilter || report.client_id === clientFilter,
      ),
    [reports, clientFilter],
  );
  const comparisonReports = useMemo(() => {
    if (!clientFilter) return [];
    return reports
      .filter((report) => report.client_id === clientFilter)
      .sort((a, b) => b.period_end.localeCompare(a.period_end))
      .slice(0, 2)
      .reverse();
  }, [reports, clientFilter]);

  function openCreateForm() {
    setEditingReport(null);
    setForm({ ...emptyForm, client_id: clientFilter });
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function openEditForm(report: Report) {
    setEditingReport(report);
    setForm({
      client_id: report.client_id,
      period_start: report.period_start,
      period_end: report.period_end,
      followers: String(report.followers),
      reach: String(report.reach),
      views: String(report.views),
      likes: String(report.likes),
      comments: String(report.comments),
      saves: String(report.saves),
      profile_visits: String(report.profile_visits),
    });
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function setMetric(key: keyof ReportForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("Сессия не найдена. Войдите снова.");
      return;
    }
    if (!form.client_id) {
      setError("Выберите клиента.");
      return;
    }
    if (form.period_end < form.period_start) {
      setError("Дата окончания периода должна быть не раньше даты начала.");
      return;
    }
    const invalidMetric = metrics.find(({ key }) => !/^\d+$/.test(form[key]));
    if (invalidMetric) {
      setError(`Введите целое неотрицательное значение для поля «${invalidMetric.label}».`);
      return;
    }

    setError(null);
    setIsSaving(true);
    const payload = {
      client_id: form.client_id,
      period_start: form.period_start,
      period_end: form.period_end,
      followers: Number(form.followers),
      reach: Number(form.reach),
      views: Number(form.views),
      likes: Number(form.likes),
      comments: Number(form.comments),
      saves: Number(form.saves),
      profile_visits: Number(form.profile_visits),
    };
    try {
      const supabase = getSupabaseClient();
      const result = editingReport
        ? await supabase
            .from("reports")
            .update(payload)
            .eq("id", editingReport.id)
            .select("id")
            .single()
        : await supabase
            .from("reports")
            .insert({ ...payload, owner_id: user.id })
            .select("id")
            .single();
      if (result.error) {
        if ("code" in result.error && result.error.code === "23505") {
          throw new Error("Для этого клиента отчёт за такой период уже существует.");
        }
        throw result.error;
      }
      setIsFormOpen(false);
      setEditingReport(null);
      await loadData();
      setNotice(editingReport ? "Отчёт обновлён." : "Отчёт создан.");
    } catch (saveError) {
      setError(getDataErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(report: Report) {
    if (!window.confirm(`Удалить отчёт за ${formatDate(report.period_start)} — ${formatDate(report.period_end)}?`)) return;
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from("reports")
        .delete()
        .eq("id", report.id)
        .select("id")
        .single();
      if (deleteError) throw deleteError;
      if (editingReport?.id === report.id) {
        setIsFormOpen(false);
        setEditingReport(null);
      }
      await loadData();
      setNotice("Отчёт удалён.");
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
            Отчёты
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
            Аналитика по клиентам на основании показателей, которые вы внесёте.
          </p>
        </div>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink" onClick={openCreateForm} type="button">
          <Plus aria-hidden="true" size={17} /> Новый отчёт
        </button>
      </div>

      <section className="mb-5 rounded-2xl border border-room-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-room-butter text-room-ink">
            <Calculator aria-hidden="true" size={18} />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Формула ER по охвату</h2>
            <p className="mt-2 text-sm leading-6 text-room-muted">
              (лайки + комментарии + сохранения) / охват × 100%
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs leading-5 text-room-muted">
              <CircleHelp aria-hidden="true" size={14} />
              При нулевом охвате ER не рассчитывается. Все значения вводятся пользователем.
            </p>
          </div>
        </div>
      </section>

      {error && <div className="mb-4 rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm" role="alert"><p>{error}</p><button className="mt-2 font-semibold underline" onClick={() => void loadData()} type="button">Обновить отчёты</button></div>}
      {notice && <p className="mb-4 rounded-xl bg-room-mint/60 px-4 py-3 text-sm" role="status">{notice}</p>}

      <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-room-line bg-white p-4 shadow-soft sm:flex-row sm:items-center">
        <label className="flex items-center gap-2 text-xs font-medium text-room-muted">
          Клиент
          <select className="min-w-52 rounded-xl border border-room-line bg-white px-3 py-3 text-sm text-room-ink" onChange={(event) => setClientFilter(event.target.value)} value={clientFilter}>
            <option value="">Все клиенты</option>
            {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
        </label>
      </section>

      {!isLoading && clientFilter && comparisonReports.length > 0 && (
        <section className="mb-5 rounded-2xl border border-room-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-room-lavender text-room-purple">
              <BarChart3 aria-hidden="true" size={18} />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Динамика охвата</h2>
              <p className="mt-1 text-xs text-room-muted">
                {clients.find((client) => client.id === clientFilter)?.name} · данные отчётов
              </p>
            </div>
          </div>
          <ReachChart reports={comparisonReports.length > 1 ? reports.filter((report) => report.client_id === clientFilter) : comparisonReports} />
          {comparisonReports.length === 2 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <MetricComparison label="Охват" previous={comparisonReports[0].reach} current={comparisonReports[1].reach} />
              <MetricComparison label="Подписчики" previous={comparisonReports[0].followers} current={comparisonReports[1].followers} />
              <MetricComparison label="Просмотры" previous={comparisonReports[0].views} current={comparisonReports[1].views} />
            </div>
          )}
        </section>
      )}

      {isLoading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-room-muted">Загружаем отчёты…</p>
      ) : !hasLoadedData ? (
        <div className="py-16 text-center text-sm text-room-muted">
          <p>Отчёты не удалось загрузить. Исправьте ошибку выше и повторите запрос.</p>
          <button className="mt-3 font-semibold text-room-purple underline" onClick={() => void loadData()} type="button">Повторить</button>
        </div>
      ) : visibleReports.length === 0 ? (
        <section className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-room-line bg-white px-6 py-10 text-center shadow-soft">
          <BarChart3 aria-hidden="true" className="text-room-purple" size={25} />
          <h2 className="mt-4 text-base font-semibold">Отчётов пока нет</h2>
          <p className="mt-2 text-sm text-room-muted">Создайте отчёт, чтобы сохранить показатели из выбранного периода.</p>
        </section>
      ) : (
        <section aria-label="Список отчётов" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visibleReports.map((report) => {
            const er = calculateER(report);
            return (
              <article className="rounded-2xl border border-room-line bg-white p-5 shadow-soft" key={report.id}>
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">{clients.find((client) => client.id === report.client_id)?.name ?? "Клиент"}</h2>
                    <p className="mt-1 text-xs text-room-muted">{formatDate(report.period_start)} — {formatDate(report.period_end)}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button aria-label="Изменить отчёт" className="rounded-lg p-2 text-room-muted hover:bg-room-canvas" onClick={() => openEditForm(report)} type="button"><Pencil aria-hidden="true" size={15} /></button>
                    <button aria-label="Удалить отчёт" className="rounded-lg p-2 text-room-muted hover:bg-room-rose" onClick={() => void handleDelete(report)} type="button"><Trash2 aria-hidden="true" size={15} /></button>
                  </div>
                </header>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  {metrics.map(({ key, label }) => (
                    <div className="rounded-xl bg-room-canvas px-3 py-2" key={key}>
                      <dt className="text-room-muted">{label}</dt>
                      <dd className="mt-1 font-semibold">{report[key].toLocaleString("ru-RU")}</dd>
                    </div>
                  ))}
                  <div className="rounded-xl bg-room-lavender px-3 py-2">
                    <dt className="text-room-purple">ER по охвату</dt>
                    <dd className="mt-1 font-semibold">{er === null ? "—" : `${er.toFixed(2)}%`}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </section>
      )}

      {isFormOpen && (
        <Modal onClose={() => setIsFormOpen(false)} title={editingReport ? "Редактировать отчёт" : "Новый отчёт"}>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-xs font-semibold">
              Клиент *
              <select className="mt-2 w-full rounded-xl border border-room-line bg-white px-3 py-3 text-sm font-normal" onChange={(event) => setMetric("client_id", event.target.value)} required value={form.client_id}>
                <option value="">Выберите клиента</option>
                {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <DateField label="Начало периода *" value={form.period_start} onChange={(value) => setMetric("period_start", value)} />
              <DateField label="Конец периода *" value={form.period_end} onChange={(value) => setMetric("period_end", value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {metrics.map(({ key, label }) => (
                <label className="block text-xs font-semibold" key={key}>
                  {label} *
                  <input className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal" min={0} max={2147483647} onChange={(event) => setMetric(key, event.target.value)} required step={1} type="number" value={form[key]} />
                </label>
              ))}
            </div>
            {error && <p className="rounded-xl bg-room-rose/60 px-4 py-3 text-sm" role="alert">{error}</p>}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-room-line pt-4 sm:flex-row">
              {editingReport ? (
                <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-room-rose px-4 py-3 text-sm font-semibold hover:bg-room-rose/60" onClick={() => void handleDelete(editingReport)} type="button"><Trash2 aria-hidden="true" size={15} /> Удалить</button>
              ) : <span />}
              <div className="flex justify-end gap-3">
                <button className="rounded-xl border border-room-line px-4 py-3 text-sm font-semibold hover:bg-room-canvas" onClick={() => setIsFormOpen(false)} type="button">Отмена</button>
                <button className="rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white hover:bg-room-ink disabled:opacity-60" disabled={isSaving} type="submit">{isSaving ? "Сохраняем…" : editingReport ? "Сохранить" : "Создать отчёт"}</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function calculateER(report: Report): number | null {
  if (report.reach === 0) return null;
  return ((report.likes + report.comments + report.saves) / report.reach) * 100;
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-semibold">
      {label}
      <input className="mt-2 w-full rounded-xl border border-room-line px-3 py-3 text-sm font-normal" onChange={(event) => onChange(event.target.value)} required type="date" value={value} />
    </label>
  );
}

function ReachChart({ reports }: { reports: Report[] }) {
  const ordered = [...reports].sort((a, b) => a.period_end.localeCompare(b.period_end));
  const maxReach = Math.max(1, ...ordered.map((report) => report.reach));
  const points = ordered.map((report, index) => {
    const x = ordered.length === 1 ? 300 : 40 + (index * 520) / (ordered.length - 1);
    const y = 145 - (report.reach / maxReach) * 120;
    return { x, y, report };
  });
  const polyline = points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <div className="mt-5 overflow-x-auto">
      <svg aria-label="Динамика охвата по отчётным периодам" className="min-w-[540px] w-full" role="img" viewBox="0 0 600 200">
        <line x1="40" y1="25" x2="560" y2="25" stroke="#ECE9E5" />
        <line x1="40" y1="85" x2="560" y2="85" stroke="#ECE9E5" />
        <line x1="40" y1="145" x2="560" y2="145" stroke="#ECE9E5" />
        <polyline fill="none" points={polyline} stroke="#8C5BE8" strokeWidth="3" />
        {points.map(({ x, y, report }) => (
          <g key={report.id}>
            <circle cx={x} cy={y} fill="#8C5BE8" r="5" />
            <text fill="#292631" fontSize="10" textAnchor="middle" x={x} y="170">
              {formatDate(report.period_end)}
            </text>
            <text fill="#817E89" fontSize="9" textAnchor="middle" x={x} y={y - 10}>
              {report.reach.toLocaleString("ru-RU")}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function MetricComparison({
  label,
  previous,
  current,
}: {
  label: string;
  previous: number;
  current: number;
}) {
  const change =
    previous === 0 ? null : ((current - previous) / previous) * 100;
  return (
    <div className="rounded-xl bg-room-canvas p-3">
      <p className="text-[11px] text-room-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold">
        {previous.toLocaleString("ru-RU")} → {current.toLocaleString("ru-RU")}
      </p>
      <p className="mt-1 text-[10px] text-room-muted">
        {change === null
          ? "Изменение не вычисляется при нулевом предыдущем значении"
          : `${change > 0 ? "+" : ""}${change.toFixed(1)}%`}
      </p>
    </div>
  );
}
