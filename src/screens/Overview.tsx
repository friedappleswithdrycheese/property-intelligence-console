import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Flag,
  Coins,
  Target,
  ArrowRight,
  GitCompareArrows,
  ClipboardCheck,
  Wallet,
  SlidersHorizontal,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useDataset } from '../state/useDataset';
import {
  leakageByCause,
  arrearsAging,
  collectionVsTarget,
  reconciliationWorklist,
  selfAssessmentReturns,
  officerWorklist,
} from '../state/selectors';
import { formatRs, formatPct, recoverablePerYear } from '../data/methods';
import { flagColor, flagLabel, palette } from '../design/tokens';
import { KpiTile } from '../components/KpiTile';
import { ChartCard, tooltipStyle } from '../components/ChartCard';
import { PageHeader } from '../components/primitives';
import { useStore } from '../state/store';

function rsAxis(v: number): string {
  const cr = 10_000_000;
  if (Math.abs(v) >= cr) return `${(v / cr).toFixed(0)}cr`;
  return `${(v / 100000).toFixed(0)}L`;
}

export default function Overview() {
  const { properties, stats } = useDataset();
  const navigate = useNavigate();
  const setFilters = useStore((s) => s.setFilters);

  const leakage = useMemo(() => leakageByCause(properties), [properties]);
  const aging = useMemo(() => arrearsAging(properties), [properties]);
  const collection = useMemo(() => collectionVsTarget(stats), [stats]);

  const recon = useMemo(() => reconciliationWorklist(properties), [properties]);
  const returns = useMemo(() => selfAssessmentReturns(properties), [properties]);
  const officers = useMemo(() => officerWorklist(properties), [properties]);

  const unassessedCount = properties.filter((p) => p.flags.includes('unassessed')).length;
  const staleCount = properties.filter((p) => p.flags.includes('stale-owner')).length;
  const redReturns = returns.filter((p) => p.selfAssessment!.band === 'red').length;
  const topUnassessedRecoverable = recon
    .filter((p) => p.flags.includes('unassessed'))
    .reduce((a, p) => a + recoverablePerYear(p), 0);

  const actions = [
    {
      icon: GitCompareArrows,
      text: `Raise ${unassessedCount} corrected/initial assessments on unassessed parcels`,
      value: formatRs(topUnassessedRecoverable),
      to: '/reconciliation',
      apply: () => setFilters({ flag: 'unassessed' }),
    },
    {
      icon: GitCompareArrows,
      text: `Re-point ${staleCount} stale-owner records to the current owner`,
      value: `${staleCount} cases`,
      to: '/reconciliation',
      apply: () => setFilters({ flag: 'stale-owner' }),
    },
    {
      icon: ClipboardCheck,
      text: `Route ${redReturns} red-band self-assessment returns to officers`,
      value: `${redReturns} returns`,
      to: '/self-assessment',
      apply: () => undefined,
    },
    {
      icon: Wallet,
      text: `Aim officers at ${officers.length} highest-yield unpaid demands`,
      value: formatRs(officers.slice(0, 50).reduce((a, p) => a + p.demandRaised, 0)),
      to: '/collection',
      apply: () => undefined,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Command view · sample zone"
        title="Overview"
        subtitle="Your zone, reconciled from data the department already holds. Every figure below traces to a stated method — open “Method” in the top bar."
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile
          icon={Building2}
          label="Properties in zone"
          value={stats.total.toLocaleString('en-IN')}
          sub={`${stats.onRoll.toLocaleString('en-IN')} on roll`}
          footnote="Sample dataset"
        />
        <KpiTile
          icon={Flag}
          label="Flagged by reconciliation"
          value={stats.flaggedCount.toLocaleString('en-IN')}
          sub={`${formatPct(stats.flaggedCount / stats.total)} of parcels`}
        />
        <KpiTile
          icon={Coins}
          label="Indicative recoverable / yr"
          value={formatRs(stats.recoverableTotal)}
          accent="gold"
          footnote="Illustrative applied rate — see Method"
        />
        <KpiTile
          icon={Target}
          label="Collection vs target"
          value={formatPct(stats.collectionRatio)}
          sub={`${formatRs(stats.paidTotal)} of ${formatRs(stats.demandTotal)}`}
        />
      </div>

      {/* What-if recovery lever */}
      <WhatIfLever stats={stats} />

      {/* Charts */}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Collection vs target"
          subtitle="Cumulative, by month (2025, sample)"
          note="Monthly series modelled from the zone collection ratio; mirrors the real ~55% shortfall."
        >
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={collection} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: palette.muted }} />
              <YAxis tickFormatter={rsAxis} tick={{ fontSize: 11, fill: palette.muted }} width={42} />
              <Tooltip
                {...tooltipStyle}
                formatter={(v: number) => formatRs(v)}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="Target"
                stroke={palette.muted}
                strokeDasharray="5 4"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="collected"
                name="Collected"
                stroke={palette.teal2}
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Leakage by cause"
          subtitle="Indicative recoverable attributed to each reconciliation flag"
          note="Σ recoverable/yr by primary flag. Applied rate is illustrative."
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={leakage} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} vertical={false} />
              <XAxis
                dataKey="flag"
                tickFormatter={(f) => flagLabel[f as keyof typeof flagLabel]}
                tick={{ fontSize: 11, fill: palette.muted }}
              />
              <YAxis tickFormatter={rsAxis} tick={{ fontSize: 11, fill: palette.muted }} width={42} />
              <Tooltip
                {...tooltipStyle}
                formatter={(v: number) => formatRs(v)}
                labelFormatter={(f) => flagLabel[f as keyof typeof flagLabel]}
              />
              <Bar dataKey="value" name="Recoverable / yr" radius={[6, 6, 0, 0]}>
                {leakage.map((d) => (
                  <Cell key={d.flag} fill={flagColor[d.flag]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <ChartCard
          title="Arrears aging"
          subtitle="Recoverable by number of arrears cycles"
          note="Buckets by arrears cycles; value is indicative recoverable."
        >
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={aging} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.line} vertical={false} />
              <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: palette.muted }} />
              <YAxis tickFormatter={rsAxis} tick={{ fontSize: 11, fill: palette.muted }} width={42} />
              <Tooltip {...tooltipStyle} formatter={(v: number) => formatRs(v)} />
              <Bar dataKey="value" name="Recoverable" radius={[6, 6, 0, 0]} fill={palette.teal}>
                {aging.map((_, i) => (
                  <Cell key={i} fill={[palette.teal3, palette.gold, palette.goldDk, palette.brick][i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Recommended actions today */}
        <div className="rounded-card border border-line bg-card p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-ink">Recommended actions today</h3>
            <span className="text-[11px] uppercase tracking-wide text-muted">Assistive</span>
          </div>
          <ul className="space-y-2">
            {actions.map((a, i) => {
              const Icon = a.icon;
              return (
                <li key={i}>
                  <button
                    onClick={() => {
                      a.apply();
                      navigate(a.to);
                    }}
                    className="focus-ring group flex w-full items-center gap-3 rounded-lg border border-line bg-card px-3 py-2.5 text-left transition hover:border-teal2/30 hover:bg-tint"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal2/10 text-teal2">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 text-sm text-ink">{a.text}</span>
                    <span className="shrink-0 font-mono text-sm font-semibold text-goldDk">{a.value}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-teal2" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[11px] italic text-muted">
            The system proposes; the officer decides. Each action links into the relevant module.
          </p>
        </div>
      </div>
    </div>
  );
}

function Lever({
  label,
  hint,
  value,
  min,
  max,
  onChange,
  accent,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  accent: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <div>
          <span className="text-[13px] font-semibold text-ink">{label}</span>
          <span className="ml-2 text-[11px] text-muted">{hint}</span>
        </div>
        <span className="font-mono text-[15px] font-semibold" style={{ color: accent }}>
          {value}%
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-current"
        style={{ accentColor: accent }}
        aria-label={label}
      />
    </div>
  );
}

function WhatIfLever({ stats }: { stats: ReturnType<typeof useDataset>['stats'] }) {
  const baseCollect = Math.round(stats.collectionRatio * 100);
  const [closure, setClosure] = useState(0);
  const [collect, setCollect] = useState(baseCollect);

  // Model — every figure derives from this zone's own stats.
  // Closing reconciliation flags converts indicative recoverable into billable demand;
  // raising the collection rate turns more of that demand into money actually banked.
  const newDemand = stats.demandTotal + (closure / 100) * stats.recoverableTotal;
  const projected = (collect / 100) * newDemand;
  const today = stats.paidTotal;
  const fromCollection = Math.max(0, (collect / 100) * stats.demandTotal - today);
  const fromClosure = (collect / 100) * (closure / 100) * stats.recoverableTotal;
  const uplift = projected - today;

  const total = Math.max(projected, today, 1);
  const pTodayW = (today / total) * 100;
  const pCollectW = (fromCollection / total) * 100;
  const pClosureW = (fromClosure / total) * 100;

  const dirty = closure !== 0 || collect !== baseCollect;

  return (
    <div className="mt-5 rounded-card border border-line bg-card p-4 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-goldDk/10 text-goldDk">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[14px] font-semibold text-ink">What-if recovery lever</h3>
            <p className="text-[11px] text-muted">Move the levers — the projection recomputes live from this zone's figures.</p>
          </div>
        </div>
        {dirty && (
          <button
            onClick={() => {
              setClosure(0);
              setCollect(baseCollect);
            }}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-muted transition hover:bg-tint"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to today
          </button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <Lever
            label="Reconciliation closure"
            hint="flags acted on"
            value={closure}
            min={0}
            max={100}
            onChange={setClosure}
            accent={palette.goldDk}
          />
          <Lever
            label="Collection rate"
            hint={`today ${baseCollect}%`}
            value={collect}
            min={baseCollect}
            max={100}
            onChange={setCollect}
            accent={palette.teal2}
          />
          <p className="text-[11px] italic text-muted">
            Closing flags converts indicative recoverable into billable demand; a higher collection rate banks more of it. Applied
            rate is illustrative — see Method.
          </p>
        </div>

        <div className="rounded-lg border border-line bg-tint/40 p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted">Projected collected / yr</p>
              <p className="font-mono text-[26px] font-semibold text-ink">{formatRs(projected)}</p>
            </div>
            {uplift > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-goldDk/12 px-2.5 py-1 text-[12px] font-semibold text-goldDk">
                <TrendingUp className="h-3.5 w-3.5" /> +{formatRs(uplift)} vs today
              </span>
            )}
          </div>

          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-line/50">
            <div className="h-full" style={{ width: `${pTodayW}%`, background: palette.teal2 }} title="Collected today" />
            <div className="h-full" style={{ width: `${pCollectW}%`, background: palette.gold }} title="From higher collection" />
            <div className="h-full" style={{ width: `${pClosureW}%`, background: palette.goldDk }} title="From closing flags" />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            <Legend color={palette.teal2} label="Collected today" value={formatRs(today)} />
            <Legend color={palette.gold} label="From higher collection" value={formatRs(fromCollection)} />
            <Legend color={palette.goldDk} label="From closing flags" value={formatRs(fromClosure)} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {label} <span className="font-mono font-semibold text-ink">{value}</span>
    </span>
  );
}
