import type {
  Property,
  Flag,
  Category,
  DcZone,
  UseType,
  LedgerEvent,
  OwnerStatus,
  PaymentStatus,
  SelfAssessment,
  RiskBand,
} from './types';
import { dcRate, marketSqftRate } from './methods';

// ---------------------------------------------------------------------------
// Deterministic RNG (mulberry32) + string seed hash (xmur3).
// Same seed -> identical dataset every run. Keeps the demo stable.
// ---------------------------------------------------------------------------

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seed: string) {
  const s = xmur3(seed);
  const rand = mulberry32(s());
  return {
    next: rand,
    int: (min: number, max: number) => min + Math.floor(rand() * (max - min + 1)),
    float: (min: number, max: number) => min + rand() * (max - min),
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)],
    chance: (p: number) => rand() < p,
  };
}

// Deterministic short hash for ledger events (FNV-1a -> base36, padded).
export function shortHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(7, '0').slice(0, 7);
}

// Recompute the hash chain to confirm integrity (real logic, sample data).
// Returns the index of the first broken link, or -1 if the chain is intact.
export function verifyChain(
  events: { date: string; type: string; description: string; source: string; actor: string; hash: string; prevHash: string | null }[],
): number {
  let prevHash: string | null = null;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    const payload = `${prevHash ?? 'genesis'}|${e.date}|${e.type}|${e.description}|${e.source}|${e.actor}`;
    if (shortHash(payload) !== e.hash || e.prevHash !== prevHash) return i;
    prevHash = e.hash;
  }
  return -1;
}

// ---------------------------------------------------------------------------
// Sample reference data (obviously illustrative).
// ---------------------------------------------------------------------------

type LocalityDef = { name: string; zone: DcZone; cat: Category; block: string[] };

const LOCALITIES: LocalityDef[] = [
  { name: 'Gulberg III', zone: 'Zone A', cat: 'A', block: ['C', 'D', 'E', 'H', 'K'] },
  { name: 'DHA Phase V', zone: 'Zone A', cat: 'A', block: ['A', 'B', 'C', 'J', 'L'] },
  { name: 'DHA Phase VI', zone: 'Zone A', cat: 'A', block: ['A', 'D', 'K', 'M', 'N'] },
  { name: 'Model Town', zone: 'Zone A', cat: 'A', block: ['A', 'B', 'F', 'Q', 'R'] },
  { name: 'Johar Town', zone: 'Zone B', cat: 'B', block: ['G1', 'G2', 'H3', 'J2', 'R1'] },
  { name: 'Garden Town', zone: 'Zone B', cat: 'B', block: ['Ahmad', 'Babar', 'Tipu', 'Atta'] },
  { name: 'Faisal Town', zone: 'Zone B', cat: 'B', block: ['A', 'B', 'C', 'D'] },
  { name: 'Township', zone: 'Zone C', cat: 'C', block: ['A1', 'A2', 'B1', 'C2'] },
  { name: 'Iqbal Town', zone: 'Zone C', cat: 'C', block: ['Karim', 'Nizam', 'Hunza', 'Gulshan'] },
  { name: 'Wapda Town', zone: 'Zone C', cat: 'C', block: ['G1', 'G2', 'H', 'J'] },
];

// Locality selection weights (Zone A localities slightly fewer, more value).
const LOCALITY_WEIGHTS = [9, 8, 8, 8, 13, 11, 11, 12, 11, 9];

const FIRST_NAMES = [
  'Ahmed', 'Bilal', 'Faisal', 'Hassan', 'Imran', 'Junaid', 'Kamran', 'Nadeem',
  'Omar', 'Rizwan', 'Saad', 'Tariq', 'Usman', 'Waqar', 'Yasir', 'Zubair',
  'Ayesha', 'Fatima', 'Hina', 'Iqra', 'Maryam', 'Nimra', 'Rabia', 'Sana',
];
const LAST_NAMES = [
  'Khan', 'Malik', 'Cheema', 'Butt', 'Sheikh', 'Qureshi', 'Chaudhry', 'Awan',
  'Gondal', 'Bhatti', 'Sandhu', 'Warraich', 'Dar', 'Mughal', 'Bajwa', 'Raza',
];

