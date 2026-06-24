import type { Property, Flag, PaymentSegment, Category, DcZone } from '../data/types';
import { derive, recoverablePerYear, ESTIMATED_TOTAL_PARCELS } from '../data/methods';

export type ZoneStats = {
  total: number;
  onRoll: number;
  flaggedCount: number;
  recoverableTotal: number;
  demandTotal: number;
  paidTotal: number;
  collectionRatio: number;
  coverageRatio: number;
};

export function computeZoneStats(props: Property[]): ZoneStats {
  let onRoll = 0;
  let flaggedCount = 0;
  let recoverableTotal = 0;
  let demandTotal = 0;
  let paidTotal = 0;
  for (const p of props) {
    if (p.onRoll) onRoll++;
    if (!p.flags.includes('consistent')) flaggedCount++;
    recoverableTotal += recoverablePerYear(p);
    demandTotal += p.demandRaised;
    paidTotal += p.paid;
  }
  return {
    total: props.length,
    onRoll,
    flaggedCount,
    recoverableTotal,
    demandTotal,
    paidTotal,
    collectionRatio: demandTotal > 0 ? paidTotal / demandTotal : 0,
    coverageRatio: onRoll / ESTIMATED_TOTAL_PARCELS,
  };
}

const REAL_FLAGS: Flag[] = ['undervalued', 'unassessed', 'stale-owner', 'commercial-use'];

export function leakageByCause(props: Property[]): { flag: Flag; value: number; count: number }[] {
  const map = new Map<Flag, { value: number; count: number }>();
  for (const f of REAL_FLAGS) map.set(f, { value: 0, count: 0 });
  for (const p of props) {
    if (p.flags.includes('consistent')) continue;
    const rec = recoverablePerYear(p);
    // Attribute the property's recoverable to its primary (first real) flag.
    const primary = p.flags.find((f) => f !== 'consistent');
    if (!primary) continue;
    const entry = map.get(primary)!;
    entry.value += rec;
    entry.count += 1;
  }
  return REAL_FLAGS.map((flag) => ({ flag, ...map.get(flag)! })).sort((a, b) => b.value - a.value);
}

export function leakageByLocality(props: Property[]): { locality: string; value: number }[] {
  const map = new Map<string, number>();
  for (const p of props) {
    if (p.flags.includes('consistent')) continue;
    map.set(p.locality, (map.get(p.locality) ?? 0) + recoverablePerYear(p));
  }
  return [...map.entries()]
    .map(([locality, value]) => ({ locality, value }))
    .sort((a, b) => b.value - a.value);
}

export function leakageByCategory(props: Property[]): { category: Category; value: number }[] {
  const map = new Map<Category, number>([
    ['A', 0],
    ['B', 0],
    ['C', 0],
  ]);
  for (const p of props) {
    if (p.flags.includes('consistent')) continue;
    map.set(p.category, (map.get(p.category) ?? 0) + recoverablePerYear(p));
  }
  return (['A', 'B', 'C'] as Category[]).map((category) => ({ category, value: map.get(category)! }));
}

export function coverageByCategory(
  props: Property[],
): { category: Category; onRoll: number; total: number; ratio: number }[] {
  const map = new Map<Category, { onRoll: number; total: number }>([
    ['A', { onRoll: 0, total: 0 }],
    ['B', { onRoll: 0, total: 0 }],
    ['C', { onRoll: 0, total: 0 }],
  ]);
  for (const p of props) {
    const e = map.get(p.category)!;
    e.total++;
    if (p.onRoll) e.onRoll++;
  }
  return (['A', 'B', 'C'] as Category[]).map((category) => {
    const e = map.get(category)!;
    return { category, onRoll: e.onRoll, total: e.total, ratio: e.total ? e.onRoll / e.total : 0 };
  });
}

export type Segmented = Record<PaymentSegment, { count: number; recoverable: number; demand: number }>;

