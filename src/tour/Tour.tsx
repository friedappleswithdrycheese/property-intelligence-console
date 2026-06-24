import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ChevronLeft, ChevronRight, Compass } from 'lucide-react';
import { useStore } from '../state/store';

type Step = {
  title: string;
  body: string;
  route: string;
  selectId?: string;
};

// The §11 narrative, walkable end-to-end. Each step is also reachable manually.
export const tourSteps: Step[] = [
  {
    title: 'Your zone, reconciled',
    body: 'This is your sample zone — 2,810 properties, hundreds flagged, indicative recoverable shown. All of it derived from data the department already holds. Notice the pipeline motif in the header.',
    route: '/',
  },
  {
    title: 'The reconciliation worklist',
    body: 'Ranked by indicative recoverable per year. No new survey — this runs on existing rolls, registry, mutations and DC tables.',
    route: '/reconciliation',
  },
  {
    title: 'A DHA house that pays nothing',
    body: 'Registered and sold, but never entered on the roll. It is invisible to enforcement — every year. The capital value is over Rs 12 crore.',
    route: '/property/PB-LHR-0000002',
    selectId: 'PB-LHR-0000002',
  },
  {
    title: 'A Gulberg plot, assessed at less than half',
    body: 'Assessed at Rs 4.1 cr against a recorded sale of Rs 8.85 cr — and enforcement is still chasing the previous owner. Every field is tagged with its source.',
    route: '/property/PB-LHR-0000001',
    selectId: 'PB-LHR-0000001',
  },
  {
    title: 'The immutable record',
    body: 'Every fact — assessment, sale, mutation, reclassification, flag — appended and chained. Run "Verify chain": tamper-evident, end to end.',
    route: '/property/PB-LHR-0000001',
    selectId: 'PB-LHR-0000001',
  },
  {
    title: 'The system flags; your officer decides',
    body: 'The recommended decision shows the gap, the indicative recoverable with its method, and specific next actions tailored to the flags. The decision stays with the officer.',
    route: '/property/PB-LHR-0000001',
    selectId: 'PB-LHR-0000001',
  },
  {
    title: 'Self-assessment, validated',
    body: 'A red-band return: the owner declared a commercial shop as residential. Caught against its neighbours and the DC zone — not by hand.',
    route: '/self-assessment',
    selectId: 'PB-LHR-0000003',
  },
  {
    title: 'Convert demand to cash',
    body: 'Segment by propensity to pay. Nudge the able-but-forgetful cheaply; aim officers at the highest-yield defaulters.',
    route: '/collection',
  },
  {
    title: 'Leadership sees where it leaks',
    body: 'Where leakage concentrates, coverage by category, how collection tracks to target — all live, all from the one record.',
    route: '/analytics',
  },
  {
    title: 'All of it on one immutable record',
    body: 'Built once, reused by every module. We sit on top of PITB, the Urban Unit, Board of Revenue and NADRA — we complement them; we never replace them.',
    route: '/architecture',
  },
];

export default function Tour() {
  const active = useStore((s) => s.tourActive);
  const step = useStore((s) => s.tourStep);
  const setStep = useStore((s) => s.setTourStep);
  const stop = useStore((s) => s.stopTour);
  const selectProperty = useStore((s) => s.selectProperty);
  const navigate = useNavigate();

  const current = tourSteps[step];

  // Drive navigation + selection from the active step.
  useEffect(() => {
    if (!active || !current) return;
    if (current.selectId) selectProperty(current.selectId);
    navigate(current.route);
  }, [active, step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop();
      if (e.key === 'ArrowRight' && step < tourSteps.length - 1) setStep(step + 1);
      if (e.key === 'ArrowLeft' && step > 0) setStep(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, step, setStep, stop]);

  if (!active || !current) return null;

  const isLast = step === tourSteps.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center p-4 sm:p-6">
      <div className="pointer-events-auto w-full max-w-2xl rounded-card border border-teal2/30 bg-card shadow-cardHover">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-teal px-5 py-3 text-white">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-gold" aria-hidden />
            <span className="text-sm font-semibold">Guided tour</span>
            <span className="text-xs text-ice/80">
              Step {step + 1} of {tourSteps.length}
            </span>
          </div>
          <button
            onClick={stop}
            aria-label="End tour"
            className="focus-ring rounded-md p-1 text-ice/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <h3 className="text-base font-semibold text-ink">{current.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{current.body}</p>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex flex-1 gap-1">
              {tourSteps.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Go to step ${i + 1}`}
                  onClick={() => setStep(i)}
                  className={[
                    'h-1.5 flex-1 rounded-full transition',
                    i === step ? 'bg-gold' : i < step ? 'bg-teal3/60' : 'bg-line',
                  ].join(' ')}
                />
              ))}
            </div>
            <button
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="focus-ring flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            {isLast ? (
              <button
                onClick={stop}
                className="focus-ring rounded-lg bg-teal px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal/90"
              >
                Finish
              </button>
            ) : (
              <button
                onClick={() => setStep(step + 1)}
                className="focus-ring flex items-center gap-1 rounded-lg bg-teal px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal/90"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
