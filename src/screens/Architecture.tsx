import {
  Database,
  GitMerge,
  Lock,
  BarChart3,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { sourceCatalog, incumbents } from '../data/sources';
import { methodCatalog } from '../data/methods';
import { PageHeader } from '../components/primitives';

export default function Architecture() {
  return (
    <div>
      <PageHeader
        eyebrow="How it works"
        title="Architecture"
        subtitle="One immutable property record is the spine. Built once, reused by every module. An intelligence layer on top of the incumbents — it consumes their data; it never replaces them."
      />

      {/* Pipeline diagram */}
      <div className="rounded-card border border-line bg-card p-5 shadow-card">
        <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1.1fr_auto_1fr]">
          {/* Sources */}
          <Stage icon={Database} tone="plain" title="Sources" subtitle="Department data, as it is today">
            <ul className="mt-2 space-y-1 text-[12px] text-muted">
              {['E&T roll', 'e-Pay', 'Registry / e-stamp', 'Mutations (BOR)', 'DC tables', 'Self-assessment', 'NADRA', 'Urban Unit'].map(
                (s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-teal2" /> {s}
                  </li>
                ),
              )}
            </ul>
          </Stage>

          <Arrow />

          {/* The record (centre, accent) */}
          <div className="flex flex-col rounded-card border border-gold/40 bg-teal p-4 text-white shadow-card">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-gold" />
              <h3 className="text-sm font-semibold">One immutable property record</h3>
            </div>
            <p className="mt-1 text-[12px] text-ice/90">Single source of truth, between sync and every downstream module.</p>
            <div className="mt-3 space-y-1.5 text-[12px]">
              {[
                'Append-only',
                'Audit-logged',
                'Tamper-evident (hash-chained)',
              ].map((t) => (
                <div key={t} className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal3" /> {t}
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-md bg-white/10 px-2.5 py-1.5 text-center text-[11px] text-ice/90">
              Sync &amp; entity resolution feeds it · everything reads from it
            </div>
          </div>

          <Arrow />

          {/* Outputs */}
          <Stage icon={BarChart3} tone="plain" title="Assistive outputs" subtitle="Every screen reads the record">
            <ul className="mt-2 space-y-1 text-[12px] text-muted">
              {['Reconciliation', 'Self-assessment validation', 'Collection', 'Analytics', 'Reporting', 'Assistive decisions'].map(
                (s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-gold" /> {s}
                  </li>
                ),
              )}
            </ul>
          </Stage>
        </div>

        {/* Sync note */}
        <div className="mt-4 flex items-center justify-center gap-2 text-[12px] text-muted">
          <GitMerge className="h-4 w-4 text-teal2" />
          Sync &amp; entity resolution links every source fact to the right parcel before it is appended.
        </div>
      </div>

      {/* Data lineage */}
      <div className="mt-5 overflow-hidden rounded-card border border-line bg-card shadow-card">
        <div className="border-b border-line bg-tint px-4 py-2.5 text-[14px] font-semibold text-ink">
          Data lineage — which source feeds which field
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
              <th className="px-4 py-2 font-semibold">Source</th>
              <th className="px-4 py-2 font-semibold">Held by</th>
              <th className="px-4 py-2 font-semibold">Feeds</th>
            </tr>
          </thead>
          <tbody>
            {sourceCatalog.map((s) => (
              <tr key={s.source} className="border-b border-line last:border-0 align-top hover:bg-tint">
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center rounded-full bg-teal2/10 px-2 py-0.5 text-[11px] font-medium text-teal2">
                    {s.source}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-muted">{s.owner}</td>
                <td className="px-4 py-2.5 text-ink">
                  {s.feeds}
                  <div className="mt-0.5 text-[11px] text-muted">{s.note}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Where we fit */}
        <div className="rounded-card border border-line bg-card p-5 shadow-card">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal2" />
            <h3 className="text-[14px] font-semibold text-ink">Where we fit</h3>
          </div>
          <p className="mt-1 text-sm text-muted">
            An intelligence layer on top of the existing systems. It complements them — it never rebuilds or
            replaces them.
          </p>
          <ul className="mt-3 space-y-2">
            {incumbents.map((inc) => (
              <li key={inc.name} className="flex items-start gap-3 rounded-lg border border-line bg-paper px-3 py-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal2/10 text-[11px] font-semibold text-teal2">
                  {inc.name.slice(0, 2)}
                </span>
                <div>
                  <div className="text-sm font-medium text-ink">{inc.name}</div>
                  <div className="text-[12px] text-muted">{inc.role}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Methods in plain language */}
        <div className="rounded-card border border-line bg-card p-5 shadow-card">
          <h3 className="text-[14px] font-semibold text-ink">The methods, in plain language</h3>
          <p className="mt-1 text-sm text-muted">Every figure on every screen derives from these.</p>
          <ul className="mt-3 space-y-3">
            {methodCatalog.slice(0, 6).map((m) => (
              <li key={m.key}>
                <div className="text-sm font-semibold text-ink">{m.title}</div>
                <div className="mt-0.5 font-mono text-[11px] text-teal">{m.formula}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Stage({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof Database;
  tone: 'plain';
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-card border border-line bg-paper p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal2/10 text-teal2">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="text-[11px] text-muted">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex items-center justify-center text-muted">
      <ArrowRight className="hidden h-5 w-5 lg:block" />
      <ArrowDown className="h-5 w-5 lg:hidden" />
    </div>
  );
}
