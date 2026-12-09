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
    <section aria-label="Comparativa por bandera">
      <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
          Precio promedio en surtidor
        </h2>

        {!allActive && (
          <button
            type="button"
            onClick={() => {
              (["YPF", "SHELL", "AXION", "PUMA"] as BrandId[]).forEach((b) => {
                if (!activeBrands.includes(b)) onToggleBrand(b);
              });
            }}
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-obsidian hover:text-surface"
          >
            Mostrar las 4 banderas
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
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
              className={`panel-surface relative flex flex-col justify-between overflow-hidden rounded-md p-4 sm:p-5 ${
                isCheapest
                  ? "border-accent-line"
                  : isSelected
                  ? ""
                  : "opacity-55 hover:opacity-90"
              }`}
            >
              {/* Crisp top brand accent bar */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                style={{
                  backgroundColor: isCheapest ? "var(--color-accent)" : meta.accent,
                  opacity: isSelected ? 1 : 0.25,
                }}
              />

              <div>
                {/* Rank + Status tag */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold tracking-wider text-ink-muted">
                    #{rankLabel}
                  </span>

                  {isCheapest ? (
                    <span className="rounded-[3px] bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent">
                      Más económica
                    </span>
                  ) : summary.diffFromCheapest !== null && summary.diffFromCheapest > 0 ? (
                    <span className="rounded-[3px] bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-ink-secondary">
                      +{formatArs(summary.diffFromCheapest)} · +
                      {summary.diffPercent?.toFixed(1).replace(".", ",")}%
                    </span>
                  ) : summary.avgPrice !== null ? (
                    <span className="rounded-[3px] bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent">
                      Empate #1
                    </span>
                  ) : (
                    <span className="rounded-[3px] bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted">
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
                    <h3 className="truncate text-[16px] font-bold tracking-[-0.015em] text-ink">
                      {meta.name}
                    </h3>
                    <p className="truncate text-xs text-ink-muted">
                      {commercialName}
                    </p>
                  </div>
                </button>

                {/* Price Readout */}
                <div className="mt-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[1.9rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                      {formatArs(summary.avgPrice)}
                    </span>
                    {summary.avgPrice !== null && (
                      <span className="text-xs font-medium text-ink-muted">
                        / {unit}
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
                    <div className="relative h-1.5 w-full rounded-[2px] bg-surface-subtle">
                      <div
                        className="absolute top-0 h-1.5 rounded-[2px] opacity-35"
                        style={{
                          left: `${minPos}%`,
                          width: `${Math.max(maxPos - minPos, 3)}%`,
                          backgroundColor: meta.accent,
                        }}
                      />
                      <div
                        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-surface"
                        style={{
                          left: `${avgPos}%`,
                          backgroundColor: meta.accent,
                        }}
                        title={`Promedio: ${formatArs(summary.avgPrice, true)}`}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] font-medium tabular-nums text-ink-muted">
                      <span>MÍN {formatArs(summary.minPrice)}</span>
                      <span>MÁX {formatArs(summary.maxPrice)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Cheapest Station Footer Action */}
              <div className="mt-5 border-t border-line pt-3">
                {summary.cheapestStation ? (
                  <button
                    type="button"
                    onClick={() => onFocusStation(summary.cheapestStation!.stationId)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-[4px] bg-surface-subtle px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-secondary tabular-nums">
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
                      className="shrink-0 font-mono text-xs font-bold text-ink-secondary"
                      aria-hidden="true"
                    >
                      ↗
                    </span>
                  </button>
                ) : (
                  <div className="rounded-[4px] bg-surface-subtle px-3 py-2 text-xs text-ink-muted">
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
