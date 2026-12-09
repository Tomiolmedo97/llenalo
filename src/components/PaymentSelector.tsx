"use client";

import { BRANDS, BrandSummary, FuelId } from "@/lib/fuel-types";
import {
  DAY_OPTIONS,
  DayOfWeek,
  PAYMENT_PROMOS,
  PromoRule,
  evaluatePromoForBrand,
} from "@/lib/promos";
import { formatArs } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface PaymentSelectorProps {
  selectedPromoId: string;
  selectedDay: DayOfWeek;
  liters: number;
  selectedFuel: FuelId;
  summaries: BrandSummary[];
  onSelectPromo: (promoId: string) => void;
  onSelectDay: (day: DayOfWeek) => void;
}

export function PaymentSelector({
  selectedPromoId,
  selectedDay,
  liters,
  selectedFuel,
  summaries,
  onSelectPromo,
  onSelectDay,
}: PaymentSelectorProps) {
  const activePromo: PromoRule =
    PAYMENT_PROMOS.find((p) => p.id === selectedPromoId) ?? PAYMENT_PROMOS[0];
  const unit = selectedFuel === "gnc" ? "m³" : "L";

  const validSummaries = summaries.filter((s) => s.avgPrice !== null);

  const evaluated = validSummaries
    .map((s) => {
      const res = evaluatePromoForBrand({
        promo: activePromo,
        brand: s.brand,
        fuel: selectedFuel,
        unitPrice: s.avgPrice!,
        liters,
        dayOfWeek: selectedDay,
      });
      return { summary: s, evalRes: res };
    })
    .sort((a, b) => a.evalRes.effectiveUnitPrice - b.evalRes.effectiveUnitPrice);

  const anyApplies = evaluated.some((e) => e.evalRes.applies);
  const bestResult = evaluated[0] ?? null;

  return (
    <section
      aria-label="Selector con qué pagás hoy"
      className="border-t border-line pt-7"
    >
      {/* Header row (no eyebrow, no icon tile) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
            ¿Con qué pagás hoy?
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Aplicá descuentos de apps, bancos y billeteras según el día y su tope de reintegro.
          </p>
        </div>

        {/* Day of Week Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-secondary">Día:</span>
          <div className="inline-flex items-center rounded-[4px] border border-line bg-surface-subtle p-0.5">
            {DAY_OPTIONS.map((d) => {
              const active = selectedDay === d.value;
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => onSelectDay(d.value)}
                  className={`rounded-[3px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-obsidian text-surface"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {d.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Horizontal scrollable payment method tabs */}
      <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        {PAYMENT_PROMOS.map((promo) => {
          const isSelected = promo.id === selectedPromoId;
          const isDayMatch =
            promo.days.length === 0 || promo.days.includes(selectedDay);
          return (
            <button
              key={promo.id}
              type="button"
              onClick={() => onSelectPromo(promo.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? "border-obsidian bg-obsidian text-surface"
                  : isDayMatch && promo.discountPct > 0
                  ? "border-accent-line bg-accent-soft text-ink hover:bg-surface"
                  : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
              }`}
            >
              <span>{promo.shortLabel}</span>
              {promo.discountPct > 0 && (
                <span
                  className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    isSelected
                      ? "bg-accent text-surface"
                      : isDayMatch
                      ? "bg-accent/15 text-accent"
                      : "bg-surface-subtle text-ink-muted"
                  }`}
                >
                  -{promo.discountPct}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active promo detail + Net Comparison Grid */}
      {selectedPromoId !== "none" && (
        <div className="panel-surface mt-4 rounded-md p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div className="text-xs">
              <span className="font-bold text-ink">{activePromo.label}</span>
              <span className="mx-1.5 text-line-strong">·</span>
              <span className="font-semibold text-accent">
                {activePromo.daysLabel}
              </span>
              {activePromo.capPeriod && (
                <>
                  <span className="mx-1.5 text-line-strong">·</span>
                  <span className="text-ink-secondary">
                    {activePromo.capPeriod}
                  </span>
                </>
              )}
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {activePromo.note}
              </p>
            </div>

            {anyApplies && bestResult && (
              <div className="rounded-[4px] bg-accent px-3 py-1.5 font-mono text-xs font-bold text-surface tabular-nums">
                Mejor final: {BRANDS[bestResult.summary.brand].shortName}{" "}
                {formatArs(bestResult.evalRes.effectiveUnitPrice)}/{unit}
              </div>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {evaluated.map(({ summary, evalRes }, idx) => {
              const meta = BRANDS[summary.brand];
              const isWinner = idx === 0 && evalRes.applies;
              return (
                <div
                  key={summary.brand}
                  className={`rounded-[4px] border p-3 ${
                    isWinner
                      ? "border-accent bg-accent-soft/45"
                      : evalRes.applies
                      ? "border-line bg-paper/60"
                      : "border-line bg-paper/40 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BrandLogo brand={summary.brand} size="xs" />
                      <span className="text-xs font-bold text-ink">
                        {meta.shortName}
                      </span>
                    </div>
                    {evalRes.applies ? (
                      <span className="rounded-[2px] bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent">
                        -{evalRes.effectiveDiscountPct}%
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-ink-muted">
                        {evalRes.reasonIfNot ?? "Sin promo"}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2 tabular-nums">
                    <div>
                      <span className="font-mono text-lg font-bold text-ink">
                        {formatArs(evalRes.effectiveUnitPrice)}
                      </span>
                      <span className="ml-0.5 text-[10px] font-medium text-ink-muted">
                        /{unit}
                      </span>
                    </div>
                    {evalRes.applies && (
                      <span className="font-mono text-xs text-ink-muted line-through">
                        {formatArs(summary.avgPrice)}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between border-t border-line pt-1.5 text-[11px] tabular-nums">
                    <span className="text-ink-secondary">
                      {liters} {unit}:{" "}
                      <strong className="font-bold text-ink">
                        {formatArs(evalRes.netTankCost)}
                      </strong>
                    </span>
                    {evalRes.applies && (
                      <span className="font-mono font-bold text-accent">
                        -{formatArs(evalRes.discountAmount)}
                        {evalRes.hitCap ? " (tope)" : ""}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
