import { ChevronDown, HelpCircle, PlayCircle, Layers } from 'lucide-react';
import DemonstrationBadge from './Badge';
import { useStore } from '../state/store';

export default function TopBar() {
  const zone = useStore((s) => s.zone);
  const openMethod = useStore((s) => s.openMethod);
  const startTour = useStore((s) => s.startTour);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 bg-teal px-4 text-white shadow-[0_2px_8px_rgba(15,76,92,0.25)]">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
          <Layers className="h-5 w-5 text-gold" aria-hidden />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Property Intelligence Console</div>
          <div className="text-[11px] text-ice/90">Property Tax (UIPT) · intelligence layer</div>
        </div>
      </div>

      <div className="ml-2 hidden md:block">
        <DemonstrationBadge />
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Zone selector (single sample zone in this demo). */}
        <label className="hidden items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm ring-1 ring-white/15 lg:flex">
          <span className="text-[11px] uppercase tracking-wide text-ice/80">Zone</span>
          <span className="relative">
            <select
              aria-label="Select zone"
              value={zone}
              onChange={() => undefined}
              className="cursor-pointer appearance-none bg-transparent pr-5 text-sm font-medium text-white focus:outline-none"
            >
              <option className="text-ink">{zone}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ice/80" />
          </span>
        </label>

        <button
          onClick={startTour}
          className="focus-ring flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-sm font-semibold text-teal transition hover:bg-gold/90"
        >
          <PlayCircle className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Guided tour</span>
        </button>

        <button
          onClick={openMethod}
          className="focus-ring flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium ring-1 ring-white/15 transition hover:bg-white/20"
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Method</span>
        </button>
      </div>
    </header>
  );
}
