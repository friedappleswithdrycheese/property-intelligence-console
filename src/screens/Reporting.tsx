import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { collectionVsTarget } from '../state/selectors';
import { formatRs, formatRsFull, formatPct } from '../data/methods';
import { palette } from '../design/tokens';
import { ChartCard, tooltipStyle } from '../components/ChartCard';
import { PageHeader, GhostButton } from '../components/primitives';

function rsAxis(v: number): string {
  const cr = 10_000_000;
  if (Math.abs(v) >= cr) return `${(v / cr).toFixed(0)}cr`;
  return `${(v / 100000).toFixed(0)}L`;
}

export default function Reporting() {
  const { properties, stats } = useDataset();

  const trend = useMemo(() => collectionVsTarget(stats), [stats]);

  const byLocality = useMemo(() => {
    const map = new Map<string, { demand: number; paid: number; count: number }>();
    for (const p of properties) {
      const e = map.get(p.locality) ?? { demand: 0, paid: 0, count: 0 };
      e.demand += p.demandRaised;
      e.paid += p.paid;
      e.count += 1;
      map.set(p.locality, e);
    }
    return [...map.entries()]
      .map(([locality, v]) => ({
        locality,
        ...v,
        ratio: v.demand ? v.paid / v.demand : 0,
      }))
      .sort((a, b) => b.demand - a.demand);
  }, [properties]);

  function exportCsv() {
    const rows = [
      ['Locality', 'Properties', 'Demand (Rs)', 'Collected (Rs)', 'Collection %'],
      ...byLocality.map((r) => [
        r.locality,
        String(r.count),
        String(r.demand),
        String(r.paid),
        (r.ratio * 100).toFixed(1),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(
      ['SAMPLE DATA — DEMONSTRATION ONLY. Not actual departmental figures.\n', csv],
      { type: 'text/csv;charset=utf-8;' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'collection-report-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Leadership view"
        title="Reporting"
        subtitle="Collection against target by locality, arrears, and trend over the year — a clean view for leadership. All figures are sample data."
        actions={
          <>
            <GhostButton onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </GhostButton>
            <GhostButton onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export (sample)
            </GhostButton>
          </>
        }
      />

      {/* Summary band */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Summary label="Total demand" value={formatRs(stats.demandTotal)} />
        <Summary label="Collected" value={formatRs(stats.paidTotal)} />
        <Summary label="Collection vs target" value={formatPct(stats.collectionRatio)} accent />
        <Summary label="Coverage ratio" value={formatPct(stats.coverageRatio)} />
      </div>

      <ChartCard
        title="Collection vs target — 2025"
        subtitle="Cumulative, by month"
        note="Modelled from the zone collection ratio; mirrors the real ~55% shortfall."
        className="mb-4"
      >
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={trend} margin={{ left: 4, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="collected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.teal2} stopOpacity={0.35} />
                <stop offset="100%" stopColor={palette.teal2} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={palette.line} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: palette.muted }} />
            <YAxis tickFormatter={rsAxis} tick={{ fontSize: 11, fill: palette.muted }} width={42} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => formatRs(v)} />
            <Area
              type="monotone"
              dataKey="target"
              name="Target"
              stroke={palette.muted}
              strokeDasharray="5 4"
              fill="none"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="collected"
              name="Collected"
              stroke={palette.teal2}
              strokeWidth={2.5}
              fill="url(#collected)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Collection table by locality */}
      <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
        <div className="border-b border-line bg-tint px-4 py-2.5 text-[14px] font-semibold text-ink">
          Collection by locality (sample)
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
              <th className="px-4 py-2 font-semibold">Locality</th>
              <th className="px-4 py-2 text-right font-semibold">Properties</th>
              <th className="px-4 py-2 text-right font-semibold">Demand</th>
              <th className="px-4 py-2 text-right font-semibold">Collected</th>
              <th className="px-4 py-2 text-right font-semibold">Collection %</th>
              <th className="px-4 py-2 font-semibold">Progress</th>
            </tr>
          </thead>
          <tbody>
            {byLocality.map((r) => (
              <tr key={r.locality} className="border-b border-line last:border-0 hover:bg-tint">
                <td className="px-4 py-2.5 font-medium text-ink">{r.locality}</td>
                <td className="px-4 py-2.5 text-right font-mono text-muted">{r.count}</td>
                <td className="px-4 py-2.5 text-right font-mono text-ink">{formatRsFull(r.demand)}</td>
                <td className="px-4 py-2.5 text-right font-mono text-ink">{formatRsFull(r.paid)}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-ink">{formatPct(r.ratio, 1)}</td>
                <td className="px-4 py-2.5">
                  <div className="h-2 w-28 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round(r.ratio * 100)}%`,
                        backgroundColor: r.ratio < 0.5 ? palette.brick : r.ratio < 0.6 ? palette.gold : palette.teal3,
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] italic text-muted">
        Demonstration · representative sample data. No figure on this page represents actual departmental data.
      </p>
    </div>
  );
}

function Summary({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-card">
      <div className="eyebrow">{label}</div>
      <div className={['mt-1 text-[22px] font-semibold', accent ? 'text-goldDk' : 'text-ink'].join(' ')}>{value}</div>
    </div>
  );
}
