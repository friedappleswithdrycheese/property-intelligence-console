import { useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  Layers,
  Crosshair,
  Send,
  ArrowUpRight,
  Map as MapIcon,
} from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { useStore } from '../state/store';
import {
  MAP_SIZE,
  LOCALITY_REGIONS,
  plotLayout,
  parcelColor,
  regionStats,
  detectClusters,
  METRIC_LABELS,
  type MapMetric,
  type Cluster,
} from '../data/geo';
import { recoverablePerYear, formatRs } from '../data/methods';
import { flagColor } from '../design/tokens';
import type { Property } from '../data/types';
import { PageHeader } from '../components/primitives';
import { FlagPills } from '../components/FlagPill';

const MIN_SCALE = 1;
const MAX_SCALE = 8;

const METRICS: MapMetric[] = ['leakage', 'coverage', 'flags', 'collection'];

const LEGENDS: Record<MapMetric, { color: string; label: string }[]> = {
  leakage: [
    { color: '#B4502E', label: '> Rs 20 lakh / yr' },
    { color: '#C9821E', label: 'Rs 6–20 lakh' },
    { color: '#E8A33D', label: 'Rs 1.5–6 lakh' },
    { color: '#7FB7AE', label: '< Rs 1.5 lakh' },
    { color: '#9FB4BB', label: 'No gap' },
  ],
  coverage: [
    { color: '#2A9D8F', label: 'On roll' },
    { color: '#B4502E', label: 'Unassessed' },
  ],
  flags: [
    { color: flagColor.undervalued, label: 'Undervalued' },
    { color: flagColor.unassessed, label: 'Unassessed' },
    { color: flagColor['stale-owner'], label: 'Stale owner' },
    { color: flagColor['commercial-use'], label: 'Commercial use' },
    { color: flagColor.consistent, label: 'Consistent' },
  ],
  collection: [
    { color: '#2A9D8F', label: 'Paid (≥ 95%)' },
    { color: '#E8A33D', label: 'Partial' },
    { color: '#B4502E', label: 'Arrears' },
    { color: '#9FB4BB', label: 'No demand' },
  ],
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export default function GisMap() {
  const { properties } = useDataset();
  const navigate = useNavigate();
  const showToast = useStore((s) => s.showToast);

  const [metric, setMetric] = useState<MapMetric>('leakage');
  const [showClusters, setShowClusters] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);

  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  // Cadastral plot rectangles, one per parcel, laid out in blocks per district.
  const plots = useMemo(() => plotLayout(properties), [properties]);
  const parcels = useMemo(
    () => properties.map((p) => ({ p, plot: plots[p.id] })).filter((e) => e.plot),
    [properties, plots],
  );
  const colorOf = useCallback(
    (p: Property) => parcelColor(p, metric, flagColor),
    [metric],
  );

  const stats = useMemo(() => regionStats(properties), [properties]);
  const maxRec = useMemo(() => Math.max(...Object.values(stats).map((s) => s.recoverable), 1), [stats]);
  const clusters = useMemo(
    () =>
      detectClusters(properties, (p) => {
        const pl = plots[p.id];
        return pl ? { x: pl.cx, y: pl.cy } : { x: MAP_SIZE / 2, y: MAP_SIZE / 2 };
      }),
    [properties, plots],
  );

  const selected = selectedId ? properties.find((p) => p.id === selectedId) ?? null : null;

  // ---- pan / zoom ----
  function clampTranslate(nx: number, ny: number, s: number) {
    const min = MAP_SIZE - MAP_SIZE * s;
    return { x: clamp(nx, min, 0), y: clamp(ny, min, 0) };
  }

  function zoomTo(nextScale: number, focusX = MAP_SIZE / 2, focusY = MAP_SIZE / 2) {
    const s2 = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    // Keep the focus point fixed in the viewport.
    const localX = (focusX - tx) / scale;
    const localY = (focusY - ty) / scale;
    const nx = focusX - s2 * localX;
    const ny = focusY - s2 * localY;
    const c = clampTranslate(nx, ny, s2);
    setScale(s2);
    setTx(c.x);
    setTy(c.y);
  }

  function reset() {
    setScale(1);
    setTx(0);
    setTy(0);
  }

  function focusCluster(cl: Cluster) {
    const s2 = 3.4;
    const fx = cl.x + cl.w / 2;
    const fy = cl.y + cl.h / 2;
    const nx = MAP_SIZE / 2 - s2 * fx;
    const ny = MAP_SIZE / 2 - s2 * fy;
    const c = clampTranslate(nx, ny, s2);
    setScale(s2);
    setTx(c.x);
    setTy(c.y);
  }

  function svgUnitsPerPixel() {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect ? MAP_SIZE / rect.width : 1;
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, tx, ty, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const upp = svgUnitsPerPixel();
    const dx = (e.clientX - drag.current.x) * upp;
    const dy = (e.clientY - drag.current.y) * upp;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
    const c = clampTranslate(drag.current.tx + dx, drag.current.ty + dy, scale);
    // Apply directly to the group during drag for smoothness.
    gRef.current?.setAttribute('transform', `translate(${c.x} ${c.y}) scale(${scale})`);
  }
  function onPointerUp(e: React.PointerEvent) {
    if (!drag.current) return;
    const upp = svgUnitsPerPixel();
    const dx = (e.clientX - drag.current.x) * upp;
    const dy = (e.clientY - drag.current.y) * upp;
    const c = clampTranslate(drag.current.tx + dx, drag.current.ty + dy, scale);
    setTx(c.x);
    setTy(c.y);
    drag.current = null;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Spatial view · Urban Unit GIS + the record"
        title="GIS map"
        subtitle="The whole sample zone on one map — every parcel placed by district, coloured by the metric you choose. Pan, zoom to scale, and surface geographic hotspots. Built from records you already hold."
        actions={
          <button
            onClick={() => setShowClusters((v) => !v)}
            className={[
              'focus-ring inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              showClusters ? 'border-teal2 bg-teal2/10 text-teal2' : 'border-line bg-card text-muted hover:bg-tint',
            ].join(' ')}
          >
            <Crosshair className="h-4 w-4" /> Hotspots {showClusters ? 'on' : 'off'}
          </button>
        }
      />

      {/* Metric tabs */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {METRICS.map((m) => (
          <button
            key={m}
            onClick={() => setMetric(m)}
            className={[
              'focus-ring rounded-full border px-3 py-1.5 text-sm font-medium transition',
              metric === m ? 'border-teal2 bg-teal2/10 text-teal2' : 'border-line bg-card text-muted hover:bg-tint',
            ].join(' ')}
          >
            {METRIC_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        {/* Map */}
        <div className="relative overflow-hidden rounded-card border border-line bg-card shadow-card">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
            className="block aspect-square w-full touch-none select-none"
            style={{ backgroundColor: '#eaf1f2', cursor: drag.current ? 'grabbing' : 'grab' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            <g ref={gRef} transform={`translate(${tx} ${ty}) scale(${scale})`}>
              {/* District rectangles, tinted for the active metric */}
              {Object.values(LOCALITY_REGIONS).map((r) => {
                const st = stats[r.name];
                let fill = '#ffffff';
                let opacity = 0.5;
                if (metric === 'leakage') {
                  fill = '#B4502E';
                  opacity = 0.06 + 0.34 * (st.recoverable / maxRec);
                } else if (metric === 'coverage') {
                  fill = st.coverage >= 0.97 ? '#2A9D8F' : st.coverage >= 0.93 ? '#E8A33D' : '#B4502E';
                  opacity = 0.12;
                } else if (metric === 'collection') {
                  fill = st.collection >= 0.6 ? '#2A9D8F' : st.collection >= 0.5 ? '#E8A33D' : '#B4502E';
                  opacity = 0.12;
                } else {
                  fill = '#1C7293';
                  opacity = 0.05 + 0.2 * (st.flagged / Math.max(st.total, 1));
                }
                return (
                  <g key={r.name}>
                    <rect
                      x={r.x}
                      y={r.y}
                      width={r.w}
                      height={r.h}
                      rx={10}
                      fill={fill}
                      fillOpacity={opacity}
                      stroke="#9FB4BB"
                      strokeWidth={1.5}
                    />
                    <text
                      x={r.x + 14}
                      y={r.y + 26}
                      fontSize={16}
                      fontWeight={600}
                      fill="#12262C"
                      style={{ pointerEvents: 'none' }}
                    >
                      {r.name}
                    </text>
                    <text
                      x={r.x + 14}
                      y={r.y + 46}
                      fontSize={12}
                      fill="#5B7780"
                      style={{ pointerEvents: 'none' }}
                    >
                      {st.total} parcels · {formatRs(st.recoverable)}/yr
                    </text>
                  </g>
                );
              })}

              {/* Parcels — drawn as cadastral plots */}
              {parcels.map(({ p, plot }) => {
                const isSel = p.id === selectedId;
                return (
                  <rect
                    key={p.id}
                    x={plot.x}
                    y={plot.y}
                    width={plot.w}
                    height={plot.h}
                    rx={0.6}
                    fill={colorOf(p)}
                    fillOpacity={p.flags.includes('consistent') && metric !== 'coverage' ? 0.62 : 0.95}
                    stroke={isSel ? '#12262C' : p.isHero ? '#12262C' : '#f3f7f7'}
                    strokeWidth={isSel ? 2.2 : p.isHero ? 1.4 : 0.5}
                    vectorEffect="non-scaling-stroke"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!drag.current?.moved) setSelectedId(p.id);
                    }}
                  />
                );
              })}

              {/* Hotspot cluster outlines */}
              {showClusters &&
                clusters.map((cl) => (
                  <g key={cl.id} style={{ pointerEvents: 'none' }}>
                    <rect
                      x={cl.x + 3}
                      y={cl.y + 3}
                      width={cl.w - 6}
                      height={cl.h - 6}
                      rx={8}
                      fill="none"
                      stroke="#B4502E"
                      strokeWidth={3}
                      strokeDasharray="8 6"
                    />
                  </g>
                ))}
            </g>
          </svg>

          {/* Zoom controls */}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5 rounded-lg border border-line bg-card/95 p-1 shadow-card backdrop-blur">
            <button onClick={() => zoomTo(scale * 1.5)} aria-label="Zoom in" className="focus-ring rounded-md p-1.5 text-ink hover:bg-tint">
              <ZoomIn className="h-4 w-4" />
            </button>
            <button onClick={() => zoomTo(scale / 1.5)} aria-label="Zoom out" className="focus-ring rounded-md p-1.5 text-ink hover:bg-tint">
              <ZoomOut className="h-4 w-4" />
            </button>
            <button onClick={reset} aria-label="Reset view" className="focus-ring rounded-md p-1.5 text-ink hover:bg-tint">
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          {/* Scale readout */}
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-card/95 px-2.5 py-1 text-[11px] font-medium text-muted shadow-card backdrop-blur">
            <MapIcon className="h-3.5 w-3.5 text-teal2" /> Scale ×{scale.toFixed(1)} · drag to pan
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {/* Legend */}
          <div className="rounded-card border border-line bg-card p-4 shadow-card">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal2" />
              <h3 className="text-[14px] font-semibold text-ink">{METRIC_LABELS[metric]}</h3>
            </div>
            <ul className="mt-3 space-y-1.5">
              {LEGENDS[metric].map((l) => (
                <li key={l.label} className="flex items-center gap-2 text-sm text-ink">
                  <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: l.color }} />
                  {l.label}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] italic text-muted">
              <span className="font-semibold not-italic text-goldDk">Illustrative · </span>
              District shapes are stylised, not real cadastral boundaries. Positions derive from the seeded
              record; offline, no map tiles.
            </p>
          </div>

          {/* Selected parcel */}
          {selected ? (
            <div className="rounded-card border border-line bg-card p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-muted">
                    <MapPin className="h-3.5 w-3.5" /> <span className="text-xs">{selected.locality}</span>
                  </div>
                  <div className="mt-0.5 truncate text-sm font-semibold text-ink">{selected.address}</div>
                  <div className="font-mono text-[11px] text-teal2">{selected.id}</div>
                </div>
              </div>
              <div className="mt-2"><FlagPills flags={selected.flags} /></div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted">Recoverable / yr</span>
                <span className="font-mono font-semibold text-goldDk">{formatRs(recoverablePerYear(selected))}</span>
              </div>
              <button
                onClick={() => navigate(`/property/${selected.id}`)}
                className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white hover:bg-teal/90"
              >
                Open Property 360 <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="rounded-card border border-dashed border-line bg-card p-4 text-center text-sm text-muted">
              Click any parcel to inspect it.
            </div>
          )}

          {/* Hotspots */}
          {showClusters && (
            <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line bg-tint px-4 py-2.5">
                <h3 className="text-[13px] font-semibold text-ink">Detected hotspots</h3>
                <span className="text-[11px] uppercase tracking-wide text-muted">Unassessed + undervalued</span>
              </div>
              <ul className="scroll-thin max-h-[320px] overflow-y-auto">
                {clusters.map((cl, i) => (
                  <li key={cl.id} className="border-b border-line px-4 py-3 last:border-0">
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => focusCluster(cl)} className="focus-ring text-left">
                        <div className="text-sm font-medium text-ink">Hotspot {i + 1}</div>
                        <div className="text-[11px] text-muted">{cl.localities.join(', ') || '—'}</div>
                      </button>
                      <span className="font-mono text-sm font-semibold text-goldDk">{formatRs(cl.recoverable)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-[11px] text-muted">
                        {cl.problem} flagged of {cl.count} parcels
                      </span>
                      <button
                        onClick={() => showToast(`Survey team dispatched to Hotspot ${i + 1}`)}
                        className="focus-ring inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[11px] font-medium text-ink hover:bg-tint"
                      >
                        <Send className="h-3 w-3" /> Dispatch
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Districts mapped" value={String(Object.keys(LOCALITY_REGIONS).length)} />
        <Stat label="Parcels plotted" value={properties.length.toLocaleString('en-IN')} />
        <Stat label="Hotspots" value={String(clusters.length)} />
        <Stat
          label="Hotspot recoverable / yr"
          value={formatRs(clusters.reduce((a, c) => a + c.recoverable, 0))}
          accent
        />
      </div>
      <p className="mt-3 text-[11px] italic text-muted">
        GIS here is the spatial view of records you already hold (Urban Unit GIS + the immutable record).
        Detecting unrecorded change from pixels is the separate, advanced Imagery module.
      </p>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-card">
      <div className="eyebrow">{label}</div>
      <div className={['mt-1 text-[20px] font-semibold', accent ? 'text-goldDk' : 'text-ink'].join(' ')}>{value}</div>
    </div>
  );
}
