"use client";

import { BRANDS, BrandSummary, FuelId, FuelMeta, ScheduleType } from "@/lib/fuel-types";
import { formatArs, formatNumber } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface HeroSpotlightProps {
  fuelMeta: FuelMeta;
  selectedFuel: FuelId;
  locationLabel: string;
  schedule: ScheduleType;
  matchingStations: number;
  excludedStaleCount: number;
  brandSummaries: BrandSummary[];
  spreadPerLiter: number | null;
  spreadPer50L: number | null;
}

export function HeroSpotlight({
  fuelMeta,
  selectedFuel,
  locationLabel,
  schedule,
  matchingStations,
  excludedStaleCount,
  brandSummaries,
  spreadPerLiter,
  spreadPer50L,
}: HeroSpotlightProps) {
  const valid = brandSummaries.filter((b) => b.avgPrice !== null);
  const winner = valid[0] ?? null;
  const highest = valid.length > 1 ? valid[valid.length - 1] : null;
  const winnerMeta = winner ? BRANDS[winner.brand] : null;
  const unit = selectedFuel === "gnc" ? "m³" : "L";

  return (
    <section
      aria-label="Resumen del mercado en tiempo real"
      className="border-b border-line pb-7 pt-2 sm:pb-9"
    >
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Left Editorial Column (unboxed, directly on warm paper) */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl lg:text-[2.9rem] lg:leading-[1.06]">
            Compará el surtidor en{" "}
            <span className="italic font-medium">tiempo real.</span>
          </h1>

          <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
            Precios oficiales de la Secretaría de Energía para{" "}
            <strong className="font-semibold text-ink">
              Shell, Axion, Puma e YPF
            </strong>{" "}
            en las 24 provincias. Filtramos declaraciones históricas vencidas para mostrar valores vigentes de pizarra.
          </p>

          {/* Clean typographic metadata strip (no rounded pills) */}
          <dl className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-ink-secondary">
            <div>
              <dt className="sr-only">Combustible y ubicación</dt>
              <dd className="font-semibold text-ink">
                {fuelMeta.label} · {locationLabel}
              </dd>
            </div>
            <div className="tabular-nums">
              <dt className="sr-only">Estaciones vigentes</dt>
              <dd>
                <strong className="font-semibold text-ink">
                  {formatNumber(matchingStations)}
                </strong>{" "}
                estaciones vigentes ({schedule.toLowerCase()})
              </dd>
            </div>
            {excludedStaleCount > 0 && (
              <div className="tabular-nums text-warn">
                <dt className="sr-only">Registros excluidos</dt>
                <dd>{formatNumber(excludedStaleCount)} registros viejos excluidos</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Right Obsidian Spotlight Panel (clean flat contrast, no glow, no blobs) */}
        <div className="lg:col-span-5">
          <div className="rounded-md border border-obsidian-raised bg-obsidian p-5 text-surface shadow-[0_2px_6px_rgba(20,22,26,0.12)] sm:p-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-surface/10 pb-3 text-xs">
              <span className="font-semibold text-surface/80">
                Mejor promedio hoy
              </span>
              <span className="font-mono text-[11px] text-surface/60">
                {locationLabel}
              </span>
            </div>

            {winner && winnerMeta ? (
              <>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <BrandLogo brand={winner.brand} size="lg" />
                    <div>
                      <p className="text-base font-bold tracking-tight text-surface">
                        {winnerMeta.name}
                      </p>
                      <p className="text-xs text-surface/60">
                        {winnerMeta.productNames[selectedFuel]} ·{" "}
                        {formatNumber(winner.stationCount)} est.
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-surface sm:text-3xl">
                        {formatArs(winner.avgPrice)}
                      </span>
                      <span className="text-xs font-medium text-surface/55">
                        /{unit}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Spread & 50L readout */}
                {spreadPerLiter !== null && spreadPerLiter > 0 && highest && (
                  <div className="mt-4 flex items-center justify-between gap-2 rounded-[4px] bg-obsidian-raised px-3 py-2 text-xs">
                    <span className="text-surface/75">
                      vs{" "}
                      <strong className="font-semibold text-surface">
                        {BRANDS[highest.brand].shortName}
                      </strong>
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-bold text-surface">
                        -{formatArs(spreadPerLiter)}/{unit}
                      </span>
                      {spreadPer50L !== null && selectedFuel !== "gnc" && (
                        <span className="hidden rounded-[3px] bg-accent px-1.5 py-0.5 text-[10px] font-bold text-surface sm:inline">
                          {formatArs(spreadPer50L)} / 50L
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 4-brand tabular index strip */}
                <div className="mt-4 grid grid-cols-4 divide-x divide-surface/10 border-t border-surface/10 pt-3">
                  {brandSummaries.map((b) => {
                    const m = BRANDS[b.brand];
                    return (
                      <div key={b.brand} className="px-2 text-center first:pl-0 last:pr-0">
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className="h-1.5 w-1.5 rounded-[1px]"
                            style={{ backgroundColor: m.accent }}
                          />
                          <span className="text-[10px] font-medium text-surface/65">
                            {m.shortName}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-surface">
                          {b.avgPrice !== null ? formatArs(b.avgPrice) : "—"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-xs text-surface/60">
                No hay estaciones vigentes con los filtros actuales.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
