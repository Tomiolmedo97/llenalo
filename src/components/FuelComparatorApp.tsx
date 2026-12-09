"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  BRAND_ORDER,
  BRANDS,
  BrandId,
  ComparisonApiResponse,
  FreshnessMode,
  FUELS,
  FuelId,
  ScheduleType,
  StationPriceRow,
} from "@/lib/fuel-types";
import { formatArs, formatDateTimeAr, formatNumber } from "@/lib/format";
import { DayOfWeek, PAYMENT_PROMOS } from "@/lib/promos";
import {
  IconChevronDown,
  IconChevronUp,
  IconLocate,
  IconPin,
  IconRefresh,
} from "./Icons";
import { LlenaloLogo } from "./LlenaloLogo";
import { HeroSpotlight } from "./HeroSpotlight";
import { PaymentSelector } from "./PaymentSelector";
import { BrandComparisonCards } from "./BrandComparisonCards";
import { TankCalculator } from "./TankCalculator";
import { TripPlanner } from "./TripPlanner";
import { HistoricalPriceChart } from "./HistoricalPriceChart";
import { StationTable } from "./StationTable";

const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => (
    <div className="panel-surface flex h-[540px] items-center justify-center rounded-md text-sm font-medium text-ink-muted lg:h-[620px]">
      Cargando mapa interactivo...
    </div>
  ),
});

interface FuelComparatorAppProps {
  initialData: ComparisonApiResponse;
}

const QUICK_PROVINCES = [
  { key: "ALL", label: "Todo el país" },
  { key: "CAPITAL FEDERAL", label: "CABA" },
  { key: "BUENOS AIRES", label: "Buenos Aires" },
  { key: "CORDOBA", label: "Córdoba" },
  { key: "SANTA FE", label: "Santa Fe" },
  { key: "MENDOZA", label: "Mendoza" },
  { key: "ENTRE RIOS", label: "Entre Ríos" },
  { key: "TUCUMAN", label: "Tucumán" },
];

const AUTO_REFRESH_SECONDS = 300; // 5 minutes

