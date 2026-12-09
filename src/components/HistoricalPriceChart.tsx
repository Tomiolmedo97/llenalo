"use client";

import { useMemo, useState } from "react";
import { LineChart, TrendingUp } from "lucide-react";
import { BRAND_ORDER, BRANDS, BrandId, FUELS, FuelId } from "@/lib/fuel-types";
import { formatArs } from "@/lib/format";
import historicalRaw from "@/data/historical-series.json";

interface HistoricalPoint {
  month: string; // YYYY-MM
  YPF: number | null;
  SHELL: number | null;
  AXION: number | null;
  PUMA: number | null;
  avg: number | null;
  samples: number;
}

interface HistoricalDataset {
  source: string;
  datasetModifiedAt: string | null;
  syncedAt: string;
  totalRowsScanned: number;
  matchedRows: number;
  seriesByFuel: Record<FuelId, HistoricalPoint[]>;
}

interface HistoricalPriceChartProps {
  selectedFuel: FuelId;
}

type RangeKey = "6m" | "12m" | "24m" | "all";

const MONTH_NAMES_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const mIdx = Number.parseInt(m, 10) - 1;
  if (mIdx < 0 || mIdx > 11) return ym;
  return `${MONTH_NAMES_ES[mIdx]} ${y.slice(2)}`;
}

