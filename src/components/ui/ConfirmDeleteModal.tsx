import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";

interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  open,
  title = "Confirmar Exclusão",
  message,
  confirmLabel = "Excluir",
  cancelLabel = "Cancelar",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          aria-describedby="confirm-delete-message"
          data-testid="confirm-delete-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: MOTION_EASE }}
          onClick={() => {
            if (!busy) onCancel();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: MOTION_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="rpg-card w-full max-w-md space-y-4 p-5 shadow-2xl"
            style={{ borderColor: "var(--danger)" }}
          >
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: "var(--danger)",
                  backgroundColor: "var(--hp-soft)",
                  color: "var(--danger)",
                }}
              >
                <AlertTriangle size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3
                  id="confirm-delete-title"
                  className="font-display text-base font-bold"
                  style={{ color: "var(--danger)" }}
                >
                  {title}
                </h3>
                <p
                  id="confirm-delete-message"
                  className="mt-1 text-sm leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {message}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="rpg-btn-secondary min-h-[44px] !px-4 !py-2 text-xs disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className="min-h-[44px] rounded-md border px-4 py-2 text-xs font-bold uppercase tracking-wider transition hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: "var(--danger)",
                  borderColor: "var(--danger)",
                  color: "#ffffff",
                }}
              >
                {busy ? "Excluindo..." : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
