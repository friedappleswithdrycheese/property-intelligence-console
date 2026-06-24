import type { RiskBand } from '../data/types';

const styles: Record<RiskBand, { bg: string; text: string; label: string }> = {
  green: { bg: 'bg-teal3/15', text: 'text-teal3', label: 'Green' },
  amber: { bg: 'bg-gold/20', text: 'text-goldDk', label: 'Amber' },
  red: { bg: 'bg-brick/15', text: 'text-brick', label: 'Red' },
};

export function RiskBadge({ band, score }: { band: RiskBand; score?: number }) {
  const s = styles[band];
  return (
    <span
      className={['inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold', s.bg, s.text].join(
        ' ',
      )}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'currentColor' }} />
      {s.label}
      {score !== undefined && <span className="font-mono opacity-80">· {score}</span>}
    </span>
  );
}
