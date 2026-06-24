import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { useStore } from '../state/store';
import { LOCALITY_LIST } from '../state/selectors';
import { recoverablePerYear, formatRs } from '../data/methods';
import type { Property, Flag, Category, PaymentStatus } from '../data/types';
import { FlagPills } from '../components/FlagPill';
import { PageHeader } from '../components/primitives';
import { flagLabel } from '../design/tokens';

const ROW_H = 60;
const OVERSCAN = 6;

const FLAG_OPTIONS: Flag[] = ['undervalued', 'unassessed', 'stale-owner', 'commercial-use', 'consistent'];
const CAT_OPTIONS: Category[] = ['A', 'B', 'C'];
const PAY_OPTIONS: PaymentStatus[] = ['Paid', 'Partial', 'Arrears', 'No demand raised'];

function Select<T extends string>({
  label,
  value,
  options,
  render,
  onChange,
}: {
  label: string;
  value: T | 'all';
  options: readonly T[];
  render?: (v: T) => string;
  onChange: (v: T | 'all') => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | 'all')}
        className="focus-ring rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm text-ink"
      >
        <option value="all">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {render ? render(o) : o}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function PropertyExplorer() {
  const { properties } = useDataset();
  const navigate = useNavigate();
  const filters = useStore((s) => s.filters);
  const setFilters = useStore((s) => s.setFilters);
  const resetFilters = useStore((s) => s.resetFilters);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return properties.filter((p) => {
      if (filters.locality !== 'all' && p.locality !== filters.locality) return false;
      if (filters.flag !== 'all' && !p.flags.includes(filters.flag)) return false;
      if (filters.category !== 'all' && p.category !== filters.category) return false;
      if (filters.payment !== 'all' && p.paymentStatus !== filters.payment) return false;
      if (q) {
        const hay = `${p.id} ${p.address} ${p.ownerName} ${p.locality}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, filters]);

  // Lightweight virtualization.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const viewport = 560;
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const end = Math.min(filtered.length, Math.ceil((scrollTop + viewport) / ROW_H) + OVERSCAN);
  const visible = filtered.slice(start, end);

  const active =
    filters.search ||
    filters.locality !== 'all' ||
    filters.flag !== 'all' ||
    filters.category !== 'all' ||
    filters.payment !== 'all';

  return (
    <div>
      <PageHeader
        eyebrow="Single source of truth"
        title="Property Explorer"
        subtitle="Every parcel in the sample zone reads from one immutable record. Search and filter, then open a Property 360."
      />

      {/* Filter bar */}
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-card p-3 shadow-card">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            placeholder="Search by ID, address, owner, locality…"
            className="focus-ring w-full rounded-lg border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted"
          />
        </div>
        <Select label="Locality" value={filters.locality} options={LOCALITY_LIST} onChange={(v) => setFilters({ locality: v })} />
        <Select label="Flag" value={filters.flag} options={FLAG_OPTIONS} render={(f) => flagLabel[f]} onChange={(v) => setFilters({ flag: v })} />
        <Select label="Category" value={filters.category} options={CAT_OPTIONS} onChange={(v) => setFilters({ category: v })} />
        <Select label="Payment" value={filters.payment} options={PAY_OPTIONS} onChange={(v) => setFilters({ payment: v })} />
        {active && (
          <button
            onClick={resetFilters}
            className="focus-ring inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted hover:bg-tint"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <div className="mb-2 flex items-center justify-between text-sm text-muted">
        <span>
          <span className="font-semibold text-ink">{filtered.length.toLocaleString('en-IN')}</span> of{' '}
          {properties.length.toLocaleString('en-IN')} properties
        </span>
        <span className="text-[11px] uppercase tracking-wide">Sorted by record order</span>
      </div>

      {/* Header row */}
      <div className="grid grid-cols-[1fr_120px_220px_110px] items-center gap-3 rounded-t-card border border-b-0 border-line bg-tint px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
        <span>Property</span>
        <span>Category · pay</span>
        <span>Flags</span>
        <span className="text-right">Recoverable / yr</span>
      </div>

      {/* Virtualized list */}
      <div
        ref={scrollRef}
        onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
        className="scroll-thin overflow-y-auto rounded-b-card border border-line bg-card"
        style={{ height: viewport }}
      >
        <div style={{ height: filtered.length * ROW_H, position: 'relative' }}>
          {visible.map((p, i) => (
            <Row
              key={p.id}
              property={p}
              top={(start + i) * ROW_H}
              onClick={() => navigate(`/property/${p.id}`)}
            />
          ))}
          {filtered.length === 0 && (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
              No properties match these filters. Clear a filter to widen the search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ property, top, onClick }: { property: Property; top: number; onClick: () => void }) {
  const rec = recoverablePerYear(property);
  return (
    <button
      onClick={onClick}
      style={{ position: 'absolute', top, height: ROW_H, left: 0, right: 0 }}
      className="focus-ring grid grid-cols-[1fr_120px_220px_110px] items-center gap-3 border-b border-line px-4 text-left transition hover:bg-tint"
    >
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-ink">{property.address}</div>
        <div className="font-mono text-[11px] text-teal2">{property.id}</div>
      </div>
      <div className="text-xs text-muted">
        <div>Cat {property.category}</div>
        <div className="truncate">{property.paymentStatus}</div>
      </div>
      <div>
        <FlagPills flags={property.flags} />
      </div>
      <div className="text-right font-mono text-sm font-semibold text-goldDk">
        {rec > 0 ? formatRs(rec) : '—'}
      </div>
    </button>
  );
}
