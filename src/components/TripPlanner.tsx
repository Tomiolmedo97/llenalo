"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Car,
  ChevronDown,
  Compass,
  Fuel,
  Route,
  Sparkles,
} from "lucide-react";
import { BRANDS, BrandSummary, FuelId } from "@/lib/fuel-types";
import {
  ARGENTINE_CITIES,
  POPULAR_ROUTES,
  VEHICLE_PRESETS,
  estimateRoadKm,
} from "@/lib/routes-ar";
import { DayOfWeek, PromoRule, evaluatePromoForBrand } from "@/lib/promos";
import { formatArs, formatNumber } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface TripPlannerProps {
  selectedFuel: FuelId;
  summaries: BrandSummary[];
  availableProvinces: Array<{
    key: string;
    label: string;
    count: number;
    avgPrice: number | null;
  }>;
  activePromo: PromoRule;
  selectedDay: DayOfWeek;
}

export function TripPlanner({
  selectedFuel,
  summaries,
  availableProvinces,
  activePromo,
  selectedDay,
}: TripPlannerProps) {
  const [originId, setOriginId] = useState<string>("caba");
  const [destId, setDestId] = useState<string>("mar-del-plata");
  const [customKm, setCustomKm] = useState<number | null>(null);
  const [roundTrip, setRoundTrip] = useState<boolean>(true);
  const [kmPerLiter, setKmPerLiter] = useState<number>(12);
  const [tankSize, setTankSize] = useState<number>(50);

  const originCity =
    ARGENTINE_CITIES.find((c) => c.id === originId) ?? ARGENTINE_CITIES[0];
  const destCity =
    ARGENTINE_CITIES.find((c) => c.id === destId) ?? ARGENTINE_CITIES[2];

  const oneWayKm =
    customKm !== null ? customKm : estimateRoadKm(originCity, destCity);
  const totalKm = roundTrip ? oneWayKm * 2 : oneWayKm;
  const isGnc = selectedFuel === "gnc";
  const unit = isGnc ? "m³" : "L";

  // GNC yields roughly ~1.13x km per m³ compared to 1L gasoline
  const effectiveKmPerUnit = isGnc ? kmPerLiter * 1.13 : kmPerLiter;
  const unitsNeeded =
    effectiveKmPerUnit > 0
      ? Math.round((totalKm / effectiveKmPerUnit) * 10) / 10
      : 0;
  const refuelStops = tankSize > 0 ? Math.max(1, Math.ceil(unitsNeeded / tankSize)) : 1;

  const validSummaries = summaries.filter((s) => s.avgPrice !== null);

  const originProv = availableProvinces.find(
    (p) => p.key === originCity.provinceKey
  );
  const destProv = availableProvinces.find(
    (p) => p.key === destCity.provinceKey
  );

  // Smart route price advice comparing origin vs destination province prices
  const routeTip = useMemo(() => {
    if (
      !originProv?.avgPrice ||
      !destProv?.avgPrice ||
      originProv.key === destProv.key
    ) {
      return null;
    }
    const diff = Math.round(originProv.avgPrice - destProv.avgPrice);
    if (Math.abs(diff) < 25) return null;
    if (diff > 0) {
      return {
        cheaperProvince: destProv.label,
        expensiveProvince: originProv.label,
        diffPerUnit: diff,
        text: `En ${destProv.label} el combustible promedia ${formatArs(
          destProv.avgPrice
        )}/${unit} (${formatArs(diff)} más barato que en ${
          originProv.label
        }). Conviene cargar lo justo al salir y llenar allá.`,
      };
    }
    return {
      cheaperProvince: originProv.label,
      expensiveProvince: destProv.label,
      diffPerUnit: Math.abs(diff),
      text: `En ${originProv.label} promedia ${formatArs(
        originProv.avgPrice
      )}/${unit} (${formatArs(Math.abs(diff))} más barato que en ${
        destProv.label
      }). Conviene salir con el tanque lleno desde ${originProv.label}.`,
    };
  }, [originProv, destProv, unit]);

  const brandTripCosts = validSummaries
    .map((s) => {
      const unitPrice = s.avgPrice!;
      const evalRes = evaluatePromoForBrand({
        promo: activePromo,
        brand: s.brand,
        fuel: selectedFuel,
        unitPrice,
        liters: unitsNeeded,
        dayOfWeek: selectedDay,
      });
      return {
        brand: s.brand,
        unitPrice,
        grossCost: evalRes.grossTankCost,
        netCost: evalRes.netTankCost,
        discount: evalRes.discountAmount,
        appliesPromo: evalRes.applies,
      };
    })
    .sort((a, b) => a.netCost - b.netCost);

  const cheapestTrip = brandTripCosts[0] ?? null;
  const highestTrip =
    brandTripCosts.length > 1 ? brandTripCosts[brandTripCosts.length - 1] : null;
  const tripSpread =
    cheapestTrip && highestTrip ? highestTrip.netCost - cheapestTrip.netCost : 0;

  const handleSelectPopular = (oId: string, dId: string, km: number) => {
    setOriginId(oId);
    setDestId(dId);
    setCustomKm(km);
  };

  const handleSwap = () => {
    setOriginId(destId);
    setDestId(originId);
  };

  return (
    <section
      aria-label="Planificador de viaje"
      className="surface-card rounded-[24px] p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0E1013] text-white">
            <Route className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A828F]">
              Planificador de ruta · Argentina
            </p>
            <h2 className="text-base font-extrabold tracking-[-0.02em] text-[#0E1013] sm:text-lg">
              ¿Cuánto me sale el viaje en nafta?
            </h2>
          </div>
        </div>

        {/* Ida / Ida y vuelta switch */}
        <div className="inline-flex self-start rounded-full bg-[#F3F3EF] p-1 sm:self-auto">
          <button
            type="button"
            onClick={() => setRoundTrip(false)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              !roundTrip
                ? "bg-[#0E1013] text-white shadow-2xs"
                : "text-[#575F6B] hover:text-[#0E1013]"
            }`}
          >
            Solo ida
          </button>
          <button
            type="button"
            onClick={() => setRoundTrip(true)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              roundTrip
                ? "bg-[#0E1013] text-white shadow-2xs"
                : "text-[#575F6B] hover:text-[#0E1013]"
            }`}
          >
            Ida y vuelta
          </button>
        </div>
      </div>

      {/* Popular Routes Quick Rail */}
      <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        {POPULAR_ROUTES.map((route) => {
          const isActive =
            originId === route.originId &&
            destId === route.destId &&
            oneWayKm === route.roadKm;
          return (
            <button
              key={route.label}
              type="button"
              onClick={() =>
                handleSelectPopular(route.originId, route.destId, route.roadKm)
              }
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "bg-[#F4F4F0] text-[#4E5663] hover:bg-[#E8E8E2] hover:text-[#0E1013]"
              }`}
            >
              {route.label}{" "}
              <span className="opacity-70">({route.roadKm} km)</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Controls: Origin, Destination, Distance & Vehicle Consumption */}
        <div className="space-y-4 lg:col-span-6">
          {/* Origin -> Destination */}
          <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6B7380]">
                Origen
              </label>
              <div className="relative">
                <select
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    setCustomKm(null);
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-black/[0.1] bg-[#F8F8F5] pl-3.5 pr-8 text-xs font-bold text-[#0E1013] focus:border-[#0E1013] focus:bg-white focus:outline-none"
                >
                  {ARGENTINE_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7380]" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              className="flex h-10 w-10 items-center justify-center self-end rounded-xl border border-black/[0.08] bg-white text-[#575F6B] transition hover:border-black/20 hover:bg-[#F5F5F2] hover:text-[#0E1013]"
              title="Invertir origen y destino"
              aria-label="Invertir origen y destino"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6B7380]">
                Destino
              </label>
              <div className="relative">
                <select
                  value={destId}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setCustomKm(null);
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-black/[0.1] bg-[#F8F8F5] pl-3.5 pr-8 text-xs font-bold text-[#0E1013] focus:border-[#0E1013] focus:bg-white focus:outline-none"
                >
                  {ARGENTINE_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7380]" />
              </div>
            </div>
          </div>

          {/* Custom km + Consumption inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6B7380]">
                Distancia ida (km)
              </label>
              <input
                type="number"
                min={10}
                max={6000}
                step={10}
                value={oneWayKm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setCustomKm(Number.isFinite(v) && v >= 0 ? v : 0);
                }}
                className="h-10 w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] px-3.5 font-mono text-sm font-bold text-[#0E1013] focus:border-[#0E1013] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6B7380]">
                Consumo (km / L)
              </label>
              <input
                type="number"
                min={4}
                max={45}
                step={0.5}
                value={kmPerLiter}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v > 0) setKmPerLiter(v);
                }}
                className="h-10 w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] px-3.5 font-mono text-sm font-bold text-[#0E1013] focus:border-[#0E1013] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Vehicle Presets */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B7380]">
              <Car className="h-3.5 w-3.5" />
              Tipo de vehículo
            </p>
            <div className="flex flex-wrap gap-1.5">
              {VEHICLE_PRESETS.map((v) => {
                const active = Math.abs(kmPerLiter - v.kmPerLiter) < 0.05;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setKmPerLiter(v.kmPerLiter);
                      setTankSize(v.tankLiters);
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#0E1013] text-white"
                        : "bg-[#F4F4F0] text-[#4E5663] hover:bg-[#E8E8E2] hover:text-[#0E1013]"
                    }`}
                  >
                    {v.label}{" "}
                    <span className="opacity-70">{v.kmPerLiter} km/L</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Smart Province Price Tip */}
          {routeTip && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <p className="font-bold text-emerald-900">
                  Tip de ruta: ahorrás cargando en {routeTip.cheaperProvince}
                </p>
                <p className="mt-0.5 leading-relaxed text-emerald-800/90">
                  {routeTip.text}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Results: Trip KPI Summary + 4-Brand Cost Breakdown */}
        <div className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-4 sm:p-5 lg:col-span-6">
          <div>
            {/* Top KPI Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.05]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                  Recorrido
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-[#0E1013] sm:text-lg">
                  {formatNumber(totalKm)}{" "}
                  <span className="text-[11px] font-semibold text-[#7A828F]">
                    km
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.05]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                  Combustible
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-[#0E1013] sm:text-lg">
                  {unitsNeeded.toFixed(1).replace(".", ",")}{" "}
                  <span className="text-[11px] font-semibold text-[#7A828F]">
                    {unit}
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.05]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A828F]">
                  Paradas est.
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-[#0E1013] sm:text-lg">
                  {refuelStops}{" "}
                  <span className="text-[11px] font-semibold text-[#7A828F]">
                    {refuelStops === 1 ? "carga" : "cargas"}
                  </span>
                </p>
              </div>
            </div>

            {/* 4-Brand Trip Cost Comparison */}
            <div className="mt-4 space-y-2">
              {brandTripCosts.map((item, idx) => {
                const meta = BRANDS[item.brand];
                const isCheapest = idx === 0;
                return (
                  <div
                    key={item.brand}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                      isCheapest
                        ? "border-emerald-300 bg-white shadow-2xs ring-1 ring-emerald-500/15"
                        : "border-black/[0.05] bg-white/85"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <BrandLogo brand={item.brand} size="xs" />
                      <div>
                        <p className="text-xs font-bold text-[#0E1013]">
                          {meta.name}
                        </p>
                        <p className="font-mono text-[10px] text-[#7A828F] tabular-nums">
                          {formatArs(item.unitPrice)}/{unit}
                          {item.appliesPromo
                            ? ` · -${formatArs(item.discount)} promo`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="font-mono text-sm font-extrabold text-[#0E1013] sm:text-base">
                        {formatArs(item.netCost)}
                      </p>
                      {isCheapest ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                          <Fuel className="h-2.5 w-2.5" />
                          Opción más económica
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-semibold text-[#7A828F]">
                          +{formatArs(item.netCost - (cheapestTrip?.netCost ?? 0))}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {cheapestTrip && tripSpread > 0 && (
            <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[#0E1013] px-3.5 py-2.5 text-xs text-white">
              <span className="inline-flex items-center gap-1.5 text-white/80">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Ahorro en este viaje ({BRANDS[cheapestTrip.brand].shortName} vs{" "}
                {BRANDS[highestTrip!.brand].shortName})
              </span>
              <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-400">
                {formatArs(tripSpread)}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
