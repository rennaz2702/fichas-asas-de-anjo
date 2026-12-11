import { motion } from "framer-motion";
import type React from "react";

/**
 * Motion Principles (github.com/kylezantos/design-motion-principles):
 * - Restraint & Speed (Emil Kowalski): 160-220ms expo-out curve, tactile feedback.
 * - Production Polish (Jakub Krehel): crisp enter/exit, zero stagger fatigue.
 */
export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function _MotionPanel({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: MOTION_EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function MotionModalBackdrop({
  children,
  onBackdropClick,
}: {
  children: React.ReactNode;
  onBackdropClick?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackdropClick?.();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-xs sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 6 }}
        transition={{ duration: 0.2, ease: MOTION_EASE }}
        className="w-full max-w-2xl"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function ProgressBar({ progress, label }: { progress: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <div
      className="space-y-1.5"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {label && (
        <div className="flex items-center justify-between text-xs font-semibold">
          <span style={{ color: "var(--text-secondary)" }}>{label}</span>
          <span style={{ color: "var(--accent)" }}>{pct}%</span>
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-black/25">
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.28, ease: MOTION_EASE }}
          style={{ backgroundColor: "var(--accent)" }}
        />
      </div>
    </div>
  );
}
