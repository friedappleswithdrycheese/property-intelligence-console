import { ShieldAlert } from 'lucide-react';

// Persistent honesty badge. Never removed — present on every screen via the top bar.
export default function DemonstrationBadge() {
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-gold"
      title="This is a demonstration on representative sample data — not a production system and not connected to live government data."
    >
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
      <span className="uppercase">Demonstration · sample data</span>
    </div>
  );
}
