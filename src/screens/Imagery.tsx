import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Satellite,
  Send,
  Building as BuildingIcon,
  Layers3,
  Repeat2,
  Info,
  SplitSquareHorizontal,
  Map as MapIcon,
  ArrowUpRight,
} from 'lucide-react';
import { PageHeader } from '../components/primitives';
import { useStore } from '../state/store';
import { palette } from '../design/tokens';

// ---------------------------------------------------------------------------
// Procedural aerial scene. Fully offline — no map tiles, no CDN. A deterministic
// seed lays out a planned housing block (rooftops with sun-shadows, roads,
// vegetation). A draggable "prior pass / latest pass" wipe reveals the changes
// the detector flagged. Illustrative, not real satellite imagery.
// ---------------------------------------------------------------------------

const VW = 1000;
const VH = 720;

const LAND = '#b3a587';
const ROAD = '#7e8083';
const LANE = '#cdc7b6';
const VEG = '#5f7a45';
const SHADOW = 'rgba(18,22,16,0.32)';

const ROOF = ['#c7c0b2', '#cdbfa6', '#b06a43', '#9ba1a4', '#d7d3c9', '#8a8175', '#a9a294', '#bd9a78'];

const ROADS_V = [0, 250, 500, 750, 1000];
const ROADS_H = [0, 180, 360, 540, 720];

type Rect = { x: number; y: number; w: number; h: number };
type Bldg = Rect & { color: string; shadow: number; tank: boolean };
type Tree = { x: number; y: number; r: number };

type Kind = 'new-build' | 'added-floor' | 'conversion';
type DetMeta = {
  id: string;
  parcel: string;
  locality: string;
  kind: Kind;
  confidence: number;
  note: string;
};
type Detection = DetMeta & { plot: Rect; build: Rect };

const DET_META: DetMeta[] = [
  { id: 'D-01', parcel: 'PB-LHR-0051420', locality: 'Johar Town', kind: 'new-build', confidence: 0.94, note: 'Footprint where the prior tile showed an open plot' },
  { id: 'D-02', parcel: 'PB-LHR-0048813', locality: 'Gulberg III', kind: 'added-floor', confidence: 0.88, note: 'Roof height increased ~3.1 m vs prior pass — longer shadow' },
  { id: 'D-03', parcel: 'PB-LHR-0053992', locality: 'Model Town', kind: 'conversion', confidence: 0.81, note: 'Frontage signage + forecourt parking suggest commercial use' },
  { id: 'D-04', parcel: 'PB-LHR-0055108', locality: 'DHA Phase VI', kind: 'new-build', confidence: 0.77, note: 'New structure on a parcel absent from the roll' },
  { id: 'D-05', parcel: 'PB-LHR-0050277', locality: 'Township', kind: 'added-floor', confidence: 0.72, note: 'Second-storey extension over the rear footprint' },
];

const kindMeta = {
  'new-build': { label: 'New build', icon: BuildingIcon, color: palette.brick },
  'added-floor': { label: 'Added floor', icon: Layers3, color: palette.goldDk },
  conversion: { label: 'Use conversion', icon: Repeat2, color: palette.teal2 },
} as const;

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildScene() {
  const rng = mulberry32(20260624);
  const plots: Rect[] = [];
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      const gap = 13;
      const x0 = ROADS_V[c] + gap;
      const x1 = ROADS_V[c + 1] - gap;
      const y0 = ROADS_H[r] + gap;
      const y1 = ROADS_H[r + 1] - gap;
      const cols = 4;
      const rows = 3;
      const cw = (x1 - x0) / cols;
      const ch = (y1 - y0) / rows;
      for (let pr = 0; pr < rows; pr++) {
        for (let pc = 0; pc < cols; pc++) {
          plots.push({ x: x0 + pc * cw, y: y0 + pr * ch, w: cw, h: ch });
        }
      }
    }
  }

  const N = plots.length;
  const detIdx = [0.12, 0.34, 0.52, 0.7, 0.88].map((f) => Math.floor(N * f));
  const detSet = new Set(detIdx);

  const buildings: Bldg[] = [];
  const trees: Tree[] = [];
  const inset = (pl: Rect) => Math.min(pl.w, pl.h) * 0.17;
  plots.forEach((pl, i) => {
    if (detSet.has(i)) return;
    const ins = inset(pl);
    const roll = rng();
    if (roll < 0.13) {
      if (rng() < 0.55) trees.push({ x: pl.x + pl.w * 0.5, y: pl.y + pl.h * 0.55, r: Math.min(pl.w, pl.h) * 0.2 });
      return;
    }
    buildings.push({
      x: pl.x + ins,
      y: pl.y + ins,
      w: pl.w - ins * 2,
      h: pl.h - ins * 2,
      color: ROOF[Math.floor(rng() * ROOF.length)],
      shadow: 2 + rng() * 5,
      tank: rng() < 0.4,
    });
  });

  const detections: Detection[] = DET_META.map((m, k) => {
    const pl = plots[detIdx[k]];
    const ins = inset(pl);
    return { ...m, plot: pl, build: { x: pl.x + ins, y: pl.y + ins, w: pl.w - ins * 2, h: pl.h - ins * 2 } };
  });

  return { plots, buildings, trees, detections };
}

