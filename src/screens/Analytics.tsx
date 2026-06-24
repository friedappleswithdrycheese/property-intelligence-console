import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
  ReferenceLine,
} from 'recharts';
import { useDataset } from '../state/useDataset';
import {
  leakageByLocality,
  leakageByCategory,
  coverageByCategory,
  anomalyPoints,
} from '../state/selectors';
import { formatRs, formatPct } from '../data/methods';
import { palette } from '../design/tokens';
import { ChartCard, tooltipStyle } from '../components/ChartCard';
import { PageHeader } from '../components/primitives';

function rsAxis(v: number): string {
  const cr = 10_000_000;
  if (Math.abs(v) >= cr) return `${(v / cr).toFixed(0)}cr`;
  return `${(v / 100000).toFixed(0)}L`;
}

export default function Analytics() {
  const { properties } = useDataset();
  const navigate = useNavigate();

  const byLocality = useMemo(() => leakageByLocality(properties), [properties]);
  const byCategory = useMemo(() => leakageByCategory(properties), [properties]);
  const coverage = useMemo(() => coverageByCategory(properties), [properties]);
  const anomalies = useMemo(() => anomalyPoints(properties), [properties]);

  // Sample anomaly points downsampled for the scatter; outliers (ratio < 0.6) kept.
  const scatter = useMemo(() => {
    const outliers = anomalies.filter((a) => a.ratio < 0.6);
    const normal = anomalies.filter((a) => a.ratio >= 0.6).filter((_, i) => i % 6 === 0);
    return [...normal, ...outliers].map((a) => ({
      x: a.reference / 10_000_000,
      y: Math.round(a.ratio * 100),
      id: a.id,
      flagged: a.flagged,
    }));
  }, [anomalies]);

  // "Why collection dipped" cohort: collection ratio by category (sample).
  const cohort = useMemo(() => {
    const map = new Map<string, { demand: number; paid: number }>();
    for (const p of properties) {
      const key = `Cat ${p.category}`;
      const e = map.get(key) ?? { demand: 0, paid: 0 };
      e.demand += p.demandRaised;
      e.paid += p.paid;
      map.set(key, e);
    }
    return [...map.entries()]
      .map(([k, v]) => ({ cohort: k, ratio: v.demand ? v.paid / v.demand : 0, demand: v.demand }))
      .sort((a, b) => a.ratio - b.ratio);
  }, [properties]);

  return (
    <div>
      <PageHeader
        eyebrow="Descriptive + diagnostic"
        title="Analytics"
        subtitle="Where leakage concentrates, how complete the roll is, and which assessments sit far from their neighbours — all from the single record."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Where leakage concentrates"
          subtitle="Indicative recoverable by locality"
          note="Σ recoverable/yr by locality. Applied rate illustrative."
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byLocality} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} horizontal={false} />
              <XAxis type="number" tickFormatter={rsAxis} tick={{ fontSize: 11, fill: palette.muted }} />
              <YAxis
                type="category"
                dataKey="locality"
                width={92}
                tick={{ fontSize: 11, fill: palette.muted }}
              />
              <Tooltip {...tooltipStyle} formatter={(v: number) => formatRs(v)} />
              <Bar dataKey="value" name="Recoverable / yr" radius={[0, 6, 6, 0]} fill={palette.teal2} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Coverage ratio by category"
          subtitle="On-roll share within the sample dataset"
          note="onRoll / total within the sample. The real coverage gap includes parcels absent from any roll."
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={coverage} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} vertical={false} />
              <XAxis dataKey="category" tickFormatter={(c) => `Cat ${c}`} tick={{ fontSize: 11, fill: palette.muted }} />
              <YAxis domain={[0, 1]} tickFormatter={(v) => formatPct(v)} tick={{ fontSize: 11, fill: palette.muted }} width={44} />
              <Tooltip {...tooltipStyle} formatter={(v: number) => formatPct(v, 1)} />
              <Bar dataKey="ratio" name="Coverage" radius={[6, 6, 0, 0]}>
                {coverage.map((_, i) => (
                  <Cell key={i} fill={[palette.teal3, palette.teal2, palette.gold][i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <ChartCard
          title="Anomaly outliers"
          subtitle="Assessment-to-reference ratio vs reference value — low ratios are under-assessed"
          note="Each point is a parcel; ratio = current assessment / reference value. Sampled for legibility."
        >
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart margin={{ left: 4, right: 12, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} />
              <XAxis
                type="number"
                dataKey="x"
                name="Reference value"
                unit="cr"
                tick={{ fontSize: 11, fill: palette.muted }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Assessment ratio"
                unit="%"
                domain={[0, 120]}
                tick={{ fontSize: 11, fill: palette.muted }}
                width={44}
              />
              <ZAxis range={[40, 40]} />
              <ReferenceLine y={70} stroke={palette.brick} strokeDasharray="4 4" />
              <Tooltip
                {...tooltipStyle}
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(v: number, n: string) => (n === 'Reference value' ? `${v.toFixed(1)} cr` : `${v}%`)}
              />
              <Scatter
                name="Parcels"
                data={scatter}
                fill={palette.teal2}
                onClick={(d: { id?: string }) => d?.id && navigate(`/property/${d.id}`)}
              >
                {scatter.map((d, i) => (
                  <Cell key={i} fill={d.flagged ? palette.brick : palette.teal2} fillOpacity={d.flagged ? 0.85 : 0.5} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="space-y-4">
          <ChartCard
            title="Why collection dipped"
            subtitle="Collection ratio by category cohort"
            note="paid / demand within each category cohort (sample)."
          >
            <div className="space-y-3">
              {cohort.map((c) => (
                <div key={c.cohort}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{c.cohort}</span>
                    <span className="font-mono text-muted">{formatPct(c.ratio)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round(c.ratio * 100)}%`,
                        backgroundColor: c.ratio < 0.5 ? palette.brick : c.ratio < 0.6 ? palette.gold : palette.teal3,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="Leakage by category" subtitle="Indicative recoverable by category" note="Σ recoverable/yr by category.">
            <div className="space-y-2">
              {byCategory.map((c, i) => (
                <div key={c.category} className="flex items-center gap-3">
                  <span className="w-12 text-sm font-medium text-ink">Cat {c.category}</span>
                  <div className="h-6 flex-1 overflow-hidden rounded-md bg-tint">
                    <div
                      className="flex h-full items-center justify-end rounded-md px-2 text-[11px] font-semibold text-white"
                      style={{
                        width: `${Math.max(8, (c.value / byCategory[0].value) * 100)}%`,
                        backgroundColor: [palette.teal, palette.teal2, palette.teal3][i],
                      }}
                    >
                      {formatRs(c.value)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