function weightedLocality(rng: ReturnType<typeof makeRng>): LocalityDef {
  const total = LOCALITY_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = rng.float(0, total);
  for (let i = 0; i < LOCALITIES.length; i++) {
    r -= LOCALITY_WEIGHTS[i];
    if (r <= 0) return LOCALITIES[i];
  }
  return LOCALITIES[LOCALITIES.length - 1];
}

function ownerName(rng: ReturnType<typeof makeRng>): string {
  return `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`;
}

function pad(n: number, len: number): string {
  return n.toString().padStart(len, '0');
}

// ---------------------------------------------------------------------------
// Ledger chain builder — assigns deterministic hashes + prevHash links.
// ---------------------------------------------------------------------------

type RawEvent = Omit<LedgerEvent, 'id' | 'hash' | 'prevHash'>;

function buildChain(propId: string, raw: RawEvent[]): LedgerEvent[] {
  const events: LedgerEvent[] = [];
  let prevHash: string | null = null;
  raw.forEach((e, i) => {
    const payload = `${prevHash ?? 'genesis'}|${e.date}|${e.type}|${e.description}|${e.source}|${e.actor}`;
    const hash = shortHash(payload);
    events.push({
      id: `${propId}-E${pad(i + 1, 2)}`,
      ...e,
      hash,
      prevHash,
    });
    prevHash = hash;
  });
  return events;
}

// ---------------------------------------------------------------------------
// Self-assessment risk scoring (mirrors methods.ts narrative).
// ---------------------------------------------------------------------------

function buildSelfAssessment(
  rng: ReturnType<typeof makeRng>,
  p: {
    locality: string;
    category: Category;
    useType: UseType;
    zone: DcZone;
    coveredSqft: number;
    currentAssessment: number;
    capitalValue: number;
    flags: Flag[];
  },
): SelfAssessment {
  const expected = Math.max(p.capitalValue, p.currentAssessment * 1.1);

  // Declared equivalent: honest declarations sit near expected; flagged ones under-declare.
  let underFactor = rng.float(0.92, 1.02);
  const reasons: string[] = [];
  let declaredUse: UseType = p.useType;
  let declaredCategory: Category = p.category;

  if (p.flags.includes('undervalued')) {
    underFactor = rng.float(0.45, 0.7);
    reasons.push('Declared value well below DC-zone expectation');
  }
  if (p.flags.includes('commercial-use')) {
    declaredUse = 'residential';
    underFactor = Math.min(underFactor, rng.float(0.4, 0.6));
    reasons.push('Declared residential; comparable use in block is commercial');
  }
  if (p.flags.includes('consistent') && rng.chance(0.15)) {
    declaredCategory = p.category === 'A' ? 'B' : p.category === 'B' ? 'C' : 'C';
    reasons.push('Declared category below the zone norm');
  }

  const declaredEquivalent = expected * underFactor;
  const declaredArea = Math.round(p.coveredSqft * rng.float(0.85, 1.0));

  let deviation = (expected - declaredEquivalent) / expected; // 0..~0.6
  if (declaredUse !== p.useType) deviation += 0.22;
  if (declaredCategory !== p.category) deviation += 0.12;

  const riskScore = Math.max(2, Math.min(100, Math.round(deviation * 130)));
  const band: RiskBand = riskScore > 70 ? 'red' : riskScore >= 40 ? 'amber' : 'green';

  if (reasons.length === 0) {
    reasons.push('Within tolerance of comparables and prior assessment');
  } else {
    reasons.push(`Comparables in ${p.locality} (Cat ${p.category}) imply a higher value`);
  }

  const status =
    band === 'green'
      ? 'auto-accepted'
      : rng.chance(0.5)
        ? 'routed-to-officer'
        : 'audited';

  return {
    submittedDate: `2025-${pad(rng.int(2, 9), 2)}`,
    declaredArea,
    declaredCategory,
    declaredUse,
    riskScore,
    band,
    reasons,
    status,
  };
}

