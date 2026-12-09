"use client";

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
    /* Signature testmuai #121212 Dark Technical Interlude */
    <section
      aria-label="Análisis comparativo y calculadora de tanque"
      className="border-y border-obsidian bg-obsidian text-surface"
    >
      <div className="mx-auto max-w-[1280px] border-x border-white/14 px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-surface sm:text-[38px] sm:leading-[46px]">
              Brecha real y tanque lleno
            </h2>
            <p className="mt-1.5 text-sm text-surface/65">
              {hasPromoActive
                ? `Simulación en vivo aplicando ${activePromo.label}.`
                : "Compará cuánto cuesta llenar tu tanque hoy en cada petrolera."}
            </p>
          </div>

          <div className="font-mono text-xs text-surface/70 tabular-nums">
            Diferencia máx.{" "}
            <strong className="text-sm font-bold text-surface">
              {formatArs(
                mostExpensive.evalRes.effectiveUnitPrice -
                  cheapest.evalRes.effectiveUnitPrice
              )}
              /{unit}
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-px border border-white/14 bg-white/14 lg:grid-cols-12">
          {/* Left Dark Terminal Ledger: Brand Spread */}
          <div className="bg-obsidian p-5 sm:p-6 lg:col-span-7">
            <div className="divide-y divide-white/12">
              {computed.map(({ item, evalRes }, index) => {
                const meta = BRANDS[item.brand];
                const avg = evalRes.effectiveUnitPrice;
                const floor = Math.max(0, minAvg * 0.85);
                const pct =
                  maxAvg > floor
                    ? Math.max(
                        22,
                        Math.min(100, ((avg - floor) / (maxAvg - floor)) * 100)
                      )
                    : 100;
                const extraTank = evalRes.netTankCost - cheapest.evalRes.netTankCost;

                return (
                  <div key={item.brand} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] font-bold text-surface/45">
                          0{index + 1}
                        </span>
                        <BrandLogo brand={item.brand} size="sm" />
                        <div>
                          <span className="text-sm font-semibold text-surface">
                            {meta.name}
                          </span>
                          <span className="ml-1.5 hidden text-xs text-surface/55 sm:inline">
                            · {meta.productNames[selectedFuel]}
                          </span>
                          {evalRes.applies && (
                            <span className="ml-2 rounded-[3px] bg-accent-darkmode/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent-darkmode">
                              -{evalRes.effectiveDiscountPct}%
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-baseline gap-3 tabular-nums">
                        <span className="hidden font-mono text-xs text-surface/60 md:inline">
                          {effectiveAmount} {unit}:{" "}
                          <strong className="font-bold text-surface">
                            {formatArs(evalRes.netTankCost)}
                          </strong>
                        </span>
                        <span className="font-mono text-base font-bold text-surface">
                          {formatArs(avg)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden bg-white/12">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              index === 0 ? "#6FDD8B" : meta.accent,
                          }}
                        />
                      </div>
                      <span
                        className={`min-w-[100px] text-right font-mono text-[11px] font-bold tabular-nums ${
                          extraTank <= 0
                            ? "text-accent-darkmode"
                            : "text-surface/60"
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

          {/* Right Dark Interactive Calculator */}
          <div className="flex flex-col justify-between bg-obsidian-raised p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-4">
                <span className="text-sm font-semibold text-surface">
                  Capacidad del tanque
                </span>
                <span className="rounded-[4px] border border-white/18 bg-obsidian px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-surface">
                  {effectiveAmount} {unit}
                </span>
              </div>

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
                      className={`rounded-[4px] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        effectiveAmount === preset.value
                          ? "border-surface bg-surface text-obsidian"
                          : "border-white/16 bg-transparent text-surface/75 hover:border-white/40 hover:text-surface"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2x2 Dark Hairline Cost Grid */}
              <div className="mt-5 grid grid-cols-2 gap-px border border-white/14 bg-white/14">
                {computed.map(({ item, evalRes }) => {
                  const meta = BRANDS[item.brand];
                  const isBest = item.brand === cheapest.item.brand;
                  return (
                    <div
                      key={item.brand}
                      className={`p-3.5 ${
                        isBest ? "bg-obsidian" : "bg-obsidian-raised"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-surface/80">
                          {meta.shortName}
                        </span>
                        <span
                          className="h-2 w-2 rounded-[1px]"
                          style={{ backgroundColor: meta.accent }}
                        />
                      </div>
                      <p
                        className={`mt-1.5 font-mono text-base font-bold tabular-nums ${
                          isBest ? "text-accent-darkmode" : "text-surface"
                        }`}
                      >
                        {formatArs(evalRes.netTankCost)}
                      </p>
                      {evalRes.applies && (
                        <p className="mt-0.5 font-mono text-[10px] text-accent-darkmode/85 tabular-nums">
                          -{formatArs(evalRes.discountAmount)} promo
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* High-Contrast Savings Readout (no glow, pure typographic contrast) */}
            <div className="mt-5 border-t border-white/14 pt-4">
              <p className="text-xs text-surface/65">
                Ahorro eligiendo{" "}
                <strong className="font-semibold text-surface">
                  {BRANDS[cheapest.item.brand].shortName}
                </strong>{" "}
                vs{" "}
                <strong className="font-semibold text-surface">
                  {BRANDS[mostExpensive.item.brand].shortName}
                </strong>
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <p className="font-mono text-2xl font-bold tabular-nums text-accent-darkmode">
                  {formatArs(tankSavings)}
                  <span className="ml-1.5 font-sans text-xs font-medium text-surface/65">
                    por carga
                  </span>
                </p>
                <span className="font-mono text-xs text-surface/75 tabular-nums">
                  {formatArs(monthlySavings)}/mes · {formatArs(yearlySavings)}/año
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
