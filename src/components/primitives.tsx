import type { ReactNode } from 'react';

// ---- Page header ------------------------------------------------------------
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---- Section title ----------------------------------------------------------
export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-ink">{children}</h2>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

// ---- Card -------------------------------------------------------------------
export function Card({
  children,
  className = '',
  accent = false,
}: {
  children: ReactNode;
  className?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={[
        'rounded-card border shadow-card',
        accent ? 'border-teal/15 bg-teal text-white' : 'border-line bg-card',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}

// ---- Source pill ------------------------------------------------------------
export function SourcePill({ source }: { source: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-teal2/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-teal2">
      {source}
    </span>
  );
}

// ---- Illustrative note ------------------------------------------------------
export function IllustrativeNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1 text-[11px] italic text-muted">
      <span className="font-semibold not-italic text-goldDk">Illustrative · </span>
      {children}
    </p>
  );
}

// ---- Generic pill button ----------------------------------------------------
export function GhostButton({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'focus-ring inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-tint',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'focus-ring inline-flex items-center gap-1.5 rounded-lg bg-teal px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-teal/90',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
