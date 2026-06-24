import type { Property } from './types';
import { recoverablePerYear, paidRatio } from './methods';

// ---------------------------------------------------------------------------
// Procedural GIS geometry. No map tiles, no CDN — parcel positions are derived
// deterministically from the seeded data so the map is stable and fully offline.
// Coordinate space is a 0..1000 × 0..1000 grid (SVG units).
// ---------------------------------------------------------------------------

export const MAP_SIZE = 1000;

export type Region = { name: string; x: number; y: number; w: number; h: number };

// Each locality occupies a rectangular district of the sample zone.
// Layout is illustrative (not a real map), arranged 5 columns × 2 rows.
const LAYOUT: string[][] = [
  ['Gulberg III', 'Garden Town', 'Model Town', 'Faisal Town', 'Johar Town'],
  ['DHA Phase V', 'DHA Phase VI', 'Township', 'Iqbal Town', 'Wapda Town'],
];

const COLS = 5;
const ROWS = 2;
const GAP = 14; // gutter between districts (SVG units)

export const LOCALITY_REGIONS: Record<string, Region> = (() => {
  const out: Record<string, Region> = {};
  const cellW = MAP_SIZE / COLS;
  const cellH = MAP_SIZE / ROWS;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const name = LAYOUT[r][c];
      out[name] = {
        name,
        x: c * cellW + GAP,
        y: r * cellH + GAP,
        w: cellW - GAP * 2,
        h: cellH - GAP * 2,
      };
    }
  }
  return out;
})();

// Two decorrelated 0..1 hashes from a parcel id (FNV-1a with different salts).
function hash01(input: string, salt: number): number {
  let h = 0x811c9dc5 ^ salt;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}

export type Point = { x: number; y: number };

// Stable point for a parcel inside its locality district (with a small inset).
export function parcelPoint(p: Property): Point {
  const region = LOCALITY_REGIONS[p.locality];
  if (!region) return { x: MAP_SIZE / 2, y: MAP_SIZE / 2 };
  const inset = 10;
  const fx = hash01(p.id, 7);
  const fy = hash01(p.id, 911);
  return {
    x: region.x + inset + fx * (region.w - inset * 2),
    y: region.y + inset + fy * (region.h - inset * 2),
  };
}

// ---------------------------------------------------------------------------
// Cadastral plot layout — every parcel becomes a rectangular plot laid out in a
// grid of blocks inside its district, with lanes (thin gaps) and the occasional
// wider road. Deterministic: parcels are ordered by id, so the map is stable.
// ---------------------------------------------------------------------------

export type Plot = { id: string; x: number; y: number; w: number; h: number; cx: number; cy: number };

const LABEL_PAD = 52; // headroom for the district name + stats
const EDGE_PAD = 12; // inset from the district border
const BLOCK_COLS = 6; // plots per block before a wider road
const BLOCK_ROWS = 5;

