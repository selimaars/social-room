import { X } from "lucide-react";
import type { ReactNode } from "react";

export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-room-ink/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-room-line bg-white p-5 shadow-card sm:p-7"
        role="dialog"
      >
        <header className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold" id="modal-title">
            {title}
          </h2>
          <button
            aria-label="Закрыть окно"
            className="rounded-lg p-2 text-room-muted hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
