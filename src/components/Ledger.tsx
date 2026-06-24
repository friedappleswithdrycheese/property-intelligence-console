import { useMemo, useRef, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Hash,
  FileSignature,
  Banknote,
  Repeat2,
  RefreshCw,
  Building,
  Flag as FlagIcon,
  ClipboardSignature,
  ArrowLeftRight,
  Pencil,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import type { LedgerEvent, LedgerEventType } from '../data/types';
import { verifyChain, shortHash } from '../data/generator';
import { SourcePill } from './primitives';

const typeIcon: Record<LedgerEventType, typeof Hash> = {
  assessment: FileSignature,
  sale: Banknote,
  mutation: ArrowLeftRight,
  reclassification: RefreshCw,
  'self-assessment': ClipboardSignature,
  payment: Banknote,
  flag: FlagIcon,
  construction: Building,
  conversion: Repeat2,
};

function formatMonth(iso: string): string {
  const [y, m] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(m) - 1] ?? m} ${y}`;
}

// Recompute one event's fingerprint exactly as the chain builder does:
// shortHash(prevHash | date | type | description | source | actor).
function recomputeHash(e: LedgerEvent): string {
  return shortHash(`${e.prevHash ?? 'genesis'}|${e.date}|${e.type}|${e.description}|${e.source}|${e.actor}`);
}

export function Ledger({ events }: { events: LedgerEvent[] }) {
  const [state, setState] = useState<'idle' | 'verifying' | 'verified'>('idle');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [tamper, setTamper] = useState<{ i: number; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The records as they would be read back — with any tampered description applied,
  // but the stored fingerprint left untouched (an attacker can edit data, not forge
  // the seal that was computed over the original).
  const working = useMemo<LedgerEvent[]>(
    () => (tamper ? events.map((e, i) => (i === tamper.i ? { ...e, description: tamper.text } : e)) : events),
    [events, tamper],
  );

  // Live integrity check: index of the first broken link, or -1 if intact.
  const brokenIndex = useMemo(() => verifyChain(working), [working]);
  const tampered = tamper !== null && brokenIndex !== -1;

  function runVerify() {
    if (brokenIndex !== -1) {
      // A break is detectable instantly — no theatrics.
      setState('idle');
      return;
    }
    setState('verifying');
    window.setTimeout(() => setState('verified'), 650);
  }

  function startEditing(i: number) {
    setState('idle');
    setEditingIndex(i);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function onEdit(i: number, text: string) {
    if (text === events[i].description) setTamper(null);
    else setTamper({ i, text });
  }

  function restore() {
    setTamper(null);
    setEditingIndex(null);
    setState('idle');
  }

  // A good target to demonstrate on: the recorded sale, else the first real entry.
  const tamperTarget = useMemo(() => {
    const sale = events.findIndex((e) => e.type === 'sale');
    return sale >= 0 ? sale : Math.min(1, events.length - 1);
  }, [events]);

  return (
    <div className="overflow-hidden rounded-card border border-line bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-tint px-4 py-3">
        <div className="flex items-center gap-2">
          <Hash className="h-4 w-4 text-teal2" aria-hidden />
          <div>
            <h3 className="text-sm font-semibold text-ink">Immutable record · audit trail</h3>
            <p className="text-[11px] text-muted">Append-only · hash-chained · {events.length} events</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {tampered ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brick/15 px-2.5 py-1 text-[11px] font-semibold text-brick">
              <ShieldAlert className="h-3.5 w-3.5" /> Tamper detected
            </span>
          ) : state === 'verified' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal3/15 px-2.5 py-1 text-[11px] font-semibold text-teal3">
              <ShieldCheck className="h-3.5 w-3.5" /> Chain verified ✓
            </span>
          ) : null}

          {tampered ? (
            <button
              onClick={restore}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-brick/30 bg-card px-3 py-1.5 text-[12px] font-medium text-brick transition hover:bg-brick/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore original
            </button>
          ) : (
            <button
              onClick={() => startEditing(tamperTarget)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-muted transition hover:bg-tint"
            >
              <Pencil className="h-3.5 w-3.5" /> Try tampering
            </button>
          )}
          <button
            onClick={runVerify}
            disabled={state === 'verifying'}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-teal2/30 bg-card px-3 py-1.5 text-[12px] font-medium text-teal2 transition hover:bg-teal2/10 disabled:opacity-60"
          >
            {state === 'verifying' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying…
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5" /> Verify chain
              </>
            )}
          </button>
        </div>
      </div>

      {tampered && (
        <div className="flex items-start gap-2 border-b border-brick/30 bg-brick/[0.07] px-4 py-2.5 text-[12.5px] text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brick" />
          <p>
            A value was altered at <span className="font-semibold">{formatMonth(working[brokenIndex].date)}</span>. Its recorded
            fingerprint <span className="font-mono text-brick">#{working[brokenIndex].hash}</span> no longer matches the data —
            recomputed as <span className="font-mono text-brick">#{recomputeHash(working[brokenIndex])}</span>. Every entry below
            it is now untrusted. The seal cannot be re-forged; the original must be restored.
          </p>
        </div>
      )}

      <ol className="ledger-spine relative px-4 py-3 font-mono text-[12.5px]">
        {working.map((e, i) => {
          const Icon = typeIcon[e.type] ?? Hash;
          const active = state === 'verifying';
          const isBroken = brokenIndex !== -1 && i === brokenIndex;
          const isDownstream = brokenIndex !== -1 && i > brokenIndex;
          const isEditing = editingIndex === i;
          return (
            <li
              key={e.id}
              className={[
                'relative flex gap-3 rounded-md py-2.5 transition',
                isBroken ? 'bg-brick/[0.06] ring-1 ring-brick/40' : '',
                isDownstream ? 'opacity-45' : '',
              ].join(' ')}
            >
              <span
                className={[
                  'relative z-[1] mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border bg-card transition',
                  isBroken
                    ? 'border-brick/60 text-brick'
                    : state === 'verified' && !isDownstream
                      ? 'border-teal3/50 text-teal3'
                      : 'border-line text-teal2',
                ].join(' ')}
                style={active ? { transitionDelay: `${i * 60}ms` } : undefined}
              >
                <Icon className="h-3 w-3" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {formatMonth(e.date)}
                  </span>
                  <SourcePill source={e.source} />
                  <span className="font-sans text-[10px] uppercase tracking-wide text-muted/80">{e.actor}</span>
                </div>

                {isEditing ? (
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      ref={inputRef}
                      value={e.description}
                      onChange={(ev) => onEdit(i, ev.target.value)}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter' || ev.key === 'Escape') setEditingIndex(null);
                      }}
                      className="focus-ring w-full rounded-md border border-brick/40 bg-card px-2 py-1 font-sans text-[13px] text-ink"
                      aria-label="Alter recorded entry"
                    />
                    <button
                      onClick={() => setEditingIndex(null)}
                      className="focus-ring shrink-0 rounded-md border border-line px-2 py-1 font-sans text-[11px] text-muted hover:bg-tint"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => startEditing(i)}
                    className="group mt-0.5 flex w-full items-center gap-1.5 text-left"
                    title="Click to attempt altering this recorded entry"
                  >
                    <span className={['font-sans text-[13px]', isBroken ? 'text-brick' : 'text-ink'].join(' ')}>
                      {e.description}
                    </span>
                    <Pencil className="h-3 w-3 shrink-0 text-muted/0 transition group-hover:text-muted/70" aria-hidden />
                  </button>
                )}

                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                  <span className={isBroken ? 'text-brick line-through' : 'text-teal2'}>#{e.hash}</span>
                  {isBroken && <span className="font-semibold text-brick">→ recomputed #{recomputeHash(e)}</span>}
                  <span className="text-line">←</span>
                  <span>prev {e.prevHash ? `#${e.prevHash}` : 'genesis'}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="border-t border-line bg-tint/50 px-4 py-2 text-[11px] italic text-muted">
        Each entry's fingerprint is computed over the one before it. Change any recorded value and its fingerprint stops
        matching — instantly, and for every entry after it. Try it above.
      </div>
    </div>
  );
}
