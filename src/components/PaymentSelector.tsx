"use client";

import { Calendar, CreditCard, Sparkles, Tag } from "lucide-react";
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

  // Evaluate net price for each brand under current promo + day + tank size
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
      className="surface-card rounded-[24px] p-5 sm:p-6"
    >
      {/* Header row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A828F]">
              Precio real final · Promos Argentina
            </p>
            <h2 className="text-base font-extrabold tracking-[-0.02em] text-[#0E1013] sm:text-lg">
              ¿Con qué pagás hoy?
            </h2>
          </div>
        </div>

        {/* Day of Week Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#6B7380]">
            <Calendar className="h-3.5 w-3.5" />
            Día:
          </span>
          <div className="inline-flex items-center rounded-full bg-[#F3F3EF] p-1">
            {DAY_OPTIONS.map((d) => {
              const active = selectedDay === d.value;
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => onSelectDay(d.value)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? "bg-[#0E1013] text-white shadow-2xs"
                      : "text-[#575F6B] hover:text-[#0E1013]"
                  }`}
                >
                  {d.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Horizontal scrollable payment method pills */}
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
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                isSelected
                  ? "border-transparent bg-[#0E1013] text-white shadow-sm"
                  : isDayMatch && promo.discountPct > 0
                  ? "border-emerald-200 bg-emerald-50/60 text-[#0E1013] hover:border-emerald-300 hover:bg-emerald-50"
                  : "border-black/[0.08] bg-[#F8F8F5] text-[#575F6B] hover:border-black/20 hover:bg-white"
              }`}
            >
              <span>{promo.shortLabel}</span>
              {promo.discountPct > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                    isSelected
                      ? "bg-emerald-500 text-white"
                      : isDayMatch
                      ? "bg-emerald-600/12 text-emerald-800"
                      : "bg-black/[0.06] text-[#7A828F]"
                  }`}
                >
                  -{promo.discountPct}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active promo detail + Live Net Comparison Strip */}
      {selectedPromoId !== "none" && (
        <div className="mt-4 rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 text-xs">
              <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <div>
                <span className="font-bold text-[#0E1013]">
                  {activePromo.label}
                </span>
                <span className="mx-1.5 text-black/20">·</span>
                <span className="font-semibold text-emerald-700">
                  {activePromo.daysLabel}
                </span>
                {activePromo.capPeriod && (
                  <>
                    <span className="mx-1.5 text-black/20">·</span>
                    <span className="text-[#575F6B]">{activePromo.capPeriod}</span>
                  </>
                )}
                <p className="mt-0.5 text-[11px] text-[#6B7380]">
                  {activePromo.note}
                </p>
              </div>
            </div>

            {anyApplies && bestResult && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  Mejor final: {BRANDS[bestResult.summary.brand].shortName}{" "}
                  {formatArs(bestResult.evalRes.effectiveUnitPrice)}/{unit}
                </span>
              </div>
            )}
          </div>

          {/* 4-Brand Final Net Price Tiles */}
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {evaluated.map(({ summary, evalRes }, idx) => {
              const meta = BRANDS[summary.brand];
              const isWinner = idx === 0 && evalRes.applies;
              return (
                <div
                  key={summary.brand}
                  className={`rounded-xl border p-3 transition ${
                    isWinner
                      ? "border-emerald-300 bg-white shadow-xs ring-1 ring-emerald-500/20"
                      : evalRes.applies
                      ? "border-black/[0.07] bg-white"
                      : "border-black/[0.05] bg-white/60 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BrandLogo brand={summary.brand} size="xs" />
                      <span className="text-xs font-bold text-[#0E1013]">
                        {meta.shortName}
                      </span>
                    </div>
                    {evalRes.applies ? (
                      <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-extrabold text-emerald-700">
                        -{evalRes.effectiveDiscountPct}%
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-[#8A929E]">
                        {evalRes.reasonIfNot ?? "Sin promo"}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2 tabular-nums">
                    <div>
                      <span className="font-mono text-lg font-extrabold text-[#0E1013]">
                        {formatArs(evalRes.effectiveUnitPrice)}
                      </span>
                      <span className="ml-0.5 text-[10px] font-semibold text-[#7A828F]">
                        /{unit}
                      </span>
                    </div>
                    {evalRes.applies && (
                      <span className="font-mono text-xs text-[#8A929E] line-through">
                        {formatArs(summary.avgPrice)}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between border-t border-black/[0.05] pt-1.5 text-[11px] tabular-nums">
                    <span className="text-[#6B7380]">
                      {liters} {unit}:{" "}
                      <strong className="font-bold text-[#0E1013]">
                        {formatArs(evalRes.netTankCost)}
                      </strong>
                    </span>
                    {evalRes.applies && (
                      <span className="font-mono font-bold text-emerald-700">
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