export function plotLayout(props: Property[]): Record<string, Plot> {
  const byLoc: Record<string, Property[]> = {};
  for (const p of props) (byLoc[p.locality] ??= []).push(p);

  const out: Record<string, Plot> = {};
  for (const name of Object.keys(LOCALITY_REGIONS)) {
    const region = LOCALITY_REGIONS[name];
    const list = (byLoc[name] ?? []).slice().sort((a, b) => (a.id < b.id ? -1 : 1));
    const n = list.length;
    if (!n) continue;

    const innerX = region.x + EDGE_PAD;
    const innerY = region.y + LABEL_PAD;
    const innerW = region.w - EDGE_PAD * 2;
    const innerH = region.h - LABEL_PAD - EDGE_PAD;

    // Pick a column count that keeps plots roughly square for this district.
    const aspect = innerW / Math.max(innerH, 1);
    const cols = Math.max(1, Math.round(Math.sqrt(n * aspect)));
    const rows = Math.ceil(n / cols);

    // Reserve a little width/height for the wider "main roads" between blocks.
    const vRoads = Math.floor((cols - 1) / BLOCK_COLS);
    const hRoads = Math.floor((rows - 1) / BLOCK_ROWS);
    const road = 4; // extra gap at a block boundary
    const cellW = (innerW - vRoads * road) / cols;
    const cellH = (innerH - hRoads * road) / rows;
    const lane = Math.max(0.7, Math.min(cellW, cellH) * 0.16); // street between plots

    list.forEach((p, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const roadX = Math.floor(c / BLOCK_COLS) * road;
      const roadY = Math.floor(r / BLOCK_ROWS) * road;
      const x = innerX + c * cellW + roadX;
      const y = innerY + r * cellH + roadY;
      const w = cellW - lane;
      const h = cellH - lane;
      out[p.id] = { id: p.id, x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Choropleth metrics.
// ---------------------------------------------------------------------------

export type MapMetric = 'leakage' | 'coverage' | 'flags' | 'collection';

export const METRIC_LABELS: Record<MapMetric, string> = {
  leakage: 'Leakage (recoverable / yr)',
  coverage: 'Coverage (on-roll vs not)',
  flags: 'Reconciliation flags',
  collection: 'Collection (paid ratio)',
};

// Per-locality aggregate used to tint each district.
export type RegionStat = {
  name: string;
  recoverable: number;
  onRoll: number;
  total: number;
  coverage: number;
  flagged: number;
  collection: number; // paid / demand
};

export function regionStats(props: Property[]): Record<string, RegionStat> {
  const acc: Record<string, { rec: number; onRoll: number; total: number; flagged: number; demand: number; paid: number }> = {};
  for (const p of props) {
    const a = (acc[p.locality] ??= { rec: 0, onRoll: 0, total: 0, flagged: 0, demand: 0, paid: 0 });
    a.rec += recoverablePerYear(p);
    a.total += 1;
    if (p.onRoll) a.onRoll += 1;
    if (!p.flags.includes('consistent')) a.flagged += 1;
    a.demand += p.demandRaised;
    a.paid += p.paid;
  }
  const out: Record<string, RegionStat> = {};
  for (const name of Object.keys(LOCALITY_REGIONS)) {
    const a = acc[name] ?? { rec: 0, onRoll: 0, total: 0, flagged: 0, demand: 0, paid: 0 };
    out[name] = {
      name,
      recoverable: a.rec,
      onRoll: a.onRoll,
      total: a.total,
      coverage: a.total ? a.onRoll / a.total : 0,
      flagged: a.flagged,
      collection: a.demand ? a.paid / a.demand : 0,
    };
  }
  return out;
}

// ---------------------------------------------------------------------------
// Spatial clustering — coarse grid over the map; surface hotspot cells of
// unassessed / undervalued parcels by indicative recoverable.
// ---------------------------------------------------------------------------

const CLUSTER_DIV = 12; // CLUSTER_DIV × CLUSTER_DIV grid

export type Cluster = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  count: number;
  problem: number; // unassessed/undervalued count
  recoverable: number;
  localities: string[];
};

function isProblem(p: Property): boolean {
  return p.flags.includes('unassessed') || p.flags.includes('undervalued');
}

export function detectClusters(
  props: Property[],
  posOf: (p: Property) => Point = parcelPoint,
  topN = 6,
): Cluster[] {
  const cell = MAP_SIZE / CLUSTER_DIV;
  const cells = new Map<string, { count: number; problem: number; rec: number; locs: Set<string> }>();
  for (const p of props) {
    const pt = posOf(p);
    const cx = Math.min(CLUSTER_DIV - 1, Math.floor(pt.x / cell));
    const cy = Math.min(CLUSTER_DIV - 1, Math.floor(pt.y / cell));
    const key = `${cx},${cy}`;
    const e = cells.get(key) ?? { count: 0, problem: 0, rec: 0, locs: new Set<string>() };
    e.count += 1;
    if (isProblem(p)) {
      e.problem += 1;
      e.rec += recoverablePerYear(p);
      e.locs.add(p.locality);
    }
    cells.set(key, e);
  }
  const clusters: Cluster[] = [];
  for (const [key, e] of cells) {
    if (e.problem < 4) continue;
    const [cx, cy] = key.split(',').map(Number);
    clusters.push({
      id: `H-${cx}-${cy}`,
      x: cx * cell,
      y: cy * cell,
      w: cell,
      h: cell,
      count: e.count,
      problem: e.problem,
      recoverable: e.rec,
      localities: [...e.locs],
    });
  }
  return clusters.sort((a, b) => b.recoverable - a.recoverable).slice(0, topN);
}

// Parcel fill colour for a given metric.
export function parcelColor(p: Property, metric: MapMetric, flagColor: Record<string, string>): string {
  switch (metric) {
    case 'coverage':
      return p.onRoll ? '#2A9D8F' : '#B4502E';
    case 'flags': {
      const primary = p.flags.find((f) => f !== 'consistent') ?? 'consistent';
      return flagColor[primary];
    }
    case 'collection': {
      if (p.demandRaised <= 0) return '#9FB4BB';
      const r = paidRatio(p);
      if (r >= 0.95) return '#2A9D8F';
      if (r >= 0.4) return '#E8A33D';
      return '#B4502E';
    }
    case 'leakage':
    default: {
      const rec = recoverablePerYear(p);
      if (rec <= 0) return '#9FB4BB';
      if (rec > 2_000_000) return '#B4502E';
      if (rec > 600_000) return '#C9821E';
      if (rec > 150_000) return '#E8A33D';
      return '#7FB7AE';
    }
  }
}
