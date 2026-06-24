import { useState } from 'react';
import {
  X,
  GitCompareArrows,
  Check,
  ArrowRight,
  Database,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type { Property, Flag, Source } from '../data/types';
import { referenceValue, recoverablePerYear, formatRs } from '../data/methods';
import { flagLabel, flagColor } from '../design/tokens';
import { SourcePill } from './primitives';

type Claim = {
  source: Source;
  asserts: string; // the value this source carries
  detail: string; // supporting line
  authoritative: boolean; // is this the record of authority?
};

type Conflict = {
  flag: Flag;
  field: string;
  question: string;
  claims: Claim[];
  // Outcome shown once the officer picks a source as authoritative.
  resolve: (chosen: Source) => { resolves: boolean; action: string; impact: string };
};

const FLAG_ORDER: Flag[] = ['unassessed', 'commercial-use', 'stale-owner', 'undervalued'];

export function primaryFlag(p: Property): Flag | null {
  return FLAG_ORDER.find((f) => p.flags.includes(f)) ?? null;
}

// Build a grounded conflict from the property's own fields and ledger — no invented data.
export function buildConflict(p: Property): Conflict | null {
  const flag = primaryFlag(p);
  if (!flag) return null;
  const ref = referenceValue(p);
  const recoverable = recoverablePerYear(p);

  if (flag === 'undervalued') {
    return {
      flag,
      field: 'Taxable value',
      question: 'The roll and the valuation sources disagree on this parcel’s value. Which is the record of authority?',
      claims: [
        {
          source: 'E&T roll',
          asserts: formatRs(p.currentAssessment),
          detail: 'Assessed value currently on the tax roll',
          authoritative: false,
        },
        {
          source: p.lastSaleValue > 0 ? 'Registry / e-stamp' : 'DC tables',
          asserts: formatRs(ref),
          detail:
            p.lastSaleValue > 0
              ? `Recorded sale value, ${p.lastSaleDate ?? 'registered'}`
              : `DC-table capital value · ${p.dcZone} · ${p.useType}`,
          authoritative: true,
        },
      ],
      resolve: (chosen) =>
        chosen === 'E&T roll'
          ? { resolves: false, action: 'Roll value retained', impact: 'Gap stays open — flag remains.' }
          : {
              resolves: true,
              action: `Assessment corrected to ${formatRs(ref)}`,
              impact: `Closes a ${formatRs(ref - p.currentAssessment)} gap · ${formatRs(recoverable)} / yr recoverable.`,
            },
    };
  }

  if (flag === 'unassessed') {
    return {
      flag,
      field: 'Roll status',
      question: 'A registered parcel is missing from the tax roll. Which source establishes that it exists?',
      claims: [
        {
          source: 'E&T roll',
          asserts: 'No record',
          detail: 'Parcel does not appear on the tax roll',
          authoritative: false,
        },
        {
          source: p.lastSaleValue > 0 ? 'Registry / e-stamp' : 'Mutation (BOR)',
          asserts: formatRs(ref),
          detail:
            p.lastSaleValue > 0
              ? `Registered sale ${p.lastSaleDate ?? ''} establishes the parcel`
              : 'Mutation on file establishes ownership and extent',
          authoritative: true,
        },
      ],
      resolve: (chosen) =>
        chosen === 'E&T roll'
          ? { resolves: false, action: 'Parcel left off roll', impact: 'Stays unbilled — flag remains.' }
          : {
              resolves: true,
              action: `Initial assessment raised at ${formatRs(ref)}`,
              impact: `Parcel added to roll · ${formatRs(recoverable)} / yr recoverable.`,
            },
    };
  }

  if (flag === 'commercial-use') {
    return {
      flag,
      field: 'Use classification',
      question: 'The roll and field evidence disagree on how this parcel is used. Which is authoritative?',
      claims: [
        {
          source: 'E&T roll',
          asserts: 'Residential',
          detail: 'Use type recorded on the roll',
          authoritative: false,
        },
        {
          source: 'Urban Unit',
          asserts: 'Commercial',
          detail: 'Field / imagery evidence of commercial activity',
          authoritative: true,
        },
      ],
      resolve: (chosen) =>
        chosen === 'E&T roll'
          ? { resolves: false, action: 'Residential class retained', impact: 'Under-rated — flag remains.' }
          : {
              resolves: true,
              action: 'Reclassified to commercial',
              impact: `Reassessed at the commercial DC rate · ${formatRs(recoverable)} / yr recoverable.`,
            },
    };
  }

  // stale-owner — point at the actual latest mutation/sale event in the ledger.
  const mut = [...p.events].reverse().find((e) => e.type === 'mutation' || e.type === 'sale');
  return {
    flag,
    field: 'Owner of record',
    question: 'Two systems name different owners. Which record is current?',
    claims: [
      {
        source: 'E&T roll',
        asserts: p.ownerName,
        detail: 'Owner recorded on the tax roll',
        authoritative: false,
      },
      {
        source: mut?.source ?? 'Mutation (BOR)',
        asserts: 'Current title-holder',
        detail: mut ? `${mut.description} · ${mut.date}` : 'Latest mutation on file supersedes the roll',
        authoritative: true,
      },
    ],
    resolve: (chosen) =>
      chosen === 'E&T roll'
        ? { resolves: false, action: 'Stale owner retained', impact: 'Notices go to the wrong party — flag remains.' }
        : {
            resolves: true,
            action: 'Roll re-pointed to current title-holder',
            impact: 'Demand now reaches the right owner.',
          },
  };
}

export function ConflictResolver({
  property,
  onApply,
  onClose,
}: {
  property: Property;
  onApply: (id: string) => void;
  onClose: () => void;
}) {
  const conflict = buildConflict(property);
  const [chosen, setChosen] = useState<Source | null>(null);
  if (!conflict) return null;

  const outcome = chosen ? conflict.resolve(chosen) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-card border border-line bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line bg-tint px-5 py-3.5">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal2/10 text-teal2">
              <GitCompareArrows className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Source conflict · {conflict.field}</h3>
              <p className="truncate text-[12px] text-muted">
                {property.address} · <span className="font-mono text-teal2">{property.id}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: `${flagColor[conflict.flag]}1f`, color: flagColor[conflict.flag] }}
            >
              {flagLabel[conflict.flag]}
            </span>
            <button onClick={onClose} className="focus-ring rounded-md p-1 text-muted hover:bg-line/40" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-4">
          <p className="mb-3 flex items-center gap-1.5 text-[13px] text-ink">
            <Database className="h-4 w-4 shrink-0 text-muted" /> {conflict.question}
          </p>

          {/* Claim cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {conflict.claims.map((c) => {
              const isChosen = chosen === c.source;
              return (
                <button
                  key={c.source}
                  onClick={() => setChosen(c.source)}
                  className={[
                    'focus-ring rounded-lg border p-3 text-left transition',
                    isChosen ? 'border-teal2 bg-teal2/[0.06] ring-1 ring-teal2/40' : 'border-line bg-card hover:bg-tint',
                  ].join(' ')}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <SourcePill source={c.source} />
                    {c.authoritative ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-teal3">Authoritative</span>
                    ) : (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted/70">On roll</span>
                    )}
                  </div>
                  <div className="font-mono text-[15px] font-semibold text-ink">{c.asserts}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{c.detail}</div>
                  {isChosen && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-teal2">
                      <Check className="h-3 w-3" /> Selected as record of authority
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Outcome */}
          {outcome && (
            <div
              className={[
                'mt-4 flex items-start gap-2 rounded-lg border p-3 text-[12.5px]',
                outcome.resolves ? 'border-teal3/40 bg-teal3/[0.07]' : 'border-gold/40 bg-gold/[0.08]',
              ].join(' ')}
            >
              {outcome.resolves ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal3" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-goldDk" />
              )}
              <div>
                <span className="font-semibold text-ink">{outcome.action}.</span>{' '}
                <span className="text-muted">{outcome.impact}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-line bg-tint/50 px-5 py-3">
          <p className="text-[11px] italic text-muted">
            Proposed correction — writes back to the roll on officer approval. Sample data.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="focus-ring rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-muted hover:bg-tint"
            >
              Cancel
            </button>
            <button
              disabled={!outcome?.resolves}
              onClick={() => outcome?.resolves && onApply(property.id)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-teal2/40 bg-teal2/10 px-3 py-1.5 text-[12px] font-semibold text-teal2 transition hover:bg-teal2/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Apply resolution <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
