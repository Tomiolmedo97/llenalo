"use client";

import { BarChart3, Calculator, PiggyBank } from "lucide-react";
import { BRANDS, BrandSummary, FuelId } from "@/lib/fuel-types";
import { DayOfWeek, PromoRule, evaluatePromoForBrand } from "@/lib/promos";
import { formatArs } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface TankCalculatorProps {
  summaries: BrandSummary[];
  selectedFuel: FuelId;
  liters: number;
  onLitersChange: (nextLiters: number) => void;
  activePromo: PromoRule;
  selectedDay: DayOfWeek;
}

const LIQUID_PRESETS = [
  { label: "Moto 15L", value: 15 },
  { label: "Compacto 45L", value: 45 },
  { label: "Auto 50L", value: 50 },
  { label: "SUV 70L", value: 70 },
];

const GNC_PRESETS = [
  { label: "10 m³", value: 10 },
  { label: "14 m³", value: 14 },
  { label: "20 m³", value: 20 },
  { label: "26 m³", value: 26 },
];

export function TankCalculator({
  summaries,
  selectedFuel,
  liters,
  onLitersChange,
  activePromo,
  selectedDay,
}: TankCalculatorProps) {
  const isGnc = selectedFuel === "gnc";
  const validSummaries = summaries.filter((s) => s.avgPrice !== null);
  if (validSummaries.length === 0) return null;

  const effectiveAmount = isGnc ? Math.min(liters, 32) : Math.max(liters, 15);
  const unit = isGnc ? "m³" : "L";
  const presets = isGnc ? GNC_PRESETS : LIQUID_PRESETS;

  // Evaluate each brand with active payment promo so tank calculator reflects real final price
  const computed = validSummaries
    .map((item) => {
      const evalRes = evaluatePromoForBrand({
        promo: activePromo,
        brand: item.brand,
        fuel: selectedFuel,
        unitPrice: item.avgPrice!,
        liters: effectiveAmount,
        dayOfWeek: selectedDay,
      });
      return { item, evalRes };
    })
    .sort((a, b) => a.evalRes.netTankCost - b.evalRes.netTankCost);

  const cheapest = computed[0];
  const mostExpensive = computed[computed.length - 1];
  const maxAvg = mostExpensive.evalRes.effectiveUnitPrice || 1;
  const minAvg = cheapest.evalRes.effectiveUnitPrice || 1;

  const tankSavings = Math.max(
    0,
    mostExpensive.evalRes.netTankCost - cheapest.evalRes.netTankCost
  );
  const monthlySavings = tankSavings * 4;
  const yearlySavings = tankSavings * 48;
  const hasPromoActive = computed.some((c) => c.evalRes.applies);

  return (
    <section
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      aria-label="Análisis comparativo y calculadora de tanque"
    >
      {/* Left Bento Panel: Visual Brand Spread */}
      <div className="surface-card flex flex-col justify-between rounded-[24px] p-5 sm:p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F3EF] text-[#0E1013]">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A828F]">
                  {hasPromoActive
                    ? `Dispersión final · ${activePromo.shortLabel}`
                    : "Dispersión de pizarra"}
                </p>
                <h2 className="text-base font-extrabold tracking-[-0.02em] text-[#0E1013] sm:text-lg">
                  Brecha real entre petroleras
                </h2>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F6F6F2] px-3.5 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                Diferencia máx.
              </p>
              <p className="font-mono text-sm font-extrabold tabular-nums text-[#0E1013]">
                {formatArs(
                  mostExpensive.evalRes.effectiveUnitPrice -
                    cheapest.evalRes.effectiveUnitPrice
                )}{" "}
                / {unit}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {computed.map(({ item, evalRes }, index) => {
              const meta = BRANDS[item.brand];
              const avg = evalRes.effectiveUnitPrice;
              const floor = Math.max(0, minAvg * 0.85);
              const pct =
                maxAvg > floor
                  ? Math.max(22, Math.min(100, ((avg - floor) / (maxAvg - floor)) * 100))
                  : 100;
              const extraTank = evalRes.netTankCost - cheapest.evalRes.netTankCost;

              return (
                <div
                  key={item.brand}
                  className="rounded-2xl border border-black/[0.04] bg-[#FAFAF8] p-3.5 transition hover:border-black/[0.09] hover:bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] font-bold text-[#9098A5]">
                        0{index + 1}
                      </span>
                      <BrandLogo brand={item.brand} size="sm" />
                      <div>
                        <span className="text-sm font-bold text-[#0E1013]">
                          {meta.name}
                        </span>
                        <span className="ml-1.5 hidden text-xs text-[#7A828F] sm:inline">
                          · {meta.productNames[selectedFuel]}
                        </span>
                        {evalRes.applies && (
                          <span className="ml-1.5 rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                            -{evalRes.effectiveDiscountPct}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-baseline gap-3 tabular-nums">
                      <span className="hidden text-xs text-[#6B7380] md:inline">
                        {effectiveAmount} {unit}:{" "}
                        <strong className="font-semibold text-[#0E1013]">
                          {formatArs(evalRes.netTankCost)}
                        </strong>
                      </span>
                      <span className="font-mono text-base font-extrabold text-[#0E1013]">
                        {formatArs(avg)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#ECECE7]">
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.accent,
                        }}
                      />
                    </div>
                    <span
                      className={`min-w-[92px] text-right font-mono text-[11px] font-bold tabular-nums ${
                        extraTank <= 0 ? "text-emerald-700" : "text-[#6B7380]"
                      }`}
                    >
                      {extraTank <= 0
                        ? "Mejor precio"
                        : `+${formatArs(extraTank)}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Bento Panel: Tactile Obsidian Tank Calculator */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#0E1013] p-5 text-white shadow-[0_24px_48px_-18px_rgba(14,16,19,0.45)] ring-1 ring-white/10 sm:p-6 lg:col-span-5">
        <div className="pointer-events-none absolute -bottom-20 -right-16 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] text-emerald-400 ring-1 ring-inset ring-white/10">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                  {hasPromoActive ? `Con ${activePromo.shortLabel}` : "Simulador de carga"}
                </p>
                <h2 className="text-base font-extrabold tracking-[-0.02em] text-white">
                  Calculadora de tanque
                </h2>
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.1] px-3 py-1.5 font-mono text-sm font-extrabold tabular-nums text-white ring-1 ring-inset ring-white/10">
              {effectiveAmount} {unit}
            </div>
          </div>

          {/* Precision dark slider + vehicle presets */}
          <div className="mt-5">
            <input
              type="range"
              min={isGnc ? 8 : 15}
              max={isGnc ? 32 : 90}
              step={isGnc ? 1 : 5}
              value={effectiveAmount}
              onChange={(e) => onLitersChange(Number(e.target.value))}
              className="precision-slider"
              aria-label={`Cantidad de ${unit} a cargar`}
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onLitersChange(preset.value)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    effectiveAmount === preset.value
                      ? "bg-white text-[#0E1013]"
                      : "bg-white/[0.08] text-white/75 hover:bg-white/[0.14] hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2x2 Glassmorphic Cost Tiles */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {computed.map(({ item, evalRes }) => {
              const meta = BRANDS[item.brand];
              const isBest = item.brand === cheapest.item.brand;
              return (
                <div
                  key={item.brand}
                  className={`rounded-2xl p-3.5 transition ${
                    isBest
                      ? "bg-emerald-500/15 ring-1 ring-inset ring-emerald-400/45"
                      : "bg-white/[0.05] ring-1 ring-inset ring-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-white/90">
                      {meta.shortName}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.accent }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-lg font-extrabold tabular-nums text-white">
                    {formatArs(evalRes.netTankCost)}
                  </p>
                  {evalRes.applies && (
                    <p className="mt-0.5 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums">
                      -{formatArs(evalRes.discountAmount)} promo
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Luminous Savings Summary */}
        <div className="relative z-10 mt-5 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white shadow-[0_12px_28px_-10px_rgba(16,185,129,0.55)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <PiggyBank className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-emerald-50/90">
                Eligiendo {BRANDS[cheapest.item.brand].shortName} vs{" "}
                {BRANDS[mostExpensive.item.brand].shortName}
              </p>
              <p className="mt-0.5 font-mono text-lg font-extrabold leading-tight tabular-nums">
                {formatArs(tankSavings)}{" "}
                <span className="font-sans text-xs font-semibold text-emerald-100">
                  por carga
                </span>
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/20 pt-2.5 text-[11px]">
            <div>
              <span className="text-emerald-100/90">Mensual (4 cargas)</span>
              <p className="font-mono text-xs font-extrabold tabular-nums">
                {formatArs(monthlySavings)}
              </p>
            </div>
            <div>
              <span className="text-emerald-100/90">Anual estimado</span>
              <p className="font-mono text-xs font-extrabold tabular-nums">
                {formatArs(yearlySavings)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
