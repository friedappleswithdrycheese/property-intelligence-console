import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function KpiTile({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  footnote,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: 'gold' | 'teal';
  footnote?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <span
          className={[
            'flex h-8 w-8 items-center justify-center rounded-full',
            accent === 'gold' ? 'bg-gold/15 text-goldDk' : 'bg-teal2/10 text-teal2',
          ].join(' ')}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="eyebrow">{label}</span>
      </div>
      <div
        className={[
          'mt-3 font-semibold tracking-tight',
          accent === 'gold' ? 'text-goldDk' : 'text-ink',
          'text-[27px] leading-8',
        ].join(' ')}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-sm text-muted">{sub}</div>}
      {footnote && <div className="mt-1 text-[11px] italic text-muted">{footnote}</div>}
    </div>
  );
}
