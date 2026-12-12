import { BarChart3, Calculator, CircleHelp } from "lucide-react";
import SectionPage from "../components/feedback/SectionPage";

export default function ReportsPage() {
  return (
    <SectionPage
      title="Отчёты"
      description="Аналитика по клиентам на основании показателей, которые вы внесёте."
      icon={BarChart3}
      emptyTitle="Отчётов пока нет"
      emptyDescription="Созданные отчёты и динамика показателей будут отображаться здесь."
    >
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
              При нулевом охвате ER не рассчитывается.
            </p>
          </div>
        </div>
      </section>
    </SectionPage>
  );
}
