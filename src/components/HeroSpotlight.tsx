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
  onJumpToExplorer: () => void;
  onJumpToTrip: () => void;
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
  onJumpToExplorer,
  onJumpToTrip,
}: HeroSpotlightProps) {
  const valid = brandSummaries.filter((b) => b.avgPrice !== null);
  const winner = valid[0] ?? null;
  const highest = valid.length > 1 ? valid[valid.length - 1] : null;
  const winnerMeta = winner ? BRANDS[winner.brand] : null;
  const unit = selectedFuel === "gnc" ? "m³" : "L";

  return (
    <section
      aria-label="Resumen del mercado en tiempo real"
      className="px-5 py-10 sm:px-8 sm:py-14 lg:px-10 lg:py-16"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Column (Fraunces display headline + signal orange CTA) */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-[34px] font-medium leading-[40px] tracking-[-0.025em] text-ink sm:text-[46px] sm:leading-[54px] lg:text-[54px] lg:leading-[60px] lg:tracking-[-0.03em]">
            Compará el surtidor hoy.
            <span className="block text-ink-secondary">
              Precios reales en las 24 provincias.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-[15px] leading-[24px] text-ink-secondary sm:text-[17px] sm:leading-[26px]">
            Seguimiento oficial de{" "}
            <strong className="font-semibold text-ink">
              YPF, Shell, Axion y Puma
            </strong>{" "}
            con datos de la Secretaría de Energía, descuentos bancarios y calculadora de ruta.
          </p>

          {/* Signature testmuai CTA Pair (Dark CTA with #FF5100 square arrow badge + Secondary Light CTA) */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onJumpToExplorer}
              className="inline-flex h-11 items-center gap-3 rounded-[6px] border border-obsidian bg-obsidian pl-4 pr-2 text-sm font-medium text-surface transition-colors hover:bg-obsidian-raised"
            >
              <span>Ver mapa y estaciones</span>
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] bg-signal font-mono text-xs font-bold text-surface"
                aria-hidden="true"
              >
                →
              </span>
            </button>

            <button
              type="button"
              onClick={onJumpToTrip}
              className="inline-flex h-11 items-center rounded-[6px] border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-obsidian hover:bg-surface-hover"
            >
              Calcular viaje
            </button>
          </div>

          {/* Crisp Mono Telemetry Strip */}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line pt-4 font-mono text-[11px] text-ink-muted">
            <span className="font-bold text-ink">
              {fuelMeta.label} · {locationLabel}
            </span>
            <span className="tabular-nums">
              {formatNumber(matchingStations)} estaciones vigentes ({schedule.toLowerCase()})
            </span>
            {excludedStaleCount > 0 && (
              <span className="tabular-nums text-warn">
                {formatNumber(excludedStaleCount)} registros viejos filtrados
              </span>
            )}
          </div>
        </div>

        {/* Right Signature Elevated White Console Card (testmuai .x-console aesthetic) */}
        <div className="lg:col-span-5">
          <div className="console-elevation overflow-hidden rounded-[8px]">
            {/* Console Mono Header Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-warm px-4 py-2.5 font-mono text-[11px]">
              <div className="flex items-center gap-2 text-ink-secondary">
                <span className="h-2 w-2 rounded-[1px] bg-signal" />
                <span className="font-bold text-ink">surtidor · {locationLabel.toLowerCase()}</span>
              </div>
              <span className="rounded-[3px] bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                vigente
              </span>
            </div>

            {winner && winnerMeta ? (
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>Mejor promedio hoy</span>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    {fuelMeta.label}
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <BrandLogo brand={winner.brand} size="lg" />
                    <div>
                      <p className="text-base font-semibold tracking-tight text-ink">
                        {winnerMeta.name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {winnerMeta.productNames[selectedFuel]} ·{" "}
                        {formatNumber(winner.stationCount)} est.
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-ink sm:text-[28px]">
                        {formatArs(winner.avgPrice)}
                      </span>
                      <span className="font-mono text-xs text-ink-muted">
                        /{unit}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Spread readout row */}
                {spreadPerLiter !== null && spreadPerLiter > 0 && highest && (
                  <div className="mt-4 flex items-center justify-between gap-2 border-y border-line bg-paper/70 px-3 py-2 text-xs">
                    <span className="text-ink-secondary">
                      Brecha vs{" "}
                      <strong className="font-semibold text-ink">
                        {BRANDS[highest.brand].shortName}
                      </strong>
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-bold text-accent">
                        -{formatArs(spreadPerLiter)}/{unit}
                      </span>
                      {spreadPer50L !== null && selectedFuel !== "gnc" && (
                        <span className="hidden rounded-[3px] bg-obsidian px-1.5 py-0.5 text-[10px] font-bold text-surface sm:inline">
                          {formatArs(spreadPer50L)} / 50L
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 4-brand tabular mono matrix */}
                <div className="mt-4 grid grid-cols-4 gap-px bg-line border border-line">
                  {brandSummaries.map((b) => {
                    const m = BRANDS[b.brand];
                    const isFirst = b.brand === winner.brand;
                    return (
                      <div
                        key={b.brand}
                        className={`px-2 py-2.5 text-center ${
                          isFirst ? "bg-surface-warm" : "bg-surface"
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className="h-1.5 w-1.5 rounded-[1px]"
                            style={{ backgroundColor: m.accent }}
                          />
                          <span className="text-[10px] font-semibold text-ink-secondary">
                            {m.shortName}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-ink">
                          {b.avgPrice !== null ? formatArs(b.avgPrice) : "—"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-ink-muted">
                No hay estaciones vigentes con los filtros actuales.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