function Building({ r, color, shadow, tank }: { r: Rect; color: string; shadow: number; tank?: boolean }) {
  return (
    <g>
      <rect x={r.x + shadow} y={r.y + shadow} width={r.w} height={r.h} rx={1.5} fill={SHADOW} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={1.5} fill={color} stroke="rgba(0,0,0,0.18)" strokeWidth={0.5} />
      <line x1={r.x} y1={r.y + r.h * 0.5} x2={r.x + r.w} y2={r.y + r.h * 0.5} stroke="rgba(0,0,0,0.07)" strokeWidth={0.6} />
      {tank && <rect x={r.x + r.w * 0.62} y={r.y + r.h * 0.18} width={r.w * 0.16} height={r.h * 0.16} rx={1} fill="#e8e4d8" stroke="rgba(0,0,0,0.2)" strokeWidth={0.4} />}
    </g>
  );
}

export default function Imagery() {
  const showToast = useStore((s) => s.showToast);
  const navigate = useNavigate();
  const scene = useMemo(() => buildScene(), []);
  const [active, setActive] = useState<string>(DET_META[0].id);
  const [split, setSplit] = useState(600);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const selected = scene.detections.find((d) => d.id === active)!;

  function clientToVb(clientX: number) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return split;
    return Math.max(40, Math.min(VW - 40, ((clientX - rect.left) / rect.width) * VW));
  }
  function onHandleDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragging.current = true;
  }
  function onMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    setSplit(clientToVb(e.clientX));
  }
  function onUp() {
    dragging.current = false;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Advanced phase — sequenced last"
        title="Imagery detection"
        subtitle="The heaviest module, and the last. It begins with imagery the Urban Unit already holds, compares passes over time, and only ever flags for human field verification."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-goldDk">
            <Satellite className="h-3.5 w-3.5" /> Advanced · later phase
          </span>
        }
      />

      <div className="mb-4 flex flex-col gap-2 rounded-card border border-teal2/25 bg-teal2/[0.06] px-4 py-3 text-sm text-ink sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal2" />
          <p>
            Everything data-based comes first. The aerial below is a <span className="font-medium">generated, offline render</span> — not real
            satellite imagery — and detections are sample only. The capability shown (compare two passes, flag change) is real.
          </p>
        </div>
        <button
          onClick={() => navigate('/gis')}
          className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-teal2/40 bg-card px-3 py-1.5 text-[13px] font-medium text-teal2 hover:bg-teal2/10"
        >
          <MapIcon className="h-4 w-4" /> Open data-based GIS map <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        {/* Aerial board with before/after wipe */}
        <div className="rounded-card border border-line bg-card p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink">
              <SplitSquareHorizontal className="h-4 w-4 text-teal2" /> Change detection · drag the divider
            </h3>
            <span className="text-[11px] uppercase tracking-wide text-muted">Prior vs latest pass</span>
          </div>

          <div className="overflow-hidden rounded-card border border-line">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VW} ${VH}`}
              className="block aspect-[10/7.2] w-full touch-none select-none"
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerLeave={onUp}
            >
              <defs>
                <filter id="grain">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n" />
                  <feColorMatrix in="n" type="saturate" values="0" />
                </filter>
                <clipPath id="beforeClip">
                  <rect x="0" y="0" width={split} height={VH} />
                </clipPath>
              </defs>

              {/* Land base */}
              <rect x="0" y="0" width={VW} height={VH} fill={LAND} />
              <rect x="0" y="0" width={VW} height={VH} fill="#6b5f3f" opacity="0.10" filter="url(#grain)" />

              {/* Roads */}
              {[250, 500, 750].map((x) => {
                const w = x === 500 ? 24 : 16;
                return <rect key={`v${x}`} x={x - w / 2} y={0} width={w} height={VH} fill={ROAD} />;
              })}
              {[180, 360, 540].map((y) => {
                const h = y === 360 ? 24 : 16;
                return <rect key={`h${y}`} x={0} y={y - h / 2} width={VW} height={h} fill={ROAD} />;
              })}
              {/* Lane dashes on the main roads */}
              <line x1={500} y1={0} x2={500} y2={VH} stroke={LANE} strokeWidth={1.4} strokeDasharray="14 12" />
              <line x1={0} y1={360} x2={VW} y2={360} stroke={LANE} strokeWidth={1.4} strokeDasharray="14 12" />

              {/* Vegetation */}
              {scene.trees.map((t, i) => (
                <g key={`t${i}`}>
                  <circle cx={t.x + 1.5} cy={t.y + 2} r={t.r} fill={SHADOW} />
                  <circle cx={t.x} cy={t.y} r={t.r} fill={VEG} />
                  <circle cx={t.x - t.r * 0.3} cy={t.y - t.r * 0.3} r={t.r * 0.5} fill="#6f8c54" />
                </g>
              ))}

              {/* Buildings (identical in both passes) */}
              {scene.buildings.map((b, i) => (
                <Building key={`b${i}`} r={b} color={b.color} shadow={b.shadow} tank={b.tank} />
              ))}

              {/* Latest-pass state at the detection sites (base layer) */}
              {scene.detections.map((d) => {
                if (d.kind === 'new-build') return <Building key={`af${d.id}`} r={d.build} color="#b06a43" shadow={4} tank />;
                if (d.kind === 'added-floor') return <Building key={`af${d.id}`} r={d.build} color="#bdb6a8" shadow={9} tank />;
                return (
                  <g key={`af${d.id}`}>
                    <Building r={d.build} color="#9ba1a4" shadow={3} />
                    {/* forecourt parking stripes */}
                    {[0, 1, 2, 3].map((k) => (
                      <line
                        key={k}
                        x1={d.build.x + 2 + (k * d.build.w) / 4}
                        y1={d.build.y + d.build.h + 2}
                        x2={d.build.x + 2 + (k * d.build.w) / 4}
                        y2={d.build.y + d.build.h + Math.min(10, d.plot.h - d.build.h)}
                        stroke="#e8e4d8"
                        strokeWidth={0.8}
                      />
                    ))}
                    {/* signage */}
                    <rect x={d.build.x} y={d.build.y - 4} width={d.build.w * 0.55} height={3.5} rx={1} fill="#d24b3a" />
                  </g>
                );
              })}

              {/* Prior-pass state, clipped to the left of the divider */}
              <g clipPath="url(#beforeClip)">
                {scene.detections.map((d) => (
                  <g key={`bf${d.id}`}>
                    {/* mask the latest state with bare land */}
                    <rect x={d.plot.x} y={d.plot.y} width={d.plot.w} height={d.plot.h} fill={LAND} />
                    <rect x={d.plot.x} y={d.plot.y} width={d.plot.w} height={d.plot.h} fill="#6b5f3f" opacity="0.10" filter="url(#grain)" />
                    {d.kind === 'new-build' && (
                      <>
                        <rect x={d.plot.x + 2} y={d.plot.y + 2} width={d.plot.w - 4} height={d.plot.h - 4} rx={1.5} fill="none" stroke="#9c8e6c" strokeWidth={0.8} strokeDasharray="4 3" />
                        <circle cx={d.plot.x + d.plot.w * 0.5} cy={d.plot.y + d.plot.h * 0.5} r={Math.min(d.plot.w, d.plot.h) * 0.14} fill={VEG} />
                      </>
                    )}
                    {d.kind === 'added-floor' && <Building r={d.build} color="#bdb6a8" shadow={3} tank />}
                    {d.kind === 'conversion' && <Building r={d.build} color="#c7c0b2" shadow={3} />}
                  </g>
                ))}
              </g>

              {/* Detection boxes (corner brackets + tag) — over the latest pass */}
              {scene.detections.map((d) => {
                const m = kindMeta[d.kind];
                const isActive = d.id === active;
                const pad = 4;
                const bx = d.plot.x - pad;
                const by = d.plot.y - pad;
                const bw = d.plot.w + pad * 2;
                const bh = d.plot.h + pad * 2;
                const L = Math.min(bw, bh) * 0.32;
                const corner = (cx: number, cy: number, sx: number, sy: number) => (
                  <path d={`M ${cx + sx * L} ${cy} L ${cx} ${cy} L ${cx} ${cy + sy * L}`} fill="none" stroke={m.color} strokeWidth={2.4} strokeLinecap="round" />
                );
                return (
                  <g key={`box${d.id}`} style={{ cursor: 'pointer' }} onClick={() => setActive(d.id)}>
                    {isActive && (
                      <rect x={bx} y={by} width={bw} height={bh} rx={2} fill={m.color} fillOpacity={0.14} stroke={m.color} strokeWidth={1}>
                        <animate attributeName="fill-opacity" values="0.06;0.2;0.06" dur="1.8s" repeatCount="indefinite" />
                      </rect>
                    )}
                    {corner(bx, by, 1, 1)}
                    {corner(bx + bw, by, -1, 1)}
                    {corner(bx, by + bh, 1, -1)}
                    {corner(bx + bw, by + bh, -1, -1)}
                    {/* tag */}
                    <g transform={`translate(${bx}, ${by - 16})`}>
                      <rect x={0} y={0} width={Math.max(64, m.label.length * 6.6 + 30)} height={14} rx={3} fill={m.color} />
                      <text x={6} y={10.5} fontSize={9} fontWeight={700} fill="#fff">
                        {m.label} · {(d.confidence * 100).toFixed(0)}%
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Pass labels */}
              <g style={{ pointerEvents: 'none' }}>
                <rect x={10} y={10} width={92} height={20} rx={5} fill="rgba(10,18,20,0.62)" />
                <text x={18} y={24} fontSize={11} fontWeight={700} fill="#dfe9ea" letterSpacing="0.5">
                  PRIOR PASS
                </text>
                <rect x={VW - 108} y={10} width={98} height={20} rx={5} fill="rgba(10,18,20,0.62)" />
                <text x={VW - 100} y={24} fontSize={11} fontWeight={700} fill="#dfe9ea" letterSpacing="0.5">
                  LATEST PASS
                </text>
              </g>

              {/* Divider + handle */}
              <g style={{ cursor: 'ew-resize' }} onPointerDown={onHandleDown}>
                <rect x={split - 16} y={0} width={32} height={VH} fill="transparent" />
                <line x1={split} y1={0} x2={split} y2={VH} stroke="rgba(10,18,20,0.55)" strokeWidth={4} />
                <line x1={split} y1={0} x2={split} y2={VH} stroke="#fff" strokeWidth={2} />
                <circle cx={split} cy={VH / 2} r={16} fill="#fff" stroke="#12262C" strokeWidth={1.5} />
                <path d={`M ${split - 6} ${VH / 2} l 4 -4 m -4 4 l 4 4`} stroke="#12262C" strokeWidth={1.6} fill="none" strokeLinecap="round" />
                <path d={`M ${split + 6} ${VH / 2} l -4 -4 m 4 4 l -4 4`} stroke="#12262C" strokeWidth={1.6} fill="none" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex flex-wrap gap-3 text-[11px] text-muted">
              {(Object.keys(kindMeta) as Kind[]).map((k) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: kindMeta[k].color }} />
                  {kindMeta[k].label}
                </span>
              ))}
            </div>
            <span className="text-[11px] italic text-muted">Illustrative aerial · generated offline</span>
          </div>
        </div>

        {/* Detection detail + list */}
        <div className="space-y-4">
          <div className="rounded-card border border-line bg-card p-4 shadow-card">
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = kindMeta[selected.kind].icon;
                return <Icon className="h-4 w-4" style={{ color: kindMeta[selected.kind].color }} />;
              })()}
              <h3 className="text-sm font-semibold text-ink">{kindMeta[selected.kind].label}</h3>
              <span className="ml-auto font-mono text-sm font-semibold text-teal2">
                {(selected.confidence * 100).toFixed(0)}% conf.
              </span>
            </div>
            <div className="mt-2 font-mono text-[12px] text-teal2">{selected.parcel}</div>
            <div className="text-sm text-muted">{selected.locality}</div>
            <p className="mt-2 text-sm text-ink">{selected.note}</p>
            <button
              onClick={() => showToast(`${selected.parcel} sent to field verification`)}
              className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal/90"
            >
              <Send className="h-4 w-4" /> Send to field verification
            </button>
            <p className="mt-2 text-[11px] italic text-muted">
              Imagery never assesses on its own — it queues a parcel for an officer to verify on the ground.
            </p>
          </div>

          <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
            <div className="border-b border-line bg-tint px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {scene.detections.length} sample detections
            </div>
            <ul>
              {scene.detections.map((d) => {
                const m = kindMeta[d.kind];
                return (
                  <li key={d.id}>
                    <button
                      onClick={() => setActive(d.id)}
                      className={[
                        'focus-ring flex w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left transition',
                        d.id === active ? 'bg-teal2/[0.06]' : 'hover:bg-tint',
                      ].join(' ')}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: m.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{m.label}</span>
                        <span className="block truncate font-mono text-[11px] text-teal2">{d.parcel}</span>
                      </span>
                      <span className="font-mono text-xs text-muted">{(d.confidence * 100).toFixed(0)}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
