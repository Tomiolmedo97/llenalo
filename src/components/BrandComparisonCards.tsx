"use client";

import { ArrowUpRight, CheckCircle2, MapPin, TrendingDown } from "lucide-react";
import { BRANDS, BrandId, BrandSummary, FuelId } from "@/lib/fuel-types";
import { formatArs, formatNumber } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface BrandComparisonCardsProps {
  summaries: BrandSummary[];
  selectedFuel: FuelId;
  activeBrands: BrandId[];
  overallMin: number | null;
  overallMax: number | null;
  onToggleBrand: (brand: BrandId) => void;
  onFocusStation: (stationId: string) => void;
}

export function BrandComparisonCards({
  summaries,
  selectedFuel,
  activeBrands,
  overallMin,
  overallMax,
  onToggleBrand,
  onFocusStation,
}: BrandComparisonCardsProps) {
  const unit = selectedFuel === "gnc" ? "m³" : "L";
  const allActive = activeBrands.length === 4;

  const validAvgs = summaries
    .map((s) => s.avgPrice)
    .filter((v): v is number => v !== null);
  const scaleMin =
    overallMin !== null
      ? overallMin
      : validAvgs.length > 0
      ? Math.min(...validAvgs)
      : 0;
  const scaleMax =
    overallMax !== null
      ? overallMax
      : validAvgs.length > 0
      ? Math.max(...validAvgs)
      : 100;
  const span = Math.max(scaleMax - scaleMin, 1);

  return (
    <section aria-label="Comparativa por bandera">
      <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2 px-0.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B7380]">
            Ranking por petrolera
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.025em] text-[#0E1013] sm:text-xl">
            Precio promedio en surtidor
          </h2>
        </div>

        {!allActive && (
          <button
            type="button"
            onClick={() => {
              (["YPF", "SHELL", "AXION", "PUMA"] as BrandId[]).forEach((b) => {
                if (!activeBrands.includes(b)) onToggleBrand(b);
              });
            }}
            className="rounded-full border border-black/[0.1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0E1013] shadow-2xs transition hover:bg-[#0E1013] hover:text-white"
          >
            Mostrar las 4 banderas
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((summary, idx) => {
          const meta = BRANDS[summary.brand];
          const isCheapest = idx === 0 && summary.avgPrice !== null;
          const isSelected = activeBrands.includes(summary.brand);
          const commercialName = meta.productNames[selectedFuel];
          const rankLabel = String(idx + 1).padStart(2, "0");

          const minPos =
            summary.minPrice !== null
              ? Math.max(0, Math.min(100, ((summary.minPrice - scaleMin) / span) * 100))
              : 0;
          const maxPos =
            summary.maxPrice !== null
              ? Math.max(0, Math.min(100, ((summary.maxPrice - scaleMin) / span) * 100))
              : 100;
          const avgPos =
            summary.avgPrice !== null
              ? Math.max(0, Math.min(100, ((summary.avgPrice - scaleMin) / span) * 100))
              : 50;

          return (
            <article
              key={summary.brand}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-[22px] p-5 ${
                isCheapest
                  ? "surface-card-interactive ring-1 ring-emerald-500/30"
                  : isSelected
                  ? "surface-card-interactive"
                  : "surface-card opacity-55 hover:opacity-90"
              }`}
            >
              {/* Crisp top brand accent hairline */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] transition-opacity"
                style={{
                  backgroundColor: isCheapest ? "#10B981" : meta.accent,
                  opacity: isSelected ? 1 : 0.25,
                }}
              />

              {/* Subtle radial wash in top-right */}
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full blur-2xl opacity-[0.09] transition-opacity group-hover:opacity-[0.16]"
                style={{ backgroundColor: meta.accent }}
              />

              <div className="relative z-10">
                {/* Rank + Status pill */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold tracking-wider text-[#9098A5]">
                    #{rankLabel}
                  </span>

                  {isCheapest ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-500/25">
                      <TrendingDown className="h-3 w-3" />
                      Más económica
                    </span>
                  ) : summary.diffFromCheapest !== null && summary.diffFromCheapest > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-[#F3F3EF] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#4E5663]">
                      +{formatArs(summary.diffFromCheapest)} · +
                      {summary.diffPercent?.toFixed(1).replace(".", ",")}%
                    </span>
                  ) : summary.avgPrice !== null ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Empate #1
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#F3F3EF] px-2.5 py-0.5 text-[11px] font-medium text-[#7B8390]">
                      Sin reportes
                    </span>
                  )}
                </div>

                {/* Brand Identity */}
                <button
                  type="button"
                  onClick={() => onToggleBrand(summary.brand)}
                  className="mt-3.5 flex w-full items-center gap-3 text-left"
                  title={`Filtrar estaciones ${meta.name}`}
                >
                  <BrandLogo brand={summary.brand} size="md" />
                  <div className="min-w-0">
                    <h3 className="truncate text-[16px] font-extrabold tracking-[-0.02em] text-[#0E1013]">
                      {meta.name}
                    </h3>
                    <p className="truncate text-xs font-medium text-[#6B7380]">
                      {commercialName}
                    </p>
                  </div>
                </button>

                {/* Oversized Price Readout */}
                <div className="mt-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[2rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-[#0E1013]">
                      {formatArs(summary.avgPrice)}
                    </span>
                    {summary.avgPrice !== null && (
                      <span className="text-xs font-semibold text-[#7A828F]">
                        / {unit}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-[#6B7380] tabular-nums">
                    {summary.stationCount > 0 ? (
                      <>
                        Mediana{" "}
                        <strong className="font-semibold text-[#2E343D]">
                          {formatArs(summary.medianPrice)}
                        </strong>{" "}
                        · {formatNumber(summary.stationCount)}{" "}
                        {summary.stationCount === 1 ? "estación" : "estaciones"}
                      </>
                    ) : (
                      "Sin reportes recientes en esta zona"
                    )}
                  </p>
                </div>

                {/* Precision Swiss Range Gauge */}
                {summary.avgPrice !== null && (
                  <div className="mt-5">
                    <div className="relative h-2 w-full rounded-full bg-[#EEEEEA]">
                      <div
                        className="absolute top-0 h-2 rounded-full opacity-30 transition-all duration-500"
                        style={{
                          left: `${minPos}%`,
                          width: `${Math.max(maxPos - minPos, 3)}%`,
                          backgroundColor: meta.accent,
                        }}
                      />
                      <div
                        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_2px_6px_rgba(14,16,19,0.28)] transition-all duration-500"
                        style={{
                          left: `${avgPos}%`,
                          backgroundColor: meta.accent,
                        }}
                        title={`Promedio: ${formatArs(summary.avgPrice, true)}`}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] font-medium tabular-nums text-[#7A828F]">
                      <span>MÍN {formatArs(summary.minPrice)}</span>
                      <span>MÁX {formatArs(summary.maxPrice)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Cheapest Station Footer Action */}
              <div className="relative z-10 mt-5 border-t border-black/[0.06] pt-3.5">
                {summary.cheapestStation ? (
                  <button
                    type="button"
                    onClick={() => onFocusStation(summary.cheapestStation!.stationId)}
                    className="group/btn flex w-full items-center justify-between gap-2.5 rounded-xl bg-[#F7F7F4] px-3 py-2.5 text-left transition hover:bg-[#EFEFEA]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5B6370]">
                        <MapPin
                          className="h-3 w-3 shrink-0"
                          style={{ color: meta.accent }}
                        />
                        <span className="tabular-nums">
                          Piso {formatArs(summary.cheapestStation.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-[#0E1013]">
                        {summary.cheapestStation.address ||
                          summary.cheapestStation.stationName}
                      </p>
                      <p className="truncate text-[11px] text-[#7A828F]">
                        {summary.cheapestStation.locality},{" "}
                        {summary.cheapestStation.provinceLabel}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#6B7380] shadow-2xs transition group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 group-hover/btn:bg-[#0E1013] group-hover/btn:text-white">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#F7F7F4] px-3 py-2.5 text-xs text-[#8A929E]">
                    Probá ampliar la vigencia o cambiar de provincia.
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
