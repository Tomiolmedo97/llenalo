"use client";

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
    <section
      aria-label="Comparativa por bandera"
      className="border-t border-line px-5 py-10 sm:px-8 lg:px-10"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[36px] sm:leading-[44px]">
            Precio promedio en surtidor
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Ordenado de menor a mayor según estaciones vigentes en tu selección.
          </p>
        </div>

        {!allActive && (
          <button
            type="button"
            onClick={() => {
              (["YPF", "SHELL", "AXION", "PUMA"] as BrandId[]).forEach((b) => {
                if (!activeBrands.includes(b)) onToggleBrand(b);
              });
            }}
            className="rounded-[6px] border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-obsidian hover:bg-surface-hover"
          >
            Mostrar las 4 banderas
          </button>
        )}
      </div>

      {/* Crisp 0px Swiss Hairline 4-Column Ledger Grid (testmuai Pricing Grid aesthetic) */}
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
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
              className={`relative flex flex-col justify-between bg-surface transition-colors hover:bg-surface-warm ${
                isCheapest
                  ? "z-10 outline-2 -outline-offset-2 outline-obsidian"
                  : isSelected
                  ? ""
                  : "opacity-55 hover:opacity-90"
              }`}
            >
              {/* Featured #1 Top Charcoal Bar (signature testmuai pricing highlight) */}
              {isCheapest ? (
                <div className="flex items-center justify-between bg-obsidian px-5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-surface">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-[1px] bg-signal" />
                    #{rankLabel} · Más económica
                  </span>
                  <span className="text-accent-darkmode">Base</span>
                </div>
              ) : (
                <div className="flex items-center justify-between border-b border-line px-5 py-2 font-mono text-[10px] font-bold text-ink-muted">
                  <span>#{rankLabel}</span>
                  {summary.diffFromCheapest !== null && summary.diffFromCheapest > 0 ? (
                    <span className="tabular-nums text-ink-secondary">
                      +{formatArs(summary.diffFromCheapest)} (+
                      {summary.diffPercent?.toFixed(1).replace(".", ",")}%)
                    </span>
                  ) : summary.avgPrice !== null ? (
                    <span className="text-accent">Empate #1</span>
                  ) : (
                    <span>Sin reportes</span>
                  )}
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  {/* Brand Identity */}
                  <button
                    type="button"
                    onClick={() => onToggleBrand(summary.brand)}
                    className="flex w-full items-center gap-3 text-left"
                    title={`Filtrar estaciones ${meta.name}`}
                  >
                    <BrandLogo brand={summary.brand} size="md" />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold tracking-[-0.015em] text-ink">
                        {meta.name}
                      </h3>
                      <p className="truncate text-xs text-ink-muted">
                        {commercialName}
                      </p>
                    </div>
                  </button>

                  {/* Oversized Space Mono Price Readout */}
                  <div className="mt-5">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                        {formatArs(summary.avgPrice)}
                      </span>
                      {summary.avgPrice !== null && (
                        <span className="font-mono text-xs text-ink-muted">
                          /{unit}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-ink-muted tabular-nums">
                      {summary.stationCount > 0 ? (
                        <>
                          Mediana{" "}
                          <strong className="font-semibold text-ink-secondary">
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

                  {/* Range Gauge */}
                  {summary.avgPrice !== null && (
                    <div className="mt-5">
                      <div className="relative h-1.5 w-full bg-surface-subtle">
                        <div
                          className="absolute top-0 h-1.5 opacity-35"
                          style={{
                            left: `${minPos}%`,
                            width: `${Math.max(maxPos - minPos, 3)}%`,
                            backgroundColor: meta.accent,
                          }}
                        />
                        <div
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 border border-surface"
                          style={{
                            left: `${avgPos}%`,
                            backgroundColor: meta.accent,
                          }}
                          title={`Promedio: ${formatArs(summary.avgPrice, true)}`}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-ink-muted">
                        <span>MÍN {formatArs(summary.minPrice)}</span>
                        <span>MÁX {formatArs(summary.maxPrice)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Cheapest Station Footer Action */}
                <div className="mt-5 border-t border-line pt-3.5">
                  {summary.cheapestStation ? (
                    <button
                      type="button"
                      onClick={() =>
                        onFocusStation(summary.cheapestStation!.stationId)
                      }
                      className="flex w-full items-center justify-between gap-2.5 rounded-[4px] border border-line bg-paper px-3 py-2 text-left transition-colors hover:border-obsidian hover:bg-surface-hover"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wide text-ink-secondary tabular-nums">
                          Piso {formatArs(summary.cheapestStation.price)}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-ink">
                          {summary.cheapestStation.address ||
                            summary.cheapestStation.stationName}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">
                          {summary.cheapestStation.locality},{" "}
                          {summary.cheapestStation.provinceLabel}
                        </p>
                      </div>
                      <span
                        className="shrink-0 font-mono text-xs font-bold text-ink"
                        aria-hidden="true"
                      >
                        ↗
                      </span>
                    </button>
                  ) : (
                    <div className="border border-line bg-paper px-3 py-2 text-xs text-ink-muted">
                      Probá ampliar la vigencia o cambiar de provincia.
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