// ---------------------------------------------------------------------------
// One generated property.
// ---------------------------------------------------------------------------

function makeProperty(seed: string, index: number): Property {
  const rng = makeRng(`${seed}::prop::${index}`);
  const loc = weightedLocality(rng);
  const block = rng.pick(loc.block);
  const plotNo = `${rng.int(1, 240)}${rng.chance(0.4) ? '-' + rng.pick(['A', 'B', 'C']) : ''}`;
  const id = `PB-LHR-${pad(40000 + index, 7)}`;

  // Use type: mostly residential; commercial more likely in Zone A/B.
  const useType: UseType = rng.chance(loc.cat === 'A' ? 0.14 : loc.cat === 'B' ? 0.1 : 0.07)
    ? 'commercial'
    : 'residential';

  const category = loc.cat;
  const zone = loc.zone;

  // Covered area by category.
  const sqftRange =
    category === 'A' ? [3000, 7200] : category === 'B' ? [1800, 3600] : [850, 1900];
  const coveredSqft = Math.round(rng.int(sqftRange[0], sqftRange[1]) / 50) * 50;
  const plotAreaMarla = Math.max(3, Math.round(coveredSqft / 360));

  // Market/capital value (context only) — covered area at the market sq-ft rate.
  const capitalValue = coveredSqft * marketSqftRate[zone][useType];
  // DC value: the tax base the department assesses against (per-marla DC rate).
  const correctDc = dcRate[zone][useType] * plotAreaMarla;

  // ---- Flag assignment to hit target distributions ----
  const flags: Flag[] = [];
  let onRoll = true;
  if (rng.chance(0.05)) flags.push('unassessed');
  if (!flags.includes('unassessed')) {
    if (rng.chance(0.075)) flags.push('undervalued');
    if (rng.chance(0.03)) flags.push('stale-owner');
    if (useType === 'commercial' && rng.chance(0.28)) flags.push('commercial-use');
  }
  if (flags.length === 0) flags.push('consistent');

  // ---- Sale history ----
  const hasSale = rng.chance(0.32) || flags.includes('undervalued');
  let lastSaleValue = 0;
  let lastSaleDate: string | null = null;
  if (hasSale) {
    const mult = flags.includes('undervalued') ? rng.float(1.05, 1.35) : rng.float(0.9, 1.2);
    lastSaleValue = Math.round((capitalValue * mult) / 100000) * 100000;
    lastSaleDate = `20${pad(rng.int(20, 24), 2)}-${pad(rng.int(1, 12), 2)}`;
  }

  // ---- Current assessment (DC basis) by flag profile ----
  // currentAssessment is a DC value carried on the roll; the gap to correctDc drives recoverable.
  let currentAssessment: number;
  if (flags.includes('unassessed')) {
    currentAssessment = 0;
    onRoll = false;
  } else if (flags.includes('commercial-use')) {
    // Assessed on the residential DC rate despite commercial use.
    currentAssessment = Math.round((dcRate[zone].residential * plotAreaMarla * rng.float(0.6, 0.85)) / 1000) * 1000;
  } else if (flags.includes('undervalued')) {
    currentAssessment = Math.round((correctDc * rng.float(0.3, 0.55)) / 1000) * 1000;
  } else if (flags.includes('stale-owner')) {
    currentAssessment = Math.round((correctDc * rng.float(0.75, 0.92)) / 1000) * 1000;
  } else {
    currentAssessment = Math.round((correctDc * rng.float(0.85, 0.97)) / 1000) * 1000;
  }

  // ---- Owner ----
  const owner = ownerName(rng);
  const ownerStatus: OwnerStatus = flags.includes('stale-owner')
    ? rng.chance(0.5)
      ? 'Mismatch — 2 records'
      : 'Mismatch — stale record'
    : 'Verified · 1 record';

  // ---- Payments (tuned so zone collection lands near ~55%) ----
  let paymentStatus: PaymentStatus;
  let demandRaised = 0;
  let paid = 0;
  let arrearsCycles = 0;
  if (!onRoll) {
    paymentStatus = 'No demand raised';
  } else {
    demandRaised = Math.max(3000, Math.round((currentAssessment * 0.005) / 100) * 100);
    const r = rng.next();
    if (r < 0.42) {
      paymentStatus = 'Paid';
      paid = demandRaised;
    } else if (r < 0.75) {
      paymentStatus = 'Partial';
      paid = Math.round((demandRaised * rng.float(0.3, 0.55)) / 100) * 100;
      arrearsCycles = rng.int(0, 2);
    } else {
      paymentStatus = 'Arrears';
      paid = 0;
      arrearsCycles = rng.int(1, 4);
    }
  }

  // ---- Ledger events (coherent with flags) ----
  const raw: RawEvent[] = [];
  const baseYear = rng.int(2009, 2016);
  if (onRoll) {
    raw.push({
      date: `${baseYear}-${pad(rng.int(1, 12), 2)}`,
      type: 'assessment',
      description: `Initial assessment recorded · Category ${category}`,
      source: 'E&T roll',
      actor: 'officer',
    });
  } else {
    raw.push({
      date: `${baseYear}-${pad(rng.int(1, 12), 2)}`,
      type: 'construction',
      description: 'Construction completion recorded; not yet on tax roll',
      source: 'Urban Unit',
      actor: 'system',
    });
  }
  if (lastSaleDate) {
    raw.push({
      date: lastSaleDate,
      type: 'sale',
      description: `Sale registered · recorded value ${formatShortRs(lastSaleValue)}`,
      source: 'Registry / e-stamp',
      actor: 'owner',
    });
  }
  if (flags.includes('stale-owner')) {
    raw.push({
      date: `20${pad(rng.int(21, 24), 2)}-${pad(rng.int(1, 12), 2)}`,
      type: 'mutation',
      description: 'Ownership transfer recorded; roll still shows prior owner',
      source: 'Mutation (BOR)',
      actor: 'owner',
    });
  }
  raw.push({
    date: '2025-01',
    type: 'reclassification',
    description: 'Reclassified onto capital-value (DC-rate) basis',
    source: 'DC tables',
    actor: 'system',
  });
  const sa = rng.chance(0.22)
    ? buildSelfAssessment(rng, {
        locality: loc.name,
        category,
        useType,
        zone,
        coveredSqft,
        currentAssessment,
        capitalValue,
        flags,
      })
    : null;
  if (sa) {
    raw.push({
      date: sa.submittedDate,
      type: 'self-assessment',
      description: `Self-assessment return filed · declared ${sa.declaredUse}, Cat ${sa.declaredCategory}`,
      source: 'Self-assessment',
      actor: 'owner',
    });
  }
  if (paid > 0) {
    raw.push({
      date: `2025-${pad(rng.int(2, 10), 2)}`,
      type: 'payment',
      description: `Payment received · ${formatShortRs(paid)} of ${formatShortRs(demandRaised)}`,
      source: 'e-Pay',
      actor: 'owner',
    });
  }
  // System flag events (actor: system) for any non-consistent flag.
  for (const f of flags) {
    if (f === 'consistent') continue;
    raw.push({
      date: `2025-${pad(rng.int(9, 12), 2)}`,
      type: 'flag',
      description: flagEventText(f),
      source: 'System',
      actor: 'system',
    });
  }

  const events = buildChain(id, raw);

  return {
    id,
    address: `Plot ${plotNo}, Block ${block}, ${loc.name}`,
    locality: loc.name,
    category,
    dcZone: zone,
    useType,
    plotAreaMarla,
    coveredSqft,
    capitalValue,
    currentAssessment,
    lastSaleValue,
    lastSaleDate,
    ownerName: owner,
    ownerStatus,
    onRoll,
    paymentStatus,
    arrearsCycles,
    demandRaised,
    paid,
    flags,
    events,
    selfAssessment: sa,
    isHero: false,
  };
}