export function segmentCollection(props: Property[]): Segmented {
  const base: Segmented = {
    'able-and-paying': { count: 0, recoverable: 0, demand: 0 },
    'able-but-unpaid': { count: 0, recoverable: 0, demand: 0 },
    'hard-default': { count: 0, recoverable: 0, demand: 0 },
    'no-demand': { count: 0, recoverable: 0, demand: 0 },
  };
  for (const p of props) {
    const d = derive(p);
    const e = base[d.segment];
    e.count++;
    e.recoverable += d.recoverablePerYear;
    e.demand += p.demandRaised;
  }
  return base;
}

// Reconciliation worklist: flagged properties ranked by recoverable/yr.
export function reconciliationWorklist(props: Property[]): Property[] {
  return props
    .filter((p) => !p.flags.includes('consistent'))
    .sort((a, b) => recoverablePerYear(b) - recoverablePerYear(a));
}

// Officer collection worklist: actionable segments, ranked by recoverable.
export function officerWorklist(props: Property[]): Property[] {
  return props
    .filter((p) => {
      const seg = derive(p).segment;
      return seg === 'able-but-unpaid' || seg === 'hard-default';
    })
    .sort((a, b) => recoverablePerYear(b) - recoverablePerYear(a));
}

export function selfAssessmentReturns(props: Property[]): Property[] {
  return props
    .filter((p) => p.selfAssessment !== null)
    .sort((a, b) => (b.selfAssessment!.riskScore ?? 0) - (a.selfAssessment!.riskScore ?? 0));
}

// Monthly collection vs target (sample series across 2025).
export function collectionVsTarget(stats: ZoneStats): {
  month: string;
  target: number;
  collected: number;
}[] {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Cumulative target ramps to full demand; collected ramps to ~collectionRatio of it.
  const out: { month: string; target: number; collected: number }[] = [];
  const finalCollectedFrac = stats.collectionRatio;
  for (let i = 0; i < 12; i++) {
    const frac = (i + 1) / 12;
    const target = Math.round(stats.demandTotal * frac);
    // Collection lags early, catches a little late — but stays under target.
    const lag = 0.78 + 0.22 * frac;
    const collected = Math.round(stats.demandTotal * frac * finalCollectedFrac * lag);
    out.push({ month: months[i], target, collected });
  }
  return out;
}

// Arrears aging buckets (by arrears cycles), value = recoverable.
export function arrearsAging(props: Property[]): { bucket: string; value: number; count: number }[] {
  const buckets = [
    { bucket: 'Current', test: (c: number) => c === 0 },
    { bucket: '1 cycle', test: (c: number) => c === 1 },
    { bucket: '2 cycles', test: (c: number) => c === 2 },
    { bucket: '3+ cycles', test: (c: number) => c >= 3 },
  ];
  return buckets.map((b) => {
    let value = 0;
    let count = 0;
    for (const p of props) {
      if (p.onRoll && b.test(p.arrearsCycles)) {
        value += recoverablePerYear(p);
        count++;
      }
    }
    return { bucket: b.bucket, value, count };
  });
}

// Anomaly outliers for analytics scatter: assessment ratio vs reference.
export function anomalyPoints(
  props: Property[],
): { id: string; locality: string; reference: number; ratio: number; flagged: boolean }[] {
  return props
    .filter((p) => p.onRoll && p.currentAssessment > 0)
    .map((p) => {
      const d = derive(p);
      return {
        id: p.id,
        locality: p.locality,
        reference: d.referenceValue,
        ratio: d.referenceValue > 0 ? p.currentAssessment / d.referenceValue : 1,
        flagged: !p.flags.includes('consistent'),
      };
    });
}

export const LOCALITY_LIST = [
  'Gulberg III',
  'DHA Phase V',
  'DHA Phase VI',
  'Model Town',
  'Johar Town',
  'Garden Town',
  'Faisal Town',
  'Township',
  'Iqbal Town',
  'Wapda Town',
];

export const ZONE_LIST: DcZone[] = ['Zone A', 'Zone B', 'Zone C'];
