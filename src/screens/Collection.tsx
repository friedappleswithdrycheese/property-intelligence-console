import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Megaphone, Send, MessageSquare, Phone, Globe } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { useStore } from '../state/store';
import { segmentCollection, officerWorklist } from '../state/selectors';
import { recoverablePerYear, formatRs, derive } from '../data/methods';
import type { PaymentSegment } from '../data/types';
import { PageHeader } from '../components/primitives';

const segMeta: Record<PaymentSegment, { label: string; tone: string; desc: string }> = {
  'able-and-paying': { label: 'Able & paying', tone: 'text-teal3', desc: 'Paid in full — leave alone' },
  'able-but-unpaid': { label: 'Able but unpaid', tone: 'text-goldDk', desc: 'Nudge: cheap to convert' },
  'hard-default': { label: 'Hard default', tone: 'text-brick', desc: 'Enforce: highest effort' },
  'no-demand': { label: 'No demand raised', tone: 'text-muted', desc: 'Assess first — no demand exists' },
};

const channels = [
  { key: 'sms', label: 'SMS', icon: MessageSquare },
  { key: 'ivr', label: 'IVR', icon: Phone },
  { key: 'portal', label: 'Portal', icon: Globe },
];

export default function Collection() {
  const { properties } = useDataset();
  const navigate = useNavigate();
  const showToast = useStore((s) => s.showToast);

  const segments = useMemo(() => segmentCollection(properties), [properties]);
  const worklist = useMemo(() => officerWorklist(properties), [properties]);

  const [targetSeg, setTargetSeg] = useState<PaymentSegment>('able-but-unpaid');
  const [selChannels, setSelChannels] = useState<Set<string>>(new Set(['sms']));
  const [reach, setReach] = useState(60);

  const segData = segments[targetSeg];
  // Indicative conversion (illustrative): more channels + more reach -> more uplift.
  const channelBoost = 0.06 * selChannels.size;
  const conversion = Math.min(0.55, (0.12 + channelBoost) * (reach / 100));
  const indicativeUplift = Math.round(segData.demand * (reach / 100) * conversion);

  function toggleChannel(k: string) {
    setSelChannels((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Convert existing demand to cash"
        title="Collection"
        subtitle="Segment by propensity to pay, aim officers at the highest-yield defaulters, and nudge the able-but-forgetful cheaply."
      />

      {/* Segmentation */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(Object.keys(segments) as PaymentSegment[]).map((seg) => {
          const d = segments[seg];
          const m = segMeta[seg];
          return (
            <div key={seg} className="rounded-card border border-line bg-card p-4 shadow-card">
              <div className={['eyebrow', m.tone].join(' ')}>{m.label}</div>
              <div className="mt-1 text-[24px] font-semibold text-ink">{d.count.toLocaleString('en-IN')}</div>
              <div className="mt-0.5 text-sm text-muted">
                {seg === 'no-demand' ? 'No demand' : `${formatRs(d.demand)} demand`}
              </div>
              <div className="mt-1 text-[11px] italic text-muted">{m.desc}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Officer worklist */}
        <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-line bg-tint px-4 py-2.5">
            <h3 className="text-[14px] font-semibold text-ink">Officer worklist</h3>
            <span className="text-[11px] uppercase tracking-wide text-muted">
              Able-but-unpaid + hard-default · by recoverable
            </span>
          </div>
          <div className="grid grid-cols-[1fr_130px_120px] gap-3 border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
            <span>Property · owner</span>
            <span>Segment</span>
            <span className="text-right">Recoverable / yr</span>
          </div>
          <ul className="scroll-thin max-h-[460px] overflow-y-auto">
            {worklist.slice(0, 120).map((p) => {
              const seg = derive(p).segment;
              return (
                <li
                  key={p.id}
                  className="grid grid-cols-[1fr_130px_120px] items-center gap-3 border-b border-line px-4 py-2.5 hover:bg-tint"
                >
                  <button onClick={() => navigate(`/property/${p.id}`)} className="focus-ring min-w-0 text-left">
                    <div className="truncate text-sm font-medium text-ink">{p.ownerName}</div>
                    <div className="truncate font-mono text-[11px] text-teal2">{p.id} · {p.locality}</div>
                  </button>
                  <span className={['text-xs font-medium', segMeta[seg].tone].join(' ')}>{segMeta[seg].label}</span>
                  <span className="text-right font-mono text-sm font-semibold text-goldDk">
                    {formatRs(recoverablePerYear(p))}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Reminder campaign builder */}
        <div className="rounded-card border border-line bg-card p-4 shadow-card">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-teal2" />
            <h3 className="text-[14px] font-semibold text-ink">Reminder campaign</h3>
          </div>
          <p className="mt-1 text-xs text-muted">Build a sample nudge and preview indicative reach.</p>

          <label className="mt-4 block text-[11px] uppercase tracking-wide text-muted">Target segment</label>
          <select
            value={targetSeg}
            onChange={(e) => setTargetSeg(e.target.value as PaymentSegment)}
            className="focus-ring mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink"
          >
            {(Object.keys(segMeta) as PaymentSegment[]).map((s) => (
              <option key={s} value={s}>
                {segMeta[s].label} ({segments[s].count})
              </option>
            ))}
          </select>

          <div className="mt-3 text-[11px] uppercase tracking-wide text-muted">Channels</div>
          <div className="mt-1 flex gap-2">
            {channels.map((c) => {
              const Icon = c.icon;
              const on = selChannels.has(c.key);
              return (
                <button
                  key={c.key}
                  onClick={() => toggleChannel(c.key)}
                  className={[
                    'focus-ring inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                    on ? 'border-teal2 bg-teal2/10 text-teal2' : 'border-line bg-card text-muted hover:bg-tint',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5" /> {c.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px] uppercase tracking-wide text-muted">
            <span>Reach</span>
            <span className="font-mono text-ink">{reach}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={reach}
            onChange={(e) => setReach(Number(e.target.value))}
            className="mt-1 w-full accent-teal2"
          />

          {/* What-if preview */}
          <div className="mt-4 rounded-card border border-teal/15 bg-teal px-4 py-3 text-white">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-ice/75">Est. reach</div>
                <div className="mt-0.5 font-mono text-lg font-semibold">
                  {Math.round(segData.count * (reach / 100)).toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-ice/75">Indicative uplift</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-gold">{formatRs(indicativeUplift)}</div>
              </div>
            </div>
            <p className="mt-2 text-[10px] italic text-ice/80">
              Illustrative conversion ({(conversion * 100).toFixed(0)}%) — for demonstration only.
            </p>
          </div>

          <button
            onClick={() =>
              showToast(
                `Campaign queued · ${segMeta[targetSeg].label} · ${[...selChannels].join(', ').toUpperCase() || 'no channel'}`,
              )
            }
            disabled={selChannels.size === 0}
            className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 text-sm font-semibold text-teal transition hover:bg-gold/90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Queue campaign (sample)
          </button>

          {/* Outcomes tracker (sample) */}
          <div className="mt-4 border-t border-line pt-3">
            <div className="text-[11px] uppercase tracking-wide text-muted">Outcomes (sample)</div>
            <div className="mt-2 space-y-1.5 text-sm">
              <Outcome label="Reminders sent" value="14,200" />
              <Outcome label="Portal logins" value="3,420" />
              <Outcome label="Payments cleared" value="1,915" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Outcome({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-mono font-semibold text-ink">{value}</span>
    </div>
  );
}