function flagEventText(f: Flag): string {
  switch (f) {
    case 'undervalued':
      return 'System flag · assessment below reference value';
    case 'unassessed':
      return 'System flag · registered parcel absent from tax roll';
    case 'stale-owner':
      return 'System flag · enforcement points to superseded owner';
    case 'commercial-use':
      return 'System flag · commercial use assessed on residential basis';
    default:
      return 'System flag · consistent';
  }
}

function formatShortRs(v: number): string {
  const cr = 10_000_000;
  const lakh = 100_000;
  if (v >= cr) return `Rs ${(v / cr).toFixed(2)} cr`;
  if (v >= lakh) return `Rs ${(v / lakh).toFixed(1)} lakh`;
  return `Rs ${v.toLocaleString('en-IN')}`;
}

// ---------------------------------------------------------------------------
// Hand-authored "hero" properties with clean, legible narratives.
// ---------------------------------------------------------------------------

type HeroSpec = {
  idx: number;
  address: string;
  locality: string;
  category: Category;
  zone: DcZone;
  useType: UseType;
  coveredSqft: number;
  capitalValue: number;
  currentAssessment: number;
  lastSaleValue: number;
  lastSaleDate: string | null;
  flags: Flag[];
  owner: string;
  ownerStatus: OwnerStatus;
  onRoll: boolean;
  paymentStatus: PaymentStatus;
  arrearsCycles: number;
  selfAssessmentBand?: RiskBand;
};

