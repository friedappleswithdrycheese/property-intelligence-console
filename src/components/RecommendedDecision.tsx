import { Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Property, Flag } from '../data/types';
import { derive, formatRs, APPLIED_RATE } from '../data/methods';
import { useStore } from '../state/store';

const actionByFlag: Record<Flag, string> = {
  unassessed: 'Raise initial assessment and enter the parcel on the roll',
  undervalued: 'Raise corrected assessment to the reference value',
  'stale-owner': 'Re-point enforcement to the current owner (NADRA-verified)',
  'commercial-use': 'Re-tag use as commercial and reassess on the commercial basis',
  consistent: 'No action — consistent. Hold as a control case.',
};

export function RecommendedDecision({ property }: { property: Property }) {
  const d = derive(property);
  const showToast = useStore((s) => s.showToast);
  const isConsistent = property.flags.includes('consistent');

  return (
    <div className="overflow-hidden rounded-card border border-teal/20 bg-teal text-white shadow-card">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <Sparkles className="h-4 w-4 text-gold" aria-hidden />
        <h3 className="text-sm font-semibold">Recommended decision</h3>
        <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ice/90">
          The system flags · the officer decides
        </span>
      </div>

      <div className="grid gap-px bg-white/10 sm:grid-cols-3">
        <Metric label="DC value (tax base)" value={formatRs(d.referenceValue)} />
        <Metric label="Current assessment" value={formatRs(property.currentAssessment)} />
        <Metric label="Assessment gap" value={formatRs(d.gap)} accent />
      </div>

      <div className="px-4 py-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] uppercase tracking-wide text-ice/80">
            Indicative recoverable / year
          </span>
        </div>
        <div className="mt-0.5 font-mono text-[26px] font-semibold text-gold">
          {formatRs(d.recoverablePerYear)}
        </div>
        <p className="mt-1 text-[11px] text-ice/80">
          = gap × applied rate ({(APPLIED_RATE * 100).toFixed(1)}%). The applied rate is illustrative; a
          pilot uses the department&rsquo;s notified rates on its own data.
        </p>
      </div>

      <div className="border-t border-white/10 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wide text-ice/80">Next actions</div>
        <ul className="mt-2 space-y-1.5">
          {property.flags.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
              <span className="text-ice/95">{actionByFlag[f]}</span>
            </li>
          ))}
        </ul>

        {!isConsistent && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() =>
                showToast(`Corrected assessment drafted for ${property.id} — routed to officer worklist`)
              }
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-sm font-semibold text-teal transition hover:bg-gold/90"
            >
              <CheckCircle2 className="h-4 w-4" /> Raise corrected assessment
            </button>
            <button
              onClick={() => showToast(`${property.id} added to officer worklist`)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-white ring-1 ring-white/15 transition hover:bg-white/20"
            >
              Add to officer worklist
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-teal px-4 py-3">
      <div className="text-[10px] uppercase tracking-wide text-ice/75">{label}</div>
      <div className={['mt-0.5 font-mono text-[15px] font-semibold', accent ? 'text-gold' : 'text-white'].join(' ')}>
        {value}
      </div>
    </div>
  );
}
