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
    <section
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      aria-label="Análisis comparativo y calculadora de tanque"
    >
      {/* Left Panel: Visual Brand Spread (no icon tile, no eyebrow) */}
      <div className="panel-surface flex flex-col justify-between rounded-md p-5 sm:p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                Brecha real entre petroleras
              </h2>
              {hasPromoActive && (
                <p className="mt-0.5 text-xs text-accent font-medium">
                  Calculado con {activePromo.shortLabel}
                </p>
              )}
            </div>

            <div className="text-right">
              <span className="text-[11px] font-medium text-ink-muted">
                Diferencia máx.{" "}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-ink">
                {formatArs(
                  mostExpensive.evalRes.effectiveUnitPrice -
                    cheapest.evalRes.effectiveUnitPrice
                )}{" "}
                / {unit}
              </span>
            </div>
          </div>

          <div className="mt-4 divide-y divide-line">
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
                <div key={item.brand} className="py-3.5 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] font-bold text-ink-muted">
                        0{index + 1}
                      </span>
                      <BrandLogo brand={item.brand} size="sm" />
                      <div>
                        <span className="text-sm font-bold text-ink">
                          {meta.name}
                        </span>
                        <span className="ml-1.5 hidden text-xs text-ink-muted sm:inline">
                          · {meta.productNames[selectedFuel]}
                        </span>
                        {evalRes.applies && (
                          <span className="ml-1.5 rounded-[2px] bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent">
                            -{evalRes.effectiveDiscountPct}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-baseline gap-3 tabular-nums">
                      <span className="hidden text-xs text-ink-secondary md:inline">
                        {effectiveAmount} {unit}:{" "}
                        <strong className="font-semibold text-ink">
                          {formatArs(evalRes.netTankCost)}
                        </strong>
                      </span>
                      <span className="font-mono text-base font-bold text-ink">
                        {formatArs(avg)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-[2px] bg-surface-subtle">
                      <div
                        className="h-full rounded-[2px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.accent,
                        }}
                      />
                    </div>
                    <span
                      className={`min-w-[92px] text-right font-mono text-[11px] font-bold tabular-nums ${
                        extraTank <= 0 ? "text-accent" : "text-ink-muted"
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

      {/* Right Panel: Obsidian Tank Calculator (no blur blob, no colored glow shadow, no icon tiles) */}
      <div className="flex flex-col justify-between rounded-md border border-obsidian-raised bg-obsidian p-5 text-surface shadow-[0_2px_6px_rgba(20,22,26,0.12)] sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-baseline justify-between gap-3 border-b border-surface/10 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-surface">
                Calculadora de tanque
              </h2>
              {hasPromoActive && (
                <p className="mt-0.5 text-xs text-surface/65">
                  Con {activePromo.shortLabel}
                </p>
              )}
            </div>

            <div className="rounded-[4px] bg-obsidian-raised px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-surface">
              {effectiveAmount} {unit}
            </div>
          </div>

          {/* Slider + vehicle presets */}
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
                  className={`rounded-[3px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    effectiveAmount === preset.value
                      ? "bg-surface text-obsidian"
                      : "bg-obsidian-raised text-surface/75 hover:text-surface"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2x2 Cost Tiles */}
          <div className="mt-5 grid grid-cols-2 gap-2">
            {computed.map(({ item, evalRes }) => {
              const meta = BRANDS[item.brand];
              const isBest = item.brand === cheapest.item.brand;
              return (
                <div
                  key={item.brand}
                  className={`rounded-[4px] border p-3 ${
                    isBest
                      ? "border-accent bg-obsidian-raised"
                      : "border-surface/10 bg-obsidian-raised/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-surface/85">
                      {meta.shortName}
                    </span>
                    <span
                      className="h-2 w-2 rounded-[1px]"
                      style={{ backgroundColor: meta.accent }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-base font-bold tabular-nums text-surface">
                    {formatArs(evalRes.netTankCost)}
                  </p>
                  {evalRes.applies && (
                    <p className="mt-0.5 font-mono text-[10px] font-medium text-surface/65 tabular-nums">
                      -{formatArs(evalRes.discountAmount)} promo
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean flat solid savings block (no glow, no gradient, no icon tile) */}
        <div className="mt-5 rounded-[4px] bg-accent p-4 text-surface">
          <p className="text-[11px] font-medium text-surface/85">
            Ahorro eligiendo {BRANDS[cheapest.item.brand].shortName} vs{" "}
            {BRANDS[mostExpensive.item.brand].shortName}
          </p>
          <p className="mt-1 font-mono text-xl font-bold leading-tight tabular-nums">
            {formatArs(tankSavings)}{" "}
            <span className="font-sans text-xs font-medium text-surface/85">
              por carga
            </span>
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-surface/20 pt-2.5 text-[11px]">
            <div>
              <span className="text-surface/80">Mensual (4 cargas)</span>
              <p className="font-mono text-xs font-bold tabular-nums">
                {formatArs(monthlySavings)}
              </p>
            </div>
            <div>
              <span className="text-surface/80">Anual estimado</span>
              <p className="font-mono text-xs font-bold tabular-nums">
                {formatArs(yearlySavings)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
