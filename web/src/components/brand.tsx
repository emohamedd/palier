"use client";
import { motion, useReducedMotion } from "motion/react";

/** The mark: a ball bearing. The balls are also the progress counter and the loader. */
export function Bearing({ total = 8, done = 0, size = 40, spin = false, tone = "currentColor", children, label }: {
  total?: number; done?: number; size?: number; spin?: boolean; tone?: string; children?: React.ReactNode; label?: string;
}) {
  const still = useReducedMotion();
  const n = Math.max(total, 1);
  const r = 36, ball = Math.min(8.2, (Math.PI * 2 * r) / n / 2 - 1.1);
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size, color: tone }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="5" />
        <circle cx="50" cy="50" r="24.5" fill="none" stroke="currentColor" strokeWidth="5" />
        <motion.g style={{ originX: "50px", originY: "50px", transformBox: "view-box" } as never} animate={spin && !still ? { rotate: 360 } : undefined} transition={{ duration: 2.6, ease: "linear", repeat: Infinity }}>
          {Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            const on = i < done;
            return (
              <motion.circle key={i} cx={+(50 + Math.cos(a) * r).toFixed(2)} cy={+(50 + Math.sin(a) * r).toFixed(2)} stroke="currentColor" strokeWidth={1.6}
                initial={false} animate={{ r: on ? ball : ball * 0.8, fillOpacity: on ? 1 : 0.0 }} fill="currentColor" transition={{ type: "spring", stiffness: 420, damping: 22 }} />
            );
          })}
        </motion.g>
      </svg>
      {children && <span className="absolute inset-0 grid place-items-center">{children}</span>}
    </span>
  );
}

export function Logo({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Bearing size={size} total={8} done={8} />
      <span className="font-head font-extrabold tracking-[-0.03em]" style={{ fontSize: size * 0.82, lineHeight: 1 }}>Palier</span>
    </span>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div className="grid place-items-center gap-3 py-20 text-reseda" role="status">
      <Bearing size={56} total={8} done={8} spin />
      <span className="quiet">{label}</span>
    </div>
  );
}
