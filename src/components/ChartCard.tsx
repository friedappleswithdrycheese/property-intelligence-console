import type { ReactNode } from 'react';

export function ChartCard({
  title,
  subtitle,
  children,
  note,
  right,
  className = '',
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  note?: string;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={['rounded-card border border-line bg-card p-4 shadow-card', className].join(' ')}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
      {note && (
        <p className="mt-2 text-[11px] italic text-muted">
          <span className="font-semibold not-italic text-goldDk">Illustrative · </span>
          {note}
        </p>
      )}
    </div>
  );
}

// Shared Recharts tooltip styling.
export const tooltipStyle = {
  contentStyle: {
    borderRadius: 10,
    border: '1px solid #DDE6E9',
    boxShadow: '0 4px 16px rgba(18,38,44,0.12)',
    fontSize: 12,
  },
  labelStyle: { color: '#12262C', fontWeight: 600 },
};
