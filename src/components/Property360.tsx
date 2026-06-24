import type { ReactNode } from 'react';
import { MapPin, AlertTriangle, User2 } from 'lucide-react';
import type { Property } from '../data/types';
import { formatRsFull, formatRs, derive } from '../data/methods';
import { FlagPills } from './FlagPill';
import { Ledger } from './Ledger';
import { RecommendedDecision } from './RecommendedDecision';
import { RiskBadge } from './RiskBadge';
import { SourcePill } from './primitives';

function Field({
  label,
  source,
  children,
  warn,
}: {
  label: string;
  source: string;
  children: ReactNode;
  warn?: boolean;
}) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
        <SourcePill source={source} />
      </div>
      <div
        className={[
          'mt-1 text-sm font-medium',
          warn ? 'text-brick' : 'text-ink',
        ].join(' ')}
      >
        {children}
      </div>
    </div>
  );
}

export function Property360({ property }: { property: Property }) {
  const d = derive(property);
  const under = property.currentAssessment > 0 && property.currentAssessment < d.referenceValue * 0.7;
  const unassessed = property.flags.includes('unassessed');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-card border border-line bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-muted">
              <MapPin className="h-4 w-4" aria-hidden />
              <span className="text-sm">{property.locality}</span>
              {property.isHero && (
                <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-goldDk">
                  Curated example
                </span>
              )}
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">{property.address}</h1>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted">
              <span className="font-mono text-teal2">{property.id}</span>
              <span>·</span>
              <span>Category {property.category}</span>
              <span>·</span>
              <span>{property.dcZone}</span>
              <span>·</span>
              <span className="capitalize">{property.useType}</span>
            </div>
          </div>
          <div className="text-right">
            <FlagPills flags={property.flags} />
            {property.selfAssessment && (
              <div className="mt-2 flex justify-end">
                <RiskBadge band={property.selfAssessment.band} score={property.selfAssessment.riskScore} />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-5">
          {/* Field grid with source tags */}
          <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
            <div className="border-b border-line bg-tint px-4 py-2.5 text-[13px] font-semibold text-ink">
              Property record · source-tagged fields
            </div>
            <div className="grid gap-px bg-line sm:grid-cols-2">
              <Field label="Owner of record" source="E&T roll">
                <span className="flex items-center gap-1.5">
                  <User2 className="h-3.5 w-3.5 text-muted" /> {property.ownerName}
                </span>
              </Field>
              <Field
                label="Owner verification"
                source="NADRA"
                warn={property.ownerStatus !== 'Verified · 1 record'}
              >
                {property.ownerStatus}
              </Field>
              <Field label="Plot / covered area" source="E&T roll">
                {property.plotAreaMarla} marla · {property.coveredSqft.toLocaleString('en-IN')} sq ft
              </Field>
              <Field label="DC zone & basis" source="DC tables">
                {property.dcZone} · DC-rate basis (2025)
              </Field>
              <Field label="DC value (tax base)" source="DC tables">
                {formatRsFull(d.referenceValue)}
              </Field>
              <Field label="Market value (context)" source="Registry / e-stamp">
                {formatRsFull(property.capitalValue)}
              </Field>
              <Field
                label="Current assessment"
                source="E&T roll"
                warn={unassessed || under}
              >
                {unassessed ? (
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> Not on roll — unassessed
                  </span>
                ) : (
                  <>
                    {formatRsFull(property.currentAssessment)}
                    {under && (
                      <span className="ml-1 inline-flex items-center gap-1 text-[11px]">
                        <AlertTriangle className="h-3 w-3" /> below reference
                      </span>
                    )}
                  </>
                )}
              </Field>
              <Field label="Last recorded sale" source="Registry / e-stamp">
                {property.lastSaleValue > 0
                  ? `${formatRsFull(property.lastSaleValue)} · ${property.lastSaleDate}`
                  : 'None recorded'}
              </Field>
              <Field label="Payment status" source="e-Pay">
                {property.paymentStatus}
                {property.arrearsCycles > 0 && (
                  <span className="ml-1 text-[11px] text-brick">
                    · {property.arrearsCycles} arrears {property.arrearsCycles === 1 ? 'cycle' : 'cycles'}
                  </span>
                )}
              </Field>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line bg-card px-4 py-2.5">
              <span className="text-[11px] uppercase tracking-wide text-muted">Indicative recoverable / yr</span>
              <span className="font-mono text-sm font-semibold text-goldDk">{formatRs(d.recoverablePerYear)}</span>
            </div>
          </div>

          {/* The immutable ledger — signature element */}
          <Ledger events={property.events} />
        </div>

        {/* Recommended decision */}
        <div className="space-y-5">
          <RecommendedDecision property={property} />

          {property.selfAssessment && (
            <div className="rounded-card border border-line bg-card p-4 shadow-card">
              <h3 className="text-sm font-semibold text-ink">Self-assessment return</h3>
              <p className="mt-1 text-xs text-muted">
                Filed {property.selfAssessment.submittedDate} · declared{' '}
                <span className="capitalize">{property.selfAssessment.declaredUse}</span>, Category{' '}
                {property.selfAssessment.declaredCategory},{' '}
                {property.selfAssessment.declaredArea.toLocaleString('en-IN')} sq ft
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {property.selfAssessment.reasons.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-teal2">·</span> {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