const HERO_SPECS: HeroSpec[] = [
  {
    idx: 1, address: 'Plot 12-B, Block C, Gulberg III', locality: 'Gulberg III', category: 'A',
    zone: 'Zone A', useType: 'residential', coveredSqft: 5200, capitalValue: 92_000_000,
    currentAssessment: 5_600_000, lastSaleValue: 88_500_000, lastSaleDate: '2023-08',
    flags: ['undervalued', 'stale-owner'], owner: 'Tariq Cheema', ownerStatus: 'Mismatch — 2 records',
    onRoll: true, paymentStatus: 'Arrears', arrearsCycles: 3,
  },
  {
    idx: 2, address: 'Plot 8, Block L, DHA Phase VI', locality: 'DHA Phase VI', category: 'A',
    zone: 'Zone A', useType: 'residential', coveredSqft: 6400, capitalValue: 120_000_000,
    currentAssessment: 0, lastSaleValue: 118_000_000, lastSaleDate: '2022-11', // 18 marla → DC 18,000,000
    flags: ['unassessed'], owner: 'Saad Qureshi', ownerStatus: 'Verified · 1 record',
    onRoll: false, paymentStatus: 'No demand raised', arrearsCycles: 0,
  },
  {
    idx: 3, address: 'Shop 4, Block F, Model Town', locality: 'Model Town', category: 'A',
    zone: 'Zone A', useType: 'commercial', coveredSqft: 1800, capitalValue: 68_400_000,
    currentAssessment: 3_500_000, lastSaleValue: 46_500_000, lastSaleDate: '2024-02',
    flags: ['undervalued', 'commercial-use'], owner: 'Imran Sheikh', ownerStatus: 'Verified · 1 record',
    onRoll: true, paymentStatus: 'Partial', arrearsCycles: 1, selfAssessmentBand: 'red',
  },
  {
    idx: 4, address: 'Office 2, Block B1, Township', locality: 'Township', category: 'C',
    zone: 'Zone C', useType: 'commercial', coveredSqft: 3200, capitalValue: 43_200_000,
    currentAssessment: 0, lastSaleValue: 60_000_000, lastSaleDate: '2023-05', // 9 marla comm → DC 6,750,000
    flags: ['unassessed', 'commercial-use'], owner: 'Nadeem Bhatti', ownerStatus: 'Verified · 1 record',
    onRoll: false, paymentStatus: 'No demand raised', arrearsCycles: 0,
  },
  {
    idx: 5, address: 'Plot 41, Block G2, Johar Town', locality: 'Johar Town', category: 'B',
    zone: 'Zone B', useType: 'residential', coveredSqft: 2800, capitalValue: 35_000_000,
    currentAssessment: 2_000_000, lastSaleValue: 33_000_000, lastSaleDate: '2023-03',
    flags: ['stale-owner', 'undervalued'], owner: 'Hassan Awan', ownerStatus: 'Mismatch — stale record',
    onRoll: true, paymentStatus: 'Arrears', arrearsCycles: 2,
  },
  {
    idx: 6, address: 'Plot 19, Tipu Block, Garden Town', locality: 'Garden Town', category: 'B',
    zone: 'Zone B', useType: 'residential', coveredSqft: 2400, capitalValue: 30_000_000,
    currentAssessment: 3_650_000, lastSaleValue: 0, lastSaleDate: null,
    flags: ['consistent'], owner: 'Maryam Malik', ownerStatus: 'Verified · 1 record',
    onRoll: true, paymentStatus: 'Paid', arrearsCycles: 0,
  },
  {
    idx: 7, address: 'Plot 5-A, Block K, Gulberg III', locality: 'Gulberg III', category: 'A',
    zone: 'Zone A', useType: 'commercial', coveredSqft: 2600, capitalValue: 98_800_000,
    currentAssessment: 4_900_000, lastSaleValue: 0, lastSaleDate: null,
    flags: ['undervalued', 'commercial-use'], owner: 'Bilal Butt', ownerStatus: 'Verified · 1 record',
    onRoll: true, paymentStatus: 'Partial', arrearsCycles: 1, selfAssessmentBand: 'red',
  },
  {
    idx: 8, address: 'Plot 77, Block A, DHA Phase V', locality: 'DHA Phase V', category: 'A',
    zone: 'Zone A', useType: 'residential', coveredSqft: 5800, capitalValue: 109_200_000,
    currentAssessment: 0, lastSaleValue: 0, lastSaleDate: null, // 16 marla → DC 16,000,000
    flags: ['unassessed'], owner: 'Ayesha Khan', ownerStatus: 'Verified · 1 record',
    onRoll: false, paymentStatus: 'No demand raised', arrearsCycles: 0,
  },
  {
    idx: 9, address: 'Plot 33, Block C, Faisal Town', locality: 'Faisal Town', category: 'B',
    zone: 'Zone B', useType: 'residential', coveredSqft: 3100, capitalValue: 38_750_000,
    currentAssessment: 2_500_000, lastSaleValue: 37_000_000, lastSaleDate: '2024-06',
    flags: ['undervalued'], owner: 'Usman Dar', ownerStatus: 'Verified · 1 record',
    onRoll: true, paymentStatus: 'Arrears', arrearsCycles: 2, selfAssessmentBand: 'amber',
  },
  {
    idx: 10, address: 'Plot 14, Karim Block, Iqbal Town', locality: 'Iqbal Town', category: 'C',
    zone: 'Zone C', useType: 'residential', coveredSqft: 1600, capitalValue: 11_520_000,
    currentAssessment: 1_000_000, lastSaleValue: 0, lastSaleDate: null,
    flags: ['consistent'], owner: 'Rabia Sandhu', ownerStatus: 'Verified · 1 record',
    onRoll: true, paymentStatus: 'Paid', arrearsCycles: 0,
  },
];

