import type { Source } from './types';

export type SourceInfo = {
  source: Source;
  owner: string; // the incumbent that holds it
  feeds: string; // which fields it contributes
  note: string;
};

// What each "source" provides, and which incumbent owns it.
// The product consumes these; it never rebuilds or replaces them.
export const sourceCatalog: SourceInfo[] = [
  {
    source: 'E&T roll',
    owner: 'Excise & Taxation / PITB',
    feeds: 'Owner of record, category, current assessment, on-roll status',
    note: 'The assessed-properties roll. Incomplete and outdated in places — the reason reconciliation exists.',
  },
  {
    source: 'e-Pay',
    owner: 'PITB',
    feeds: 'Payment history, demand raised, amount paid, arrears cycles',
    note: 'Records who paid, when and how much. Drives collection segmentation.',
  },
  {
    source: 'Registry / e-stamp',
    owner: 'Board of Revenue',
    feeds: 'Last recorded sale value and date',
    note: 'Recorded transaction values from e-stamping — an independent check on assessed value.',
  },
  {
    source: 'Mutation (BOR)',
    owner: 'Board of Revenue',
    feeds: 'Ownership transfers (current vs roll owner)',
    note: 'Ownership transfers. A mutation newer than the roll owner produces a stale-owner flag.',
  },
  {
    source: 'DC tables',
    owner: 'Board of Revenue',
    feeds: 'Capital value (DC rate × covered area), DC zone basis',
    note: 'Notified capital-value rates by zone and category — the 2025 capital-value basis.',
  },
  {
    source: 'Self-assessment',
    owner: 'Taxpayer portal (PITB)',
    feeds: 'Declared area, category and use',
    note: 'Owner-declared returns under the new online self-assessment regime.',
  },
  {
    source: 'NADRA',
    owner: 'NADRA',
    feeds: 'Owner identity verification',
    note: 'Identity verification for ownership records. Used to resolve owner mismatches.',
  },
  {
    source: 'Urban Unit',
    owner: 'The Urban Unit',
    feeds: 'GIS / satellite / aerial imagery (advanced module only)',
    note: 'GIS and imagery. Consumed only by the advanced imagery module, sequenced last.',
  },
  {
    source: 'System',
    owner: 'This intelligence layer',
    feeds: 'Reconciliation flags, risk scores, recommended decisions',
    note: 'Derived signals produced by this layer on top of the sources above. Never the system of record.',
  },
];

// The incumbents this layer sits on top of — complements, never replaces.
export const incumbents = [
  {
    name: 'PITB',
    role: 'Core database, e-challans, e-Pay, registration rails',
  },
  { name: 'The Urban Unit', role: 'GIS, satellite & aerial imagery' },
  {
    name: 'Board of Revenue',
    role: 'DC valuation tables, mutations, registry, e-stamping',
  },
  { name: 'NADRA', role: 'Identity / owner verification' },
];
