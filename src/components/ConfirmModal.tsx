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
      ? 'bg-[var(--expense)] text-[var(--cream)] hover:opacity-95'
      : tone === 'warning'
        ? 'bg-[var(--navy)] text-[var(--cream)] hover:opacity-95'
        : 'btn-primary-ledger';

  const iconWrapClass =
    tone === 'danger'
      ? 'border-[var(--expense)]/35 bg-[var(--surface-tint-expense)] text-[var(--expense)]'
      : tone === 'warning'
        ? 'border-[var(--gold)] bg-[var(--surface-tint-gold)] text-[var(--navy)]'
        : 'border-[var(--blue)]/35 bg-[var(--surface-tint-blue)] text-[var(--blue)]';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${iconWrapClass}`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--navy)]">
            {description}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[var(--navy)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--navy)]/5 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${confirmButtonClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
