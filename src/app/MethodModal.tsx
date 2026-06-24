import { useEffect } from 'react';
import { X, FunctionSquare, Workflow } from 'lucide-react';
import { useStore } from '../state/store';
import { methodCatalog, APPLIED_RATE, dcRate } from '../data/methods';

export default function MethodModal() {
  const open = useStore((s) => s.methodOpen);
  const close = useStore((s) => s.closeMethod);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How this works — method and formulas"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 sm:p-8"
      onClick={close}
    >
      <div
        className="card my-4 w-full max-w-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 bg-teal px-6 py-5 text-white">
          <div className="flex items-start gap-3">
            <Workflow className="mt-0.5 h-6 w-6 text-gold" aria-hidden />
            <div>
              <h2 className="text-lg font-semibold">How this works</h2>
              <p className="mt-1 max-w-xl text-sm text-ice/90">
                One immutable record per property is the single source of truth. Every figure on
                every screen derives from the formulas below. The capability is real; the data is
                representative sample data.
              </p>
            </div>
          </div>
          <button
            onClick={close}
            aria-label="Close"
            className="focus-ring rounded-lg p-1.5 text-ice/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-5">
          {/* Pipeline */}
          <div className="mb-5 rounded-card border border-line bg-tint px-4 py-3 text-sm text-ink">
            <span className="font-semibold">Pipeline:</span> Sources → Sync &amp; entity resolution →{' '}
            <span className="font-semibold text-teal">one immutable property record</span> (append-only ·
            audit-logged · tamper-evident) → Analytics · Reporting · Assistive decisions.
          </div>

          {/* Illustrative-rate notice */}
          <div className="mb-5 rounded-card border border-gold/50 bg-gold/10 px-4 py-3 text-sm text-ink">
            <span className="font-semibold text-goldDk">Applied rate is illustrative.</span> Indicative
            recoverable figures use an applied rate of{' '}
            <span className="font-mono font-semibold">{(APPLIED_RATE * 100).toFixed(1)}%</span> of the DC
            value (the tax base), per the DC-rate basis effective 1 Jan 2025. A pilot applies the
            department&rsquo;s own notified rates on its own data.
          </div>

          <ul className="space-y-4">
            {methodCatalog.map((m) => (
              <li key={m.key} className="rounded-card border border-line bg-card p-4">
                <div className="flex items-center gap-2">
                  <FunctionSquare className="h-4 w-4 text-teal2" aria-hidden />
                  <h3 className="text-sm font-semibold text-ink">{m.title}</h3>
                </div>
                <pre className="mt-2 overflow-x-auto rounded-md bg-ink/[0.04] px-3 py-2 font-mono text-[12px] leading-relaxed text-teal">
                  {m.formula}
                </pre>
                <p className="mt-2 text-sm leading-relaxed text-muted">{m.plain}</p>
              </li>
            ))}
          </ul>

          {/* DC rate table */}
          <div className="mt-6">
            <h3 className="eyebrow mb-2">Illustrative DC value table (Rs / marla of plot)</h3>
            <table className="w-full overflow-hidden rounded-card border border-line text-sm">
              <thead className="bg-tint text-left text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Zone</th>
                  <th className="px-3 py-2 font-semibold">Residential</th>
                  <th className="px-3 py-2 font-semibold">Commercial</th>
                </tr>
              </thead>
              <tbody className="font-mono text-ink">
                {(['Zone A', 'Zone B', 'Zone C'] as const).map((z) => (
                  <tr key={z} className="border-t border-line">
                    <td className="px-3 py-2 font-sans font-medium">{z}</td>
                    <td className="px-3 py-2">{dcRate[z].residential.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2">{dcRate[z].commercial.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted">
              Rates and owners are illustrative. Localities are real Lahore names used for realism only;
              no figure represents actual departmental data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
