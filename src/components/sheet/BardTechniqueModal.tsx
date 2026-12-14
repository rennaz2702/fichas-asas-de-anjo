import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Flame, Music, Swords } from "lucide-react";
import type { BardTechniqueMode } from "../../types/rpg";
import { MOTION_EASE } from "../ui/MotionPrimitives";

interface BardTechniqueModalProps {
  open: boolean;
  onSelect: (mode: BardTechniqueMode) => void;
  onClose: () => void;
}

export function BardTechniqueModal({ open, onSelect, onClose }: BardTechniqueModalProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bard-technique-title"
          data-testid="bard-technique-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: MOTION_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: MOTION_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="rpg-card w-full max-w-md space-y-4 p-5 shadow-2xl"
            style={{ borderColor: "var(--accent)" }}
          >
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: "var(--accent)",
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                <Music size={20} aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="bard-technique-title"
                  className="font-display text-base font-bold"
                  style={{ color: "var(--accent)" }}
                >
                  Técnica de Bardo
                </h3>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Escolha qual fortalecimento o Bardo concedeu ao personagem. Ao desativar o botão
                  na ficha, as rolagens retornam ao normal.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onSelect("attack")}
                className="rpg-card-elevated flex min-h-[44px] w-full items-start gap-3 p-3 text-left transition hover:opacity-90"
                style={{ borderColor: "var(--accent)" }}
              >
                <Swords size={18} className="mt-0.5 shrink-0" style={{ color: "var(--accent)" }} />
                <div>
                  <div className="font-display text-sm font-bold">+2d base de Teste de Ataque</div>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    Aumenta em +2d apenas o dado de bônus concedido pelo atributo na perícia de
                    ataque de todas as armas (ex.: 1d6 + 1d8 vira 3d6 + 1d8).
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelect("damage")}
                className="rpg-card-elevated flex min-h-[44px] w-full items-start gap-3 p-3 text-left transition hover:opacity-90"
                style={{ borderColor: "var(--hp-color)" }}
              >
                <Flame size={18} className="mt-0.5 shrink-0" style={{ color: "var(--hp-color)" }} />
                <div>
                  <div className="font-display text-sm font-bold">+2d base de Dano</div>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    Aumenta em +2d base o dano de todas as armas e feitiços de dano (ex.: 1d8 vira
                    3d8, e o crítico também multiplica os dados do Bardo).
                  </p>
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rpg-btn-secondary min-h-[44px] !px-4 !py-2 text-xs"
              >
                Cancelar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
