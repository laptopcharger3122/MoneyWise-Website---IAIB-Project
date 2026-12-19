import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning' | 'accent';
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  tone = 'danger',
}: ConfirmModalProps) {
  const confirmButtonClass =
    tone === 'danger'
      ? 'bg-[var(--coral)] text-[var(--bg)] hover:opacity-90'
      : tone === 'warning'
        ? 'bg-[var(--amber)] text-[var(--bg)] hover:opacity-90'
        : 'btn-primary-ctrl';

  const iconWrapClass =
    tone === 'danger'
      ? 'border-[var(--coral)]/40 bg-[var(--surface-tint-coral)] text-[var(--coral)]'
      : tone === 'warning'
        ? 'border-[var(--amber)]/40 bg-[var(--surface-tint-amber)] text-[var(--amber)]'
        : 'border-[var(--lime)]/40 bg-[var(--surface-tint-lime)] text-[var(--lime)]';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${iconWrapClass}`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--white)]/90">
            {description}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary-ctrl min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-extrabold transition-all whitespace-nowrap ${confirmButtonClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
