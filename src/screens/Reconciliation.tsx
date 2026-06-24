import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Check, Info, GitCompareArrows, ShieldCheck } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { useStore } from '../state/store';
import { reconciliationWorklist } from '../state/selectors';
import { recoverablePerYear, formatRs } from '../data/methods';
import type { Flag, Property } from '../data/types';
import { FlagPills } from '../components/FlagPill';
import { PageHeader, Card } from '../components/primitives';
import { ConflictResolver, primaryFlag } from '../components/ConflictResolver';
import { flagLabel, flagColor } from '../design/tokens';

const FILTERS: (Flag | 'all')[] = ['all', 'undervalued', 'unassessed', 'stale-owner', 'commercial-use'];

export default function Reconciliation() {
  const { properties } = useDataset();
  const navigate = useNavigate();
  const flag = useStore((s) => s.filters.flag);
  const setFilters = useStore((s) => s.setFilters);
  const worklist = useStore((s) => s.worklist);
  const toggleWorklist = useStore((s) => s.toggleWorklist);
  const showToast = useStore((s) => s.showToast);

  const [resolverFor, setResolverFor] = useState<Property | null>(null);
  const [resolved, setResolved] = useState<Set<string>>(new Set());

  const ranked = useMemo(() => reconciliationWorklist(properties), [properties]);
  const shown = useMemo(
    () => (flag === 'all' || flag === 'consistent' ? ranked : ranked.filter((p) => p.flags.includes(flag))),
    [ranked, flag],
  );
  const totalRecoverable = useMemo(
    () => shown.reduce((a, p) => a + recoverablePerYear(p), 0),
    [shown],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Runs on existing data · no new survey"
        title="Reconciliation"
        subtitle="The flagged worklist, ranked by indicative recoverable per year. Built from the roll, registry, mutations and DC tables you already hold."
      />

      {/* Summary header */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="eyebrow">Cases shown</div>
          <div className="mt-1 text-[27px] font-semibold text-ink">{shown.length.toLocaleString('en-IN')}</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Indicative recoverable / yr</div>
          <div className="mt-1 text-[27px] font-semibold text-goldDk">{formatRs(totalRecoverable)}</div>
          <div className="mt-0.5 text-[11px] italic text-muted">Across shown cases · illustrative rate</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">On officer worklist</div>
          <div className="mt-1 text-[27px] font-semibold text-teal2">{worklist.size}</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Reconciled this session</div>
          <div className="mt-1 text-[27px] font-semibold text-teal3">{resolved.size}</div>
          <div className="mt-0.5 text-[11px] italic text-muted">Source conflicts resolved</div>
        </Card>
      </div>

      {/* Flag filter chips */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const isActive = flag === f || (f === 'all' && (flag === 'all' || flag === 'consistent'));
          return (
            <button
              key={f}
              onClick={() => setFilters({ flag: f })}
              className={[
                'focus-ring rounded-full border px-3 py-1.5 text-sm font-medium transition',
                isActive ? 'border-teal2 bg-teal2/10 text-teal2' : 'border-line bg-card text-muted hover:bg-tint',
              ].join(' ')}
              style={isActive && f !== 'all' ? { color: flagColor[f as Flag], borderColor: flagColor[f as Flag] } : undefined}
            >
              {f === 'all' ? 'All flags' : flagLabel[f as Flag]}
            </button>
          );
        })}
      </div>

      {/* Worklist */}
      <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
        <div className="grid grid-cols-[1fr_200px_130px_210px] items-center gap-3 border-b border-line bg-tint px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
          <span>Property</span>
          <span>Flags</span>
          <span className="text-right">Recoverable / yr</span>
          <span className="text-right">Action</span>
        </div>
        <ul className="scroll-thin max-h-[560px] overflow-y-auto">
          {shown.slice(0, 250).map((p) => {
            const onList = worklist.has(p.id);
            const isResolved = resolved.has(p.id);
            const canResolve = primaryFlag(p) !== null;
            return (
              <li
                key={p.id}
                className={[
                  'grid grid-cols-[1fr_200px_130px_210px] items-center gap-3 border-b border-line px-4 py-3 transition hover:bg-tint',
                  isResolved ? 'bg-teal3/[0.05]' : '',
                ].join(' ')}
              >
                <button onClick={() => navigate(`/property/${p.id}`)} className="focus-ring min-w-0 text-left">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">{p.address}</span>
                    {p.isHero && (
                      <span className="rounded-full bg-gold/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-goldDk">
                        Example
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-teal2">{p.id}</div>
                </button>
                {isResolved ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-teal3/15 px-2 py-0.5 text-[11px] font-semibold text-teal3">
                    <ShieldCheck className="h-3.5 w-3.5" /> Reconciled
                  </span>
                ) : (
                  <FlagPills flags={p.flags} />
                )}
                <span className="text-right font-mono text-sm font-semibold text-goldDk">
                  {formatRs(recoverablePerYear(p))}
                </span>
                <div className="flex justify-end gap-1.5">
                  {canResolve && !isResolved && (
                    <button
                      onClick={() => setResolverFor(p)}
                      className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-teal2/30 bg-card px-2.5 py-1.5 text-[12px] font-medium text-teal2 transition hover:bg-teal2/10"
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" /> Resolve
                    </button>
                  )}
                  <button
                    onClick={() => {
                      toggleWorklist(p.id);
                      showToast(onList ? `${p.id} removed from worklist` : `${p.id} added to officer worklist`);
                    }}
                    className={[
                      'focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition',
                      onList
                        ? 'border-teal3/40 bg-teal3/10 text-teal3'
                        : 'border-line bg-card text-ink hover:bg-tint',
                    ].join(' ')}
                  >
                    {onList ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {onList ? 'On worklist' : 'Add'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {shown.length > 250 && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
          <Info className="h-3.5 w-3.5" /> Showing the top 250 by recoverable. Narrow by flag to see the rest.
        </p>
      )}

      {resolverFor && (
        <ConflictResolver
          property={resolverFor}
          onClose={() => setResolverFor(null)}
          onApply={(id) => {
            setResolved((prev) => new Set(prev).add(id));
            setResolverFor(null);
            showToast(`${id} reconciled · roll corrected to the record of authority`);
          }}
        />
      )}
    </div>
  );
}
