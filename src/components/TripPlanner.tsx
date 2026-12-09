"use client";

import { useMemo, useState } from "react";
import { BRANDS, BrandSummary, FuelId } from "@/lib/fuel-types";
import {
  ARGENTINE_CITIES,
  POPULAR_ROUTES,
  VEHICLE_PRESETS,
  estimateRoadKm,
} from "@/lib/routes-ar";
import { DayOfWeek, PromoRule, evaluatePromoForBrand } from "@/lib/promos";
import { formatArs, formatNumber } from "@/lib/format";
import { IconChevronDown, IconSwap } from "./Icons";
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

  const effectiveKmPerUnit = isGnc ? kmPerLiter * 1.13 : kmPerLiter;
  const unitsNeeded =
    effectiveKmPerUnit > 0
      ? Math.round((totalKm / effectiveKmPerUnit) * 10) / 10
      : 0;
  const refuelStops =
    tankSize > 0 ? Math.max(1, Math.ceil(unitsNeeded / tankSize)) : 1;

  const validSummaries = summaries.filter((s) => s.avgPrice !== null);

  const originProv = availableProvinces.find(
    (p) => p.key === originCity.provinceKey
  );
  const destProv = availableProvinces.find(
    (p) => p.key === destCity.provinceKey
  );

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
        text: `En ${destProv.label} promedia ${formatArs(
          destProv.avgPrice
        )}/${unit} (${formatArs(diff)} más barato que en ${
          originProv.label
        }). Conviene cargar lo justo al salir y llenar allá.`,
      };
    }
    return {
      cheaperProvince: originProv.label,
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
      className="border-t border-line pt-7"
    >
      {/* Header (no icon tile, no eyebrow) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
            ¿Cuánto me sale el viaje en nafta?
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Estimá el costo en ruta según tu consumo y compará entre las 4 petroleras.
          </p>
        </div>

        <div className="inline-flex self-start rounded-[4px] border border-line bg-surface-subtle p-0.5 sm:self-auto">
          <button
            type="button"
            onClick={() => setRoundTrip(false)}
            className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              !roundTrip
                ? "bg-obsidian text-surface"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Solo ida
          </button>
          <button
            type="button"
            onClick={() => setRoundTrip(true)}
            className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              roundTrip
                ? "bg-obsidian text-surface"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Ida y vuelta
          </button>
        </div>
      </div>

      {/* Popular Routes Strip */}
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
              className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-accent bg-accent text-surface"
                  : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
              }`}
            >
              {route.label}{" "}
              <span className={isActive ? "text-surface/80" : "text-ink-muted"}>
                ({route.roadKm} km)
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                Origen
              </label>
              <div className="relative">
                <select
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    setCustomKm(null);
                  }}
                  className="h-9 w-full appearance-none rounded-[4px] border border-line-strong bg-surface pl-3 pr-8 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none"
                >
                  {ARGENTINE_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              className="flex h-9 w-9 items-center justify-center self-end rounded-[4px] border border-line-strong bg-surface text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
              title="Invertir origen y destino"
              aria-label="Invertir origen y destino"
            >
              <IconSwap className="h-4 w-4" />
            </button>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                Destino
              </label>
              <div className="relative">
                <select
                  value={destId}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setCustomKm(null);
                  }}
                  className="h-9 w-full appearance-none rounded-[4px] border border-line-strong bg-surface pl-3 pr-8 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none"
                >
                  {ARGENTINE_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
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
                className="h-9 w-full rounded-[4px] border border-line-strong bg-surface px-3 font-mono text-sm font-semibold text-ink focus:border-obsidian focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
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
                className="h-9 w-full rounded-[4px] border border-line-strong bg-surface px-3 font-mono text-sm font-semibold text-ink focus:border-obsidian focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-ink-secondary">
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
                    className={`rounded-[4px] border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-obsidian bg-obsidian text-surface"
                        : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {v.label}{" "}
                    <span className={active ? "text-surface/75" : "text-ink-muted"}>
                      {v.kmPerLiter} km/L
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {routeTip && (
            <div className="rounded-[4px] border-l-[3px] border-accent bg-accent-soft px-3.5 py-3 text-xs text-ink">
              <p className="font-bold text-accent-dark">
                Tip de ruta: ahorrás cargando en {routeTip.cheaperProvince}
              </p>
              <p className="mt-0.5 leading-relaxed text-ink-secondary">
                {routeTip.text}
              </p>
            </div>
          )}
        </div>

        {/* Right Results Panel */}
        <div className="panel-surface flex flex-col justify-between rounded-md p-4 sm:p-5 lg:col-span-6">
          <div>
            {/* Top KPI Strip */}
            <div className="grid grid-cols-3 divide-x divide-line border-b border-line pb-4">
              <div className="pr-3">
                <p className="text-[11px] font-medium text-ink-muted">Recorrido</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-ink sm:text-lg">
                  {formatNumber(totalKm)}{" "}
                  <span className="text-[11px] font-medium text-ink-muted">km</span>
                </p>
              </div>

              <div className="px-3">
                <p className="text-[11px] font-medium text-ink-muted">Combustible</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-ink sm:text-lg">
                  {unitsNeeded.toFixed(1).replace(".", ",")}{" "}
                  <span className="text-[11px] font-medium text-ink-muted">{unit}</span>
                </p>
              </div>

              <div className="pl-3">
                <p className="text-[11px] font-medium text-ink-muted">Paradas est.</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-ink sm:text-lg">
                  {refuelStops}{" "}
                  <span className="text-[11px] font-medium text-ink-muted">
                    {refuelStops === 1 ? "carga" : "cargas"}
                  </span>
                </p>
              </div>
            </div>

            {/* 4-Brand Trip Cost Table */}
            <div className="mt-2 divide-y divide-line">
              {brandTripCosts.map((item, idx) => {
                const meta = BRANDS[item.brand];
                const isCheapest = idx === 0;
                return (
                  <div
                    key={item.brand}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <BrandLogo brand={item.brand} size="xs" />
                      <div>
                        <p className="text-xs font-bold text-ink">{meta.name}</p>
                        <p className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {formatArs(item.unitPrice)}/{unit}
                          {item.appliesPromo
                            ? ` · -${formatArs(item.discount)} promo`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="font-mono text-sm font-bold text-ink sm:text-base">
                        {formatArs(item.netCost)}
                      </p>
                      {isCheapest ? (
                        <span className="text-[10px] font-bold text-accent">
                          Opción más económica
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-medium text-ink-muted">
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
            <div className="mt-3 flex items-center justify-between gap-2 rounded-[4px] bg-obsidian px-3.5 py-2.5 text-xs text-surface">
              <span className="text-surface/80">
                Ahorro en este viaje ({BRANDS[cheapestTrip.brand].shortName} vs{" "}
                {BRANDS[highestTrip!.brand].shortName})
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-surface">
                {formatArs(tripSpread)}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