function makeHero(_seed: string, spec: HeroSpec): Property {
  const id = `PB-LHR-${pad(spec.idx, 7)}`;

  let demandRaised = 0;
  let paid = 0;
  if (spec.onRoll) {
    demandRaised = Math.max(3000, Math.round((spec.currentAssessment * 0.005) / 100) * 100);
    if (spec.paymentStatus === 'Paid') paid = demandRaised;
    else if (spec.paymentStatus === 'Partial') paid = Math.round(demandRaised * 0.4);
  }

  const raw: RawEvent[] = [];
  if (spec.onRoll) {
    raw.push({
      date: `${2011 + (spec.idx % 4)}-04`,
      type: 'assessment',
      description: `Initial assessment recorded · Category ${spec.category}`,
      source: 'E&T roll',
      actor: 'officer',
    });
  } else {
    raw.push({
      date: `${2014 + (spec.idx % 3)}-07`,
      type: 'construction',
      description: 'Construction completion recorded; never entered on tax roll',
      source: 'Urban Unit',
      actor: 'system',
    });
  }
  if (spec.lastSaleDate) {
    raw.push({
      date: spec.lastSaleDate,
      type: 'sale',
      description: `Sale registered · recorded value ${formatShortRs(spec.lastSaleValue)}`,
      source: 'Registry / e-stamp',
      actor: 'owner',
    });
  }
  if (spec.flags.includes('stale-owner')) {
    raw.push({
      date: '2023-09',
      type: 'mutation',
      description: 'Ownership transfer recorded; enforcement still on prior owner',
      source: 'Mutation (BOR)',
      actor: 'owner',
    });
  }
  if (spec.useType === 'commercial' && spec.flags.includes('commercial-use')) {
    raw.push({
      date: '2024-01',
      type: 'conversion',
      description: 'Use converted to commercial; assessment basis not updated',
      source: 'Urban Unit',
      actor: 'system',
    });
  }
  raw.push({
    date: '2025-01',
    type: 'reclassification',
    description: 'Reclassified onto capital-value (DC-rate) basis',
    source: 'DC tables',
    actor: 'system',
  });

  let sa: SelfAssessment = null;
  if (spec.selfAssessmentBand) {
    const band = spec.selfAssessmentBand;
    const riskScore = band === 'red' ? 84 : band === 'amber' ? 58 : 22;
    const reasons: string[] = [];
    let declaredUse: UseType = spec.useType;
    if (spec.flags.includes('commercial-use')) {
      declaredUse = 'residential';
      reasons.push('Declared residential; recorded use and comparables are commercial');
    }
    if (spec.flags.includes('undervalued')) {
      reasons.push('Declared value well below recorded sale and DC-zone expectation');
    }
    reasons.push(`Comparables in ${spec.locality} (Cat ${spec.category}) imply a materially higher value`);
    sa = {
      submittedDate: '2025-06',
      declaredArea: Math.round(spec.coveredSqft * 0.92),
      declaredCategory: spec.category,
      declaredUse,
      riskScore,
      band,
      reasons,
      status: band === 'green' ? 'auto-accepted' : 'routed-to-officer',
    };
    raw.push({
      date: '2025-06',
      type: 'self-assessment',
      description: `Self-assessment return filed · declared ${declaredUse}, Cat ${spec.category}`,
      source: 'Self-assessment',
      actor: 'owner',
    });
  }
  if (paid > 0) {
    raw.push({
      date: '2025-05',
      type: 'payment',
      description: `Payment received · ${formatShortRs(paid)} of ${formatShortRs(demandRaised)}`,
      source: 'e-Pay',
      actor: 'owner',
    });
  }
  for (const f of spec.flags) {
    if (f === 'consistent') continue;
    raw.push({
      date: '2025-11',
      type: 'flag',
      description: flagEventText(f),
      source: 'System',
      actor: 'system',
    });
  }

  const events = buildChain(id, raw);

  return {
    id,
    address: spec.address,
    locality: spec.locality,
    category: spec.category,
    dcZone: spec.zone,
    useType: spec.useType,
    plotAreaMarla: Math.max(3, Math.round(spec.coveredSqft / 360)),
    coveredSqft: spec.coveredSqft,
    capitalValue: spec.capitalValue,
    currentAssessment: spec.currentAssessment,
    lastSaleValue: spec.lastSaleValue,
    lastSaleDate: spec.lastSaleDate,
    ownerName: spec.owner,
    ownerStatus: spec.ownerStatus,
    onRoll: spec.onRoll,
    paymentStatus: spec.paymentStatus,
    arrearsCycles: spec.arrearsCycles,
    demandRaised,
    paid,
    flags: spec.flags,
    events,
    selfAssessment: sa,
    isHero: true,
  };
}

// ---------------------------------------------------------------------------
// Dataset builder.
// ---------------------------------------------------------------------------

export const SEED = 'punjab-uipt-demo-zone-2025';
export const COUNT = 2800;

export function generateDataset(): Property[] {
  const heroes = HERO_SPECS.map((s) => makeHero(SEED, s));
  const rest: Property[] = [];
  for (let i = 0; i < COUNT; i++) {
    rest.push(makeProperty(SEED, i + 100));
  }
  return [...heroes, ...rest];
}
