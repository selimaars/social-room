import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export default function SectionPage({
  title,
  description,
  icon: Icon,
  emptyTitle,
  emptyDescription,
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          SOCIAL ROOM
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
          {description}
        </p>
      </div>

      {children}

      <section className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-room-line bg-white px-6 py-10 text-center shadow-soft">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-room-lavender text-room-purple">
          <Icon aria-hidden="true" size={25} strokeWidth={1.7} />
        </span>
        <h2 className="mt-5 text-base font-semibold">{emptyTitle}</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-room-muted">
          {emptyDescription}
        </p>
      </section>
    </div>
  );
}
