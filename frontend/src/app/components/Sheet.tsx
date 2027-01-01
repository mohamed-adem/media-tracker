"use client";

import { useDialog } from "@/hooks/useDialog";
import Icon from "./Icon";

/** Editing surface: a bottom sheet on phones, a side panel from tablets up. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const panelRef = useDialog(onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end">
      <div className="scrim absolute inset-0 bg-ink/60" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet relative flex max-h-[92dvh] w-full flex-col rounded-t-[14px] bg-surface outline-none md:max-h-none md:w-[30rem] md:rounded-none"
      >
        <div className="flex flex-none items-center justify-between gap-4 border-b py-2.5 pl-5 pr-2.5 md:pl-6">
          <h2 className="subheading truncate">{title}</h2>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:p-6">{children}</div>
      </div>
    </div>
  );
}
