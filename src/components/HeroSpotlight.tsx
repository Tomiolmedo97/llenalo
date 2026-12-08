"use client";

import { ArrowDownRight, ShieldCheck, Sparkles } from "lucide-react";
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
      className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white px-5 py-6 shadow-[0_1px_2px_rgba(14,16,19,0.03),0_18px_48px_-24px_rgba(14,16,19,0.12)] sm:px-8 sm:py-8 lg:px-10 lg:py-9"
    >
      {/* Architectural dot background */}
      <div className="bg-architectural-grid pointer-events-none absolute inset-0 opacity-70" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl opacity-[0.12] transition-colors duration-700"
        style={{ backgroundColor: winnerMeta?.accent ?? "#0052A5" }}
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#F8F8F5] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#454C56]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>DATOS OFICIALES · SECRETARÍA DE ENERGÍA</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.035em] text-[#0E1013] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.06]">
            Compará el surtidor en{" "}
            <span className="font-editorial font-normal italic tracking-normal text-[#0E1013]">
              tiempo real.
            </span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#575F6B] sm:text-[15px]">
            Seguimiento en vivo de <strong className="font-semibold text-[#0E1013]">Shell, Axion, Puma e YPF</strong> en toda la Argentina. Filtramos automáticamente declaraciones históricas vencidas para mostrar valores reales de pizarra.
          </p>

          {/* Live context metrics strip */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0E1013] px-3 py-1.5 font-semibold text-white">
              {fuelMeta.label}
              <span className="text-white/50">·</span>
              <span className="text-white/85">{locationLabel}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 font-medium text-[#3D444E] tabular-nums">
              <strong className="font-bold text-[#0E1013]">
                {formatNumber(matchingStations)}
              </strong>{" "}
              estaciones vigentes · {schedule.toLowerCase()}
            </span>

            {excludedStaleCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/90 px-3 py-1.5 text-[11px] font-medium text-amber-900 ring-1 ring-inset ring-amber-200/80 tabular-nums">
                {formatNumber(excludedStaleCount)} registros viejos filtrados
              </span>
            )}
          </div>
        </div>

        {/* Right Signature Obsidian Live Rate Card */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-[22px] bg-[#0E1013] p-5 text-white shadow-[0_24px_48px_-16px_rgba(14,16,19,0.45)] ring-1 ring-white/10 sm:p-6">
            {/* Ambient glow colored by winning brand */}
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl opacity-35 transition-colors duration-700"
              style={{ backgroundColor: winnerMeta?.accent ?? "#10B981" }}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                  <Sparkles className="h-3 w-3" />
                  Mejor promedio hoy
                </span>
                <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-semibold text-white/75">
                  {locationLabel}
                </span>
              </div>

              {winner && winnerMeta ? (
                <>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <BrandLogo brand={winner.brand} size="lg" />
                      <div>
                        <p className="text-base font-bold tracking-tight text-white">
                          {winnerMeta.name}
                        </p>
                        <p className="text-xs text-white/60">
                          {winnerMeta.productNames[selectedFuel]} ·{" "}
                          {formatNumber(winner.stationCount)} est.
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="flex items-baseline justify-end gap-1">
                        <span className="font-mono text-3xl font-extrabold tracking-tight tabular-nums text-white sm:text-[2.15rem]">
                          {formatArs(winner.avgPrice)}
                        </span>
                        <span className="text-xs font-semibold text-white/55">
                          /{unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Spread & 50L highlight */}
                  {spreadPerLiter !== null && spreadPerLiter > 0 && highest && (
                    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-xs ring-1 ring-inset ring-white/[0.08]">
                      <div className="flex items-center gap-1.5 text-white/75">
                        <ArrowDownRight className="h-3.5 w-3.5 text-emerald-400" />
                        <span>
                          vs <strong className="text-white">{BRANDS[highest.brand].shortName}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span className="font-bold text-emerald-400">
                          -{formatArs(spreadPerLiter)}/{unit}
                        </span>
                        {spreadPer50L !== null && selectedFuel !== "gnc" && (
                          <span className="hidden rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 sm:inline">
                            {formatArs(spreadPer50L)} / 50L
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Mini 4-brand live ticker */}
                  <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-white/10 pt-3.5">
                    {brandSummaries.map((b) => {
                      const m = BRANDS[b.brand];
                      const isFirst = b.brand === winner.brand;
                      return (
                        <div
                          key={b.brand}
                          className={`rounded-lg px-2 py-1.5 text-center ${
                            isFirst ? "bg-white/[0.11]" : "bg-white/[0.03]"
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: m.accent }}
                            />
                            <span className="text-[10px] font-semibold text-white/70">
                              {m.shortName}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-white">
                            {b.avgPrice !== null ? formatArs(b.avgPrice) : "—"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="py-6 text-center text-xs text-white/60">
                  No hay estaciones vigentes con los filtros actuales.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