export function FuelComparatorApp({ initialData }: FuelComparatorAppProps) {
  const [data, setData] = useState<ComparisonApiResponse>(initialData);
  const [fuel, setFuel] = useState<FuelId>(initialData.filters.fuel);
  const [province, setProvince] = useState<string>(initialData.filters.province);
  const [locality, setLocality] = useState<string>(initialData.filters.locality);
  const [schedule, setSchedule] = useState<ScheduleType>(
    initialData.filters.schedule
  );
  const [freshness, setFreshness] = useState<FreshnessMode>(
    initialData.filters.freshness
  );
  const [brands, setBrands] = useState<BrandId[]>(initialData.filters.brands);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<
    "price_asc" | "price_desc" | "distance" | "updated"
  >("price_asc");
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [showAllProvinces, setShowAllProvinces] = useState<boolean>(false);
  const [selectedPromoId, setSelectedPromoId] = useState<string>("none");
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(3);
  const [tankLiters, setTankLiters] = useState<number>(50);
  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");
  const [mobileTab, setMobileTab] = useState<"list" | "map">("list");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsToRefresh, setSecondsToRefresh] = useState<number>(
    AUTO_REFRESH_SECONDS
  );

  const isFirstRender = useRef(true);
  const explorerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedDay(new Date().getDay() as DayOfWeek);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 260);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const fetchComparison = useCallback(
    async (options?: { forceRefresh?: boolean }) => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        params.set("fuel", fuel);
        params.set("province", province);
        params.set("locality", locality);
        params.set("schedule", schedule);
        params.set("freshness", freshness);
        params.set("brands", brands.join(","));
        params.set("sort", sortBy);
        params.set("limit", "150");
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (userLocation) {
          params.set("lat", String(userLocation.lat));
          params.set("lng", String(userLocation.lng));
        }
        if (options?.forceRefresh) {
          params.set("refresh", "1");
        }

        const res = await fetch(`/api/precios?${params.toString()}`, {
          cache: "no-store",
        });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error || "No se pudo actualizar los precios");
        }
        setData(payload as ComparisonApiResponse);
        setSecondsToRefresh(AUTO_REFRESH_SECONDS);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Error de conexión al consultar precios."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      fuel,
      province,
      locality,
      schedule,
      freshness,
      brands,
      sortBy,
      debouncedQuery,
      userLocation,
    ]
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchComparison();
  }, [fetchComparison]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsToRefresh((prev) => {
        if (prev <= 1) {
          fetchComparison({ forceRefresh: true });
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchComparison]);

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince);
    setLocality("ALL");
    setSelectedStationId(null);
    setLocationNotice(null);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextProvince === "ALL") {
        url.searchParams.delete("provincia");
      } else {
        url.searchParams.set("provincia", nextProvince);
      }
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleToggleBrand = (brand: BrandId) => {
    setBrands((prev) => {
      if (prev.includes(brand)) {
        if (prev.length === 1) return [...BRAND_ORDER];
        return prev.filter((b) => b !== brand);
      }
      return [...prev, brand];
    });
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationNotice("Tu navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setProvince("ALL");
        setLocality("ALL");
        setSortBy("distance");
        setLocating(false);
        setLocationNotice("Ordenado por estaciones más cercanas a tu ubicación.");
      },
      () => {
        setLocating(false);
        setLocationNotice("No pudimos acceder a tu ubicación. Verificá los permisos.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleFocusStation = (stationId: string) => {
    setSelectedStationId(stationId);
    setMobileTab("map");
    if (viewMode === "list") {
      setViewMode("split");
    }
    explorerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectStationRow = (station: StationPriceRow) => {
    setSelectedStationId(station.stationId);
  };

  const currentFuelMeta = FUELS.find((f) => f.id === fuel) ?? FUELS[0];
  const activePromo =
    PAYMENT_PROMOS.find((p) => p.id === selectedPromoId) ?? PAYMENT_PROMOS[0];
  const selectedProvinceMeta = data.availableProvinces.find(
    (p) => p.key === province
  );
  const locationLabel =
    province === "ALL"
      ? "Argentina"
      : `${selectedProvinceMeta?.label ?? province}${
          locality !== "ALL" ? ` · ${locality}` : ""
        }`;

  const minsLeft = Math.floor(secondsToRefresh / 60);
  const secsLeft = String(secondsToRefresh % 60).padStart(2, "0");

  return (
    <div className="min-h-screen pb-16">
      {/* Crisp Editorial Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Llenalo Logo + Calm Static Status Dot */}
          <div className="flex items-center gap-3">
            <LlenaloLogo size="md" showWordmark />
            <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-accent-line bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {data.source.mode === "live" ? "En vivo" : "Oficial"}
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <div className="relative hidden md:block">
              <IconPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-accent" />
              <select
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value)}
                aria-label="Cambio rápido de provincia"
                className="h-8 appearance-none rounded-[4px] border border-line-strong bg-surface pl-7 pr-7 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none"
              >
                <option value="ALL">Todo el país (24 prov.)</option>
                {data.availableProvinces.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <IconChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            </div>

            <div className="hidden items-center gap-1.5 px-2 font-mono text-[11px] text-ink-muted xl:flex">
              <span className="tabular-nums" suppressHydrationWarning>
                Sync {formatDateTimeAr(data.source.fetchedAt)} · {minsLeft}:{secsLeft}
              </span>
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                userLocation
                  ? "border-info-line bg-info-soft text-info"
                  : "border-line-strong bg-surface text-ink hover:bg-surface-subtle"
              }`}
              title="Ordenar por estaciones cercanas a tu ubicación"
            >
              <IconLocate className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {userLocation ? "Ubicación activa" : "Cerca mío"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fetchComparison({ forceRefresh: true })}
              disabled={isLoading}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-obsidian px-3 text-xs font-semibold text-surface transition-colors hover:bg-obsidian-raised disabled:opacity-60"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isLoading ? "Actualizando..." : "Actualizar"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 pt-6 sm:space-y-10 sm:px-6 sm:pt-8">
        {/* Editorial Hero + Obsidian Spotlight */}
        <HeroSpotlight
          fuelMeta={currentFuelMeta}
          selectedFuel={fuel}
          locationLabel={locationLabel}
          schedule={schedule}
          matchingStations={data.marketStats.matchingStations}
          excludedStaleCount={data.marketStats.excludedStaleCount}
          brandSummaries={data.brandSummaries}
          spreadPerLiter={data.marketStats.spreadPerLiter}
          spreadPer50L={data.marketStats.spreadPer50L}
        />

        {/* Flat Architectural Filter Bar (unboxed hairline division, crisp controls) */}
        <section
          aria-label="Filtros de provincia y combustible"
          className="border-b border-line pb-6"
        >
          {/* Tier 1: Province & Locality Filter */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-ink">Provincia</span>

              <div className="relative flex-1 sm:flex-none">
                <select
                  value={province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  aria-label="Elegir provincia"
                  className="h-9 w-full min-w-[230px] appearance-none rounded-[4px] border border-line-strong bg-surface pl-3 pr-8 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none sm:w-auto"
                >
                  <option value="ALL">Todas las provincias (Argentina)</option>
                  {data.availableProvinces.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                      {p.avgPrice !== null ? ` — ${formatArs(p.avgPrice)}` : ""} (
                      {formatNumber(p.count)})
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              </div>

              {province !== "ALL" && data.availableLocalities.length > 0 && (
                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={locality}
                    onChange={(e) => {
                      setLocality(e.target.value);
                      setSelectedStationId(null);
                    }}
                    aria-label="Seleccionar localidad"
                    className="h-9 w-full max-w-[230px] appearance-none rounded-[4px] border border-line-strong bg-surface pl-3 pr-8 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none"
                  >
                    <option value="ALL">Todas las localidades</option>
                    {data.availableLocalities.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name} ({loc.count})
                      </option>
                    ))}
                  </select>
                  <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                </div>
              )}

              {province !== "ALL" && (
                <button
                  type="button"
                  onClick={() => handleProvinceChange("ALL")}
                  className="inline-flex h-8 items-center rounded-[4px] border border-line bg-surface-subtle px-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  × Ver país
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAllProvinces((v) => !v)}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[4px] border px-3.5 text-xs font-semibold transition-colors ${
                showAllProvinces
                  ? "border-obsidian bg-obsidian text-surface"
                  : "border-line-strong bg-surface text-ink hover:bg-surface-subtle"
              }`}
            >
              <span>Comparar las 24 provincias</span>
              {showAllProvinces ? (
                <IconChevronUp className="h-3.5 w-3.5" />
              ) : (
                <IconChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Quick Province Strip */}
          <div className="no-scrollbar -mx-1 mt-3 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
            {QUICK_PROVINCES.map((qp) => {
              const active = province === qp.key;
              return (
                <button
                  key={qp.key}
                  type="button"
                  onClick={() => handleProvinceChange(qp.key)}
                  className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-obsidian bg-obsidian text-surface"
                      : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {qp.label}
                </button>
              );
            })}
          </div>

          {/* Expandable 24-Province Price Matrix */}
          {showAllProvinces && (
            <div className="mt-4 rounded-md border border-line bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink">
                  Precio promedio de {currentFuelMeta.label} por provincia
                </p>
                <span className="text-xs text-ink-muted">
                  Seleccioná una provincia para filtrar el tablero
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {data.availableProvinces.map((p) => {
                  const active = province === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        handleProvinceChange(p.key);
                        setShowAllProvinces(false);
                      }}
                      className={`flex flex-col items-start justify-between rounded-[4px] border p-2.5 text-left transition-colors ${
                        active
                          ? "border-obsidian bg-obsidian text-surface"
                          : "border-line bg-paper text-ink hover:border-line-strong hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="line-clamp-1 text-[11px] font-semibold">
                        {p.label}
                      </span>
                      <div className="mt-1.5 flex w-full items-baseline justify-between gap-1 tabular-nums">
                        <span className="font-mono text-xs font-bold">
                          {p.avgPrice !== null ? formatArs(p.avgPrice) : "—"}
                        </span>
                        <span
                          className={`text-[10px] ${
                            active ? "text-surface/65" : "text-ink-muted"
                          }`}
                        >
                          {p.count} est.
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tier 2: Fuel Tabs + Brand Toggles + Freshness & Schedule */}
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 xl:flex-row xl:items-center xl:justify-between">
            <div
              className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 xl:pb-0"
              role="tablist"
              aria-label="Tipo de combustible"
            >
              {FUELS.map((f) => {
                const active = fuel === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFuel(f.id);
                      setSelectedStationId(null);
                    }}
                    className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-accent bg-accent text-surface"
                        : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {BRAND_ORDER.map((b) => {
                  const meta = BRANDS[b];
                  const active = brands.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleToggleBrand(b)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] border px-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-transparent text-surface"
                          : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                      }`}
                      style={active ? { backgroundColor: meta.accent } : undefined}
                    >
                      <span
                        className={`h-2 w-2 rounded-[1px] ${active ? "bg-surface/90" : ""}`}
                        style={!active ? { backgroundColor: meta.accent } : undefined}
                      />
                      {meta.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <select
                  value={freshness}
                  onChange={(e) => {
                    setFreshness(e.target.value as FreshnessMode);
                    setSelectedStationId(null);
                  }}
                  aria-label="Filtro de vigencia de precios"
                  className="h-8 appearance-none rounded-[4px] border border-line-strong bg-surface pl-2.5 pr-7 text-xs font-semibold text-ink focus:border-obsidian focus:outline-none"
                >
                  <option value="90d">Vigencia: 90 días</option>
                  <option value="30d">Vigencia: 30 días</option>
                  <option value="all">Todas (incl. viejas)</option>
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              </div>

              <div className="inline-flex h-8 items-center rounded-[4px] border border-line bg-surface-subtle p-0.5">
                <button
                  type="button"
                  onClick={() => setSchedule("Diurno")}
                  className={`h-6.5 rounded-[3px] px-2.5 text-xs font-semibold transition-colors ${
                    schedule === "Diurno"
                      ? "bg-surface text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Diurno
                </button>
                <button
                  type="button"
                  onClick={() => setSchedule("Nocturno")}
                  className={`h-6.5 rounded-[3px] px-2.5 text-xs font-semibold transition-colors ${
                    schedule === "Nocturno"
                      ? "bg-surface text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Nocturno
                </button>
              </div>
            </div>
          </div>

          {locationNotice && (
            <div className="mt-3 rounded-[4px] border border-info-line bg-info-soft px-3 py-2 text-xs font-medium text-info">
              {locationNotice}
            </div>
          )}

          {errorMsg && (
            <div className="mt-3 rounded-[4px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
              {errorMsg}
            </div>
          )}
        </section>

        {/* 4-Brand Comparison Cards */}
        <BrandComparisonCards
          summaries={data.brandSummaries}
          selectedFuel={fuel}
          activeBrands={brands}
          overallMin={data.marketStats.overallMin}
          overallMax={data.marketStats.overallMax}
          onToggleBrand={handleToggleBrand}
          onFocusStation={handleFocusStation}
        />

        {/* Payment & Promo Selector ("¿Con qué pagás hoy?") */}
        <PaymentSelector
          selectedPromoId={selectedPromoId}
          selectedDay={selectedDay}
          liters={fuel === "gnc" ? Math.min(tankLiters, 32) : tankLiters}
          selectedFuel={fuel}
          summaries={data.brandSummaries}
          onSelectPromo={setSelectedPromoId}
          onSelectDay={setSelectedDay}
        />

        {/* Market Spread + Obsidian Tank Calculator */}
        <TankCalculator
          summaries={data.brandSummaries}
          selectedFuel={fuel}
          liters={tankLiters}
          onLitersChange={setTankLiters}
          activePromo={activePromo}
          selectedDay={selectedDay}
        />

        {/* Interactive Argentina Trip Cost Planner */}
        <TripPlanner
          selectedFuel={fuel}
          summaries={data.brandSummaries}
          availableProvinces={data.availableProvinces}
          activePromo={activePromo}
          selectedDay={selectedDay}
        />

        {/* Official Secretaría de Energía Historical Price Evolution Chart */}
        <HistoricalPriceChart selectedFuel={fuel} />

        {/* Responsive Station Explorer */}
        <section
          ref={explorerRef}
          className="space-y-4 border-t border-line pt-8"
          aria-label="Explorador de estaciones"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
                Estaciones y mapa · {locationLabel}
              </h2>
            </div>

            {/* Mobile/Tablet View Switcher */}
            <div className="inline-flex items-center rounded-[4px] border border-line bg-surface p-0.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTab("list")}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mobileTab === "list"
                    ? "bg-obsidian text-surface"
                    : "text-ink-secondary"
                }`}
              >
                Lista ({data.stations.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileTab("map")}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mobileTab === "map"
                    ? "bg-obsidian text-surface"
                    : "text-ink-secondary"
                }`}
              >
                Mapa
              </button>
            </div>

            {/* Desktop View Switcher */}
            <div className="hidden items-center rounded-[4px] border border-line bg-surface p-0.5 lg:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "split"
                    ? "bg-obsidian text-surface"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Combinada
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "list"
                    ? "bg-obsidian text-surface"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Lista
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "map"
                    ? "bg-obsidian text-surface"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Mapa
              </button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-5 ${
              viewMode === "split" ? "lg:grid-cols-12" : ""
            }`}
          >
            <div
              className={`${
                mobileTab === "list" ? "block" : "hidden"
              } ${
                viewMode === "split"
                  ? "lg:col-span-6 lg:block"
                  : viewMode === "list"
                  ? "lg:block"
                  : "lg:hidden"
              }`}
            >
              <StationTable
                stations={data.stations}
                totalMatching={data.marketStats.matchingStations}
                selectedFuel={fuel}
                overallAvg={data.marketStats.overallAvg}
                searchQuery={searchQuery}
                sortBy={sortBy}
                hasLocation={userLocation !== null}
                selectedStationId={selectedStationId}
                onSearchChange={setSearchQuery}
                onSortChange={setSortBy}
                onSelectStation={(st) => {
                  handleSelectStationRow(st);
                  setMobileTab("map");
                }}
              />
            </div>

            <div
              className={`${
                mobileTab === "map" ? "block" : "hidden"
              } ${
                viewMode === "split"
                  ? "lg:col-span-6 lg:block"
                  : viewMode === "map"
                  ? "lg:block"
                  : "lg:hidden"
              }`}
            >
              <StationMap
                stations={data.mapStations}
                selectedFuel={fuel}
                selectedStationId={selectedStationId}
                userLocation={userLocation}
                onSelectStation={handleSelectStationRow}
              />
            </div>
          </div>
        </section>

        {/* Clean Unboxed Editorial Footer */}
        <footer className="border-t border-line pt-6 text-xs text-ink-muted">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <LlenaloLogo size="sm" showWordmark showDomain />
              <span className="hidden text-line-strong sm:inline">|</span>
              <div>
                <strong className="font-semibold text-ink">Fuente oficial:</strong>{" "}
                {data.source.name} ({data.source.resolution}) ·{" "}
                <a
                  href="https://datos.energia.gob.ar/dataset/precios-en-surtidor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-info underline decoration-info/40 underline-offset-2 hover:decoration-info"
                >
                  datos.energia.gob.ar
                </a>
              </div>
            </div>
            <div className="tabular-nums text-[11px] sm:text-xs">
              {formatNumber(data.source.totalStationsLoaded)} estaciones · Dataset{" "}
              <strong className="font-semibold text-ink">
                {formatDateTimeAr(
                  data.source.datasetUpdatedAt ?? data.source.fetchedAt
                )}
              </strong>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
