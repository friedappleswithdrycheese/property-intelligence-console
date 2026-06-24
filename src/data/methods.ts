import type { Property, Derived, DcZone, UseType, PaymentSegment } from './types';

// ---------------------------------------------------------------------------
// ILLUSTRATIVE CONSTANTS — labelled as such everywhere they surface.
// ---------------------------------------------------------------------------

// Applied rate used for indicative recoverable estimates. ILLUSTRATIVE ONLY.
// Mirrors Punjab's DC-rate UIPT basis (effective 1 Jan 2025): annual tax is a
// small percentage of the notified DC value (the tax base), not of market value.
// A pilot would apply the department's own notified rates on its own data.
export const APPLIED_RATE = 0.005; // 0.5% of the DC value (tax base), per year.

// Notified DC value table — Rs of taxable (DC) value PER MARLA of plot, by zone x use.
// This is the tax base: DC value = dcRate[zone][use] × plotAreaMarla. Annual UIPT
// is then APPLIED_RATE of that base. Illustrative figures, documented in the Method panel.
export const dcRate: Record<DcZone, Record<UseType, number>> = {
  'Zone A': { residential: 1_000_000, commercial: 3_200_000 },
  'Zone B': { residential: 550_000, commercial: 1_500_000 },
  'Zone C': { residential: 260_000, commercial: 750_000 },
};

// Market valuation rate (Rs per covered sq ft), by zone x use — used only to derive
// a realistic market/capital value for context. NOT the tax base.
export const marketSqftRate: Record<DcZone, Record<UseType, number>> = {
  'Zone A': { residential: 21000, commercial: 38000 },
  'Zone B': { residential: 12500, commercial: 23000 },
  'Zone C': { residential: 7200, commercial: 13500 },
};

// Estimated total parcels in the sample zone (used for the coverage ratio).
// The generated on-roll set sits below this to mirror an incomplete roll.
export const ESTIMATED_TOTAL_PARCELS = 3010;

// ---------------------------------------------------------------------------
// CORE FORMULAS (real, consistent). Every derived figure traces back here.
// ---------------------------------------------------------------------------

export function referenceValue(p: Property): number {
  // The taxable (DC) value: notified DC rate per marla × plot area. This is the
  // base the department would actually assess against — a fraction of market value.
  return dcRate[p.dcZone][p.useType] * p.plotAreaMarla;
}

export function assessmentGap(p: Property): number {
  return Math.max(0, referenceValue(p) - p.currentAssessment);
}

export function recoverablePerYear(p: Property): number {
  return Math.round(assessmentGap(p) * APPLIED_RATE);
}

export function paidRatio(p: Property): number {
  if (p.demandRaised <= 0) return 0;
  return Math.min(1, p.paid / p.demandRaised);
}

export function paymentSegment(p: Property): PaymentSegment {
  if (p.paymentStatus === 'No demand raised' || p.demandRaised <= 0) return 'no-demand';
  const r = paidRatio(p);
  if (r >= 0.95) return 'able-and-paying';
  if (p.arrearsCycles >= 3 || r < 0.2) return 'hard-default';
  return 'able-but-unpaid';
}

export function derive(p: Property): Derived {
  return {
    referenceValue: referenceValue(p),
    gap: assessmentGap(p),
    recoverablePerYear: recoverablePerYear(p),
    paidRatio: paidRatio(p),
    segment: paymentSegment(p),
  };
}

// ---------------------------------------------------------------------------
// FORMATTING HELPERS
// ---------------------------------------------------------------------------

// Render large rupee figures in the local crore / lakh idiom, compactly.
export function formatRs(value: number): string {
  if (value === 0) return 'Rs 0';
  const crore = 10_000_000;
  const lakh = 100_000;
  if (Math.abs(value) >= crore) {
    return `Rs ${(value / crore).toFixed(2)} cr`;
  }
  if (Math.abs(value) >= lakh) {
    return `Rs ${(value / lakh).toFixed(1)} lakh`;
  }
  return `Rs ${Math.round(value).toLocaleString('en-IN')}`;
}

export function formatRsFull(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-IN')}`;
}

export function formatPct(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

// ---------------------------------------------------------------------------
// METHOD CATALOG — surfaced in the global "How this works / Method" panel.
// ---------------------------------------------------------------------------

export type MethodEntry = {
  key: string;
  title: string;
  formula: string;
  plain: string;
};

export const methodCatalog: MethodEntry[] = [
  {
    key: 'reference',
    title: 'DC value (tax base)',
    formula: 'referenceValue = dcRate[zone][use] × plotAreaMarla',
    plain:
      'The taxable value the department assesses against: the notified DC rate per marla for the parcel\'s zone and use, times its plot area in marlas. This is the DC-rate basis effective 1 Jan 2025 — a fraction of market value, not the market price itself.',
  },
  {
    key: 'gap',
    title: 'Assessment gap',
    formula: 'gap = max(0, referenceValue − currentAssessment)',
    plain:
      'How far the assessment currently on the roll sits below the correct DC value. For unassessed parcels currentAssessment = 0, so the whole DC value is the gap.',
  },
  {
    key: 'recoverable',
    title: 'Indicative recoverable / year',
    formula: 'recoverablePerYear = round(gap × APPLIED_RATE)',
    plain:
      'An indicative annual figure: the assessment gap times the tax rate on DC value. APPLIED_RATE here is 0.5% and is ILLUSTRATIVE — a pilot applies the department\'s own notified rates on its own data.',
  },
  {
    key: 'coverage',
    title: 'Coverage ratio',
    formula: 'coverage = onRoll parcels / estimated total parcels',
    plain:
      'The share of estimated parcels captured on the roll. Unassessed parcels (registered but never assessed) pull this below 100%.',
  },
  {
    key: 'risk',
    title: 'Self-assessment risk score (0–100)',
    formula:
      'deviation = (expected − declaredEquivalent) / expected → blended with use/category mismatch → 0–100',
    plain:
      'Declared values are compared against the property\'s own prior assessment, neighbours/comparables in the same locality and category, and the DC-zone expectation. Under-declaration and use/category mismatches raise the score. Bands: green < 40, amber 40–70, red > 70.',
  },
  {
    key: 'propensity',
    title: 'Propensity to pay (collection)',
    formula: 'segment ← paidRatio + arrearsCycles',
    plain:
      'Payment history sorts each demand into able-and-paying, able-but-unpaid, hard-default, or no-demand. The officer worklist ranks able-but-unpaid and hard-default by recoverable / year.',
  },
  {
    key: 'leakage',
    title: 'Leakage by cause',
    formula: 'leakage(flag) = Σ recoverablePerYear over properties carrying that flag',
    plain:
      'Total indicative leakage is attributed across the reconciliation flags by summing each flagged property\'s recoverable figure.',
  },
  {
    key: 'ledger',
    title: 'Immutable ledger hash chain',
    formula: 'hash = h(date · type · description · source) ; prevHash links each event to the prior',
    plain:
      'Every fact about a property is appended as an event carrying a deterministic hash of its contents, chained to the previous event\'s hash. "Verify chain" recomputes the chain to confirm nothing was altered. Real logic on internal sample data.',
  },
];
