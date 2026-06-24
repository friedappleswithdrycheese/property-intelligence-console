import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, UserCheck, FileSearch, ArrowUpRight } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { useStore } from '../state/store';
import { selfAssessmentReturns } from '../state/selectors';
import { formatRs, formatRsFull } from '../data/methods';
import type { Property, RiskBand } from '../data/types';
import { RiskBadge } from '../components/RiskBadge';
import { FlagPills } from '../components/FlagPill';
import { PageHeader, SourcePill } from '../components/primitives';

const bandFilters: (RiskBand | 'all')[] = ['all', 'red', 'amber', 'green'];

export default function SelfAssessment() {
  const { properties } = useDataset();
  const navigate = useNavigate();
  const selectedId = useStore((s) => s.selectedId);
  const showToast = useStore((s) => s.showToast);

  const returns = useMemo(() => selfAssessmentReturns(properties), [properties]);
  const [band, setBand] = useState<RiskBand | 'all'>('all');
  const filtered = useMemo(
    () => (band === 'all' ? returns : returns.filter((p) => p.selfAssessment!.band === band)),
    [returns, band],
  );

  const [activeId, setActiveId] = useState<string | null>(returns[0]?.id ?? null);
  // Honor a tour/deep-link selection if it is a return.
  useEffect(() => {
    if (selectedId && returns.some((p) => p.id === selectedId)) setActiveId(selectedId);
  }, [selectedId, returns]);

  const active = filtered.find((p) => p.id === activeId) ?? filtered[0] ?? null;

  const counts = useMemo(() => {
    return {
      red: returns.filter((p) => p.selfAssessment!.band === 'red').length,
      amber: returns.filter((p) => p.selfAssessment!.band === 'amber').length,
      green: returns.filter((p) => p.selfAssessment!.band === 'green').length,
    };
  }, [returns]);

  return (
    <div>
      <PageHeader
        eyebrow="Version 1 needs no new data"
        title="Self-Assessment Validation"
        subtitle="Owner-declared returns scored against the property’s own history, its neighbours, and the DC-zone expectation. Auto-accept the clean; route the rest to an officer."
      />

      <div className="mb-4 grid grid-cols-3 gap-4">
        <Stat label="Red — route now" value={counts.red} band="red" />
        <Stat label="Amber — review" value={counts.amber} band="amber" />
        <Stat label="Green — auto-accept" value={counts.green} band="green" />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {bandFilters.map((b) => (
          <button
            key={b}
            onClick={() => setBand(b)}
            className={[
              'focus-ring rounded-full border px-3 py-1.5 text-sm font-medium capitalize transition',
              band === b ? 'border-teal2 bg-teal2/10 text-teal2' : 'border-line bg-card text-muted hover:bg-tint',
            ].join(' ')}
          >
            {b === 'all' ? 'All bands' : b}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        {/* Returns list */}
        <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
          <div className="border-b border-line bg-tint px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {filtered.length} submitted returns
          </div>
          <ul className="scroll-thin max-h-[560px] overflow-y-auto">
            {filtered.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => setActiveId(p.id)}
                  className={[
                    'focus-ring flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition',
                    active?.id === p.id ? 'bg-teal2/[0.06]' : 'hover:bg-tint',
                  ].join(' ')}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-ink">{p.address}</div>
                    <div className="font-mono text-[11px] text-teal2">{p.id}</div>
                  </div>
                  <RiskBadge band={p.selfAssessment!.band} score={p.selfAssessment!.riskScore} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Detail */}
        {active ? (
          <ReturnDetail key={active.id} property={active} onOpen={() => navigate(`/property/${active.id}`)} onAction={showToast} />
        ) : (
          <div className="rounded-card border border-line bg-card p-8 text-center text-sm text-muted">
            No returns in this band.
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, band }: { label: string; value: number; band: RiskBand }) {
  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <RiskBadge band={band} />
      </div>
      <div className="mt-1 text-[27px] font-semibold text-ink">{value}</div>
    </div>
  );
}

function ReturnDetail({
  property,
  onOpen,
  onAction,
}: {
  property: Property;
  onOpen: () => void;
  onAction: (msg: string) => void;
}) {
  const sa = property.selfAssessment!;
  const expected = Math.max(property.capitalValue, property.currentAssessment * 1.1);
  const useMismatch = sa.declaredUse !== property.useType;
  const catMismatch = sa.declaredCategory !== property.category;

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-line bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <button onClick={onOpen} className="focus-ring group text-left">
              <h2 className="flex items-center gap-1.5 text-lg font-semibold text-ink">
                {property.address}
                <ArrowUpRight className="h-4 w-4 text-muted transition group-hover:text-teal2" />
              </h2>
            </button>
            <div className="mt-0.5 flex items-center gap-2 text-sm text-muted">
              <span className="font-mono text-teal2">{property.id}</span>
              <span>·</span>
              <span>Filed {sa.submittedDate}</span>
            </div>
          </div>
          <RiskBadge band={sa.band} score={sa.riskScore} />
        </div>

        {/* Declared vs expected */}
        <div className="mt-4 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
          <div className="bg-card px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-muted">Owner declared</div>
            <div className="mt-1 text-sm text-ink">
              <span className="capitalize">{sa.declaredUse}</span> · Category {sa.declaredCategory} ·{' '}
              {sa.declaredArea.toLocaleString('en-IN')} sq ft
            </div>
            <div className="mt-1"><SourcePill source="Self-assessment" /></div>
          </div>
          <div className="bg-card px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-muted">System expects</div>
            <div className="mt-1 text-sm text-ink">
              <span className="capitalize">{property.useType}</span> · Category {property.category} ·{' '}
              {formatRsFull(expected)}
            </div>
            <div className="mt-1"><SourcePill source="DC tables" /></div>
          </div>
        </div>

        {/* Why flagged */}
        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-wide text-muted">Why this was flagged</div>
          <ul className="mt-2 space-y-1.5 text-sm text-ink">
            {sa.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal2" /> {r}
              </li>
            ))}
            {useMismatch && (
              <li className="flex gap-2 text-brick">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brick" /> Declared use
                ({sa.declaredUse}) differs from recorded use ({property.useType}).
              </li>
            )}
            {catMismatch && (
              <li className="flex gap-2 text-goldDk">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-goldDk" /> Declared category
                ({sa.declaredCategory}) is below the zone norm ({property.category}).
              </li>
            )}
          </ul>
        </div>

        {/* Comparables / context */}
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <Mini label="Capital value (DC)" value={formatRs(property.capitalValue)} />
          <Mini label="Recorded sale" value={property.lastSaleValue ? formatRs(property.lastSaleValue) : 'None'} />
          <Mini label="Current assessment" value={property.currentAssessment ? formatRs(property.currentAssessment) : 'Unassessed'} />
        </div>
        <p className="mt-2 text-[11px] italic text-muted">
          Comparison is against the property&rsquo;s own prior assessment, neighbours in {property.locality}{' '}
          (Cat {property.category}), and the {property.dcZone} expectation. Bands: green &lt; 40, amber 40–70, red &gt; 70.
        </p>

        <div className="mt-3">
          <FlagPills flags={property.flags} />
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          {sa.band === 'green' ? (
            <button
              onClick={() => onAction(`${property.id} return auto-accepted`)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-teal3 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-teal3/90"
            >
              <CheckCircle2 className="h-4 w-4" /> Auto-accept return
            </button>
          ) : (
            <>
              <button
                onClick={() => onAction(`${property.id} routed to officer`)}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-teal px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-teal/90"
              >
                <UserCheck className="h-4 w-4" /> Route to officer
              </button>
              <button
                onClick={() => onAction(`${property.id} marked for audit`)}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-tint"
              >
                <FileSearch className="h-4 w-4" /> Mark audited
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-paper px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-0.5 font-mono text-[13px] font-semibold text-ink">{value}</div>
    </div>
  );
}