export function HistoricalPriceChart({
  selectedFuel,
}: HistoricalPriceChartProps) {
  const dataset = historicalRaw as unknown as HistoricalDataset;
  const [range, setRange] = useState<RangeKey>("12m");
  const [visibleBrands, setVisibleBrands] = useState<BrandId[]>([...BRAND_ORDER]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const fullSeries = dataset.seriesByFuel?.[selectedFuel] ?? [];
  const fuelMeta = FUELS.find((f) => f.id === selectedFuel) ?? FUELS[0];
  const unit = selectedFuel === "gnc" ? "m³" : "L";

  const series = useMemo(() => {
    if (range === "6m") return fullSeries.slice(-6);
    if (range === "12m") return fullSeries.slice(-12);
    if (range === "24m") return fullSeries.slice(-24);
    return fullSeries;
  }, [fullSeries, range]);

  const toggleBrand = (b: BrandId) => {
    setVisibleBrands((prev) => {
      if (prev.includes(b)) {
        if (prev.length === 1) return [...BRAND_ORDER];
        return prev.filter((x) => x !== b);
      }
      return [...prev, b];
    });
  };

  // Compute KPI metrics from the selected series
  const kpis = useMemo(() => {
    if (series.length < 2) {
      return {
        latestAvg: series[series.length - 1]?.avg ?? null,
        periodDeltaPct: null,
        periodDeltaArs: null,
        momDeltaPct: null,
      };
    }
    const first = series[0];
    const last = series[series.length - 1];
    const prev = series[series.length - 2];

    const periodDeltaArs =
      first.avg && last.avg ? Math.round(last.avg - first.avg) : null;
    const periodDeltaPct =
      first.avg && last.avg && first.avg > 0
        ? Math.round(((last.avg - first.avg) / first.avg) * 1000) / 10
        : null;
    const momDeltaPct =
      prev.avg && last.avg && prev.avg > 0
        ? Math.round(((last.avg - prev.avg) / prev.avg) * 1000) / 10
        : null;

    return {
      latestAvg: last.avg,
      periodDeltaPct,
      periodDeltaArs,
      momDeltaPct,
    };
  }, [series]);

  if (series.length < 2) {
    return null;
  }

  // SVG chart geometry
  const W = 900;
  const H = 310;
  const padL = 64;
  const padR = 22;
  const padT = 20;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Y scale across visible brands + avg
  const allVals: number[] = [];
  for (const pt of series) {
    for (const b of visibleBrands) {
      const v = pt[b];
      if (typeof v === "number") allVals.push(v);
    }
    if (typeof pt.avg === "number") allVals.push(pt.avg);
  }
  const rawMin = allVals.length ? Math.min(...allVals) : 0;
  const rawMax = allVals.length ? Math.max(...allVals) : 100;
  const yPad = Math.max((rawMax - rawMin) * 0.12, 40);
  const yMin = Math.max(0, Math.floor((rawMin - yPad) / 50) * 50);
  const yMax = Math.ceil((rawMax + yPad) / 50) * 50;
  const ySpan = Math.max(yMax - yMin, 1);

  const xFor = (i: number) =>
    series.length > 1 ? padL + (i / (series.length - 1)) * plotW : padL + plotW / 2;
  const yFor = (val: number) => padT + (1 - (val - yMin) / ySpan) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    Math.round(yMin + t * ySpan)
  );

  // Build polyline path for a brand (skipping null gaps cleanly)
  const buildPath = (brand: BrandId) => {
    let d = "";
    let penDown = false;
    series.forEach((pt, idx) => {
      const v = pt[brand];
      if (typeof v === "number") {
        const x = xFor(idx).toFixed(1);
        const y = yFor(v).toFixed(1);
        d += `${penDown ? "L" : "M"}${x},${y} `;
        penDown = true;
      } else {
        penDown = false;
      }
    });
    return d.trim();
  };

  // Market average subtle area fill
  const avgPoints = series
    .map((pt, idx) =>
      typeof pt.avg === "number" ? { x: xFor(idx), y: yFor(pt.avg) } : null
    )
    .filter((p): p is { x: number; y: number } => p !== null);

  const avgAreaPath =
    avgPoints.length > 1
      ? `M${avgPoints[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} ` +
        avgPoints.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") +
        ` L${avgPoints[avgPoints.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : "";

  const activeIndex = hoverIdx !== null ? hoverIdx : series.length - 1;
  const activePoint = series[activeIndex];

  // X axis labels (~6 labels evenly spaced)
  const xStep = Math.max(1, Math.ceil(series.length / 7));

  return (
    <section
      aria-label="Evolución histórica oficial de precios"
      className="surface-card rounded-[24px] p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F3EF] text-[#0E1013]">
            <LineChart className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A828F]">
              Dataset histórico oficial · Secretaría de Energía
            </p>
            <h2 className="text-base font-extrabold tracking-[-0.02em] text-[#0E1013] sm:text-lg">
              Evolución de {fuelMeta.label} en el tiempo
            </h2>
          </div>
        </div>

        {/* Range Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full bg-[#F3F3EF] p-1">
            {(
              [
                { id: "6m", label: "6M" },
                { id: "12m", label: "1A" },
                { id: "24m", label: "2A" },
                { id: "all", label: "Todo" },
              ] as Array<{ id: RangeKey; label: string }>
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRange(r.id);
                  setHoverIdx(null);
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  range === r.id
                    ? "bg-[#0E1013] text-white shadow-2xs"
                    : "text-[#575F6B] hover:text-[#0E1013]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip + Brand Line Toggles */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="rounded-xl bg-[#F8F8F5] px-3 py-2 ring-1 ring-black/[0.05]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
              Mes {formatMonthLabel(activePoint.month)}
            </span>
            <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-[#0E1013]">
              {formatArs(activePoint.avg)}/{unit}
            </p>
          </div>

          {kpis.periodDeltaPct !== null && (
            <div className="rounded-xl bg-[#F8F8F5] px-3 py-2 ring-1 ring-black/[0.05]">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                Variación en el período
              </span>
              <p
                className={`mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-extrabold tabular-nums ${
                  kpis.periodDeltaPct >= 0 ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                {kpis.periodDeltaPct >= 0 ? "+" : ""}
                {kpis.periodDeltaPct.toFixed(1).replace(".", ",")}%
                {kpis.periodDeltaArs !== null && (
                  <span className="text-[11px] font-semibold text-[#6B7380]">
                    ({kpis.periodDeltaArs >= 0 ? "+" : ""}
                    {formatArs(kpis.periodDeltaArs)})
                  </span>
                )}
              </p>
            </div>
          )}

          {kpis.momDeltaPct !== null && (
            <div className="hidden rounded-xl bg-[#F8F8F5] px-3 py-2 ring-1 ring-black/[0.05] sm:block">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                Último mes
              </span>
              <p
                className={`mt-0.5 font-mono text-sm font-extrabold tabular-nums ${
                  kpis.momDeltaPct >= 0 ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                {kpis.momDeltaPct >= 0 ? "+" : ""}
                {kpis.momDeltaPct.toFixed(1).replace(".", ",")}%
              </p>
            </div>
          )}
        </div>

        {/* Brand series visibility toggles */}
        <div className="flex flex-wrap items-center gap-1.5">
          {BRAND_ORDER.map((b) => {
            const meta = BRANDS[b];
            const active = visibleBrands.includes(b);
            const val = activePoint[b];
            return (
              <button
                key={b}
                type="button"
                onClick={() => toggleBrand(b)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? "border-black/[0.1] bg-white text-[#0E1013] shadow-2xs"
                    : "border-transparent bg-[#F4F4F0] text-[#9098A5] opacity-60 hover:opacity-90"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                />
                <span>{meta.shortName}</span>
                {val !== null && (
                  <span className="font-mono text-[10px] font-extrabold tabular-nums text-[#575F6B]">
                    {formatArs(val)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Responsive SVG Chart */}
      <div className="relative mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[520px] select-none"
          role="img"
          aria-label={`Gráfico de evolución mensual de ${fuelMeta.label}`}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="hist-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0E1013" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0E1013" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines & Y labels */}
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke="rgba(14,16,19,0.07)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#7A828F] font-mono text-[10px] font-semibold"
                >
                  {formatArs(tick)}
                </text>
              </g>
            );
          })}

          {/* Subtle market average fill */}
          {avgAreaPath && <path d={avgAreaPath} fill="url(#hist-area)" />}

          {/* Brand lines */}
          {visibleBrands.map((b) => {
            const d = buildPath(b);
            if (!d) return null;
            return (
              <path
                key={b}
                d={d}
                fill="none"
                stroke={BRANDS[b].accent}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Active vertical crosshair + dots */}
          <line
            x1={xFor(activeIndex)}
            x2={xFor(activeIndex)}
            y1={padT}
            y2={padT + plotH}
            stroke="rgba(14,16,19,0.22)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {visibleBrands.map((b) => {
            const v = activePoint[b];
            if (typeof v !== "number") return null;
            return (
              <circle
                key={`dot-${b}`}
                cx={xFor(activeIndex)}
                cy={yFor(v)}
                r="5"
                fill={BRANDS[b].accent}
                stroke="#ffffff"
                strokeWidth="2.2"
              />
            );
          })}

          {/* X axis month labels */}
          {series.map((pt, idx) => {
            const show =
              idx === 0 || idx === series.length - 1 || idx % xStep === 0;
            if (!show) return null;
            return (
              <text
                key={pt.month}
                x={xFor(idx)}
                y={H - 12}
                textAnchor="middle"
                className="fill-[#7A828F] font-mono text-[10px] font-semibold"
              >
                {formatMonthLabel(pt.month)}
              </text>
            );
          })}

          {/* Invisible interactive hit columns for smooth hover */}
          {series.map((pt, idx) => {
            const colW = plotW / Math.max(series.length - 1, 1);
            return (
              <rect
                key={`hit-${pt.month}`}
                x={Math.max(padL, xFor(idx) - colW / 2)}
                y={padT}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-[11px] text-[#7A828F]">
        Fuente: {dataset.source} · Promedio mensual ponderado por declaraciones vigentes en horario diurno (pasá el cursor o tocá cualquier mes para ver el detalle por bandera).
      </p>
    </section>
  );
}
