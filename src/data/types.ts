export type Source =
  | 'E&T roll'
  | 'e-Pay'
  | 'Registry / e-stamp'
  | 'Mutation (BOR)'
  | 'DC tables'
  | 'Self-assessment'
  | 'NADRA'
  | 'Urban Unit'
  | 'System';

export type Flag =
  | 'undervalued'
  | 'unassessed'
  | 'stale-owner'
  | 'commercial-use'
  | 'consistent';

export type Category = 'A' | 'B' | 'C';
export type DcZone = 'Zone A' | 'Zone B' | 'Zone C';
export type UseType = 'residential' | 'commercial';

export type LedgerEventType =
  | 'assessment'
  | 'sale'
  | 'mutation'
  | 'reclassification'
  | 'self-assessment'
  | 'payment'
  | 'flag'
  | 'construction'
  | 'conversion';

export type LedgerEvent = {
  id: string;
  date: string; // ISO 'YYYY-MM'
  type: LedgerEventType;
  description: string;
  source: Source;
  actor: 'system' | 'officer' | 'owner';
  hash: string; // short deterministic hash of contents
  prevHash: string | null; // previous event hash -> append-only chain
};

export type RiskBand = 'green' | 'amber' | 'red';

export type SelfAssessment = {
  submittedDate: string;
  declaredArea: number; // sq ft
  declaredCategory: Category;
  declaredUse: UseType;
  riskScore: number; // 0-100
  band: RiskBand;
  reasons: string[];
  status: 'auto-accepted' | 'routed-to-officer' | 'audited';
} | null;

export type OwnerStatus =
  | 'Verified · 1 record'
  | 'Mismatch — 2 records'
  | 'Mismatch — stale record';

export type PaymentStatus = 'Paid' | 'Partial' | 'Arrears' | 'No demand raised';

export type Property = {
  id: string; // e.g. 'PB-LHR-0042199'
  address: string;
  locality: string;
  category: Category;
  dcZone: DcZone;
  useType: UseType;
  plotAreaMarla: number;
  coveredSqft: number;
  capitalValue: number; // Rs market/capital value (context only — covered area x market rate)
  currentAssessment: number; // Rs DC value carried on the roll (0 if unassessed)
  lastSaleValue: number; // Rs (0 if none)
  lastSaleDate: string | null;
  ownerName: string;
  ownerStatus: OwnerStatus;
  onRoll: boolean;
  paymentStatus: PaymentStatus;
  arrearsCycles: number;
  demandRaised: number; // Rs this cycle
  paid: number; // Rs this cycle
  flags: Flag[];
  events: LedgerEvent[];
  selfAssessment: SelfAssessment;
  isHero: boolean;
};

// Derived values computed in methods.ts
export type PaymentSegment =
  | 'able-and-paying'
  | 'able-but-unpaid'
  | 'hard-default'
  | 'no-demand';

export type Derived = {
  referenceValue: number;
  gap: number;
  recoverablePerYear: number;
  paidRatio: number;
  segment: PaymentSegment;
};
