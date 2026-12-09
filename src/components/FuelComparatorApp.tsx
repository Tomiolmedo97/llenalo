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
import { FooterFaq } from "./FooterFaq";

const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => (
    <div className="panel-surface flex h-[540px] items-center justify-center text-sm font-medium text-ink-muted lg:h-[620px]">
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
  const tripRef = useRef<HTMLDivElement | null>(null);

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
    <div className="min-h-screen bg-paper text-ink">
      {/* Top Dark Charcoal Status Bar (inspired by testmuai.com announcement bar) */}
      <div className="border-b border-obsidian-border bg-obsidian text-ink-on-dark">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-2 font-mono text-[11px] sm:px-6">
          <div className="flex items-center gap-2 text-ink-on-dark">
            <span className="h-1.5 w-1.5 rounded-[1px] bg-signal" />
            <span>
              Secretaría de Energía · {formatNumber(data.source.totalStationsLoaded)} estaciones en 24 provincias
            </span>
          </div>
          <div className="hidden items-center gap-3 text-ink-on-dark-secondary sm:flex tabular-nums">
            <span suppressHydrationWarning>
              Sync {formatDateTimeAr(data.source.fetchedAt)} · {minsLeft}:{secsLeft}
            </span>
            <span className="text-accent-darkmode font-bold uppercase">
              {data.source.mode === "live" ? "en vivo" : "oficial"}
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Sticky Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 border-x border-line px-4 py-3 sm:px-6 lg:px-8">
          <LlenaloLogo size="md" showWordmark />

          <div className="flex items-center gap-2">
            {/* Quick Province Selector */}
            <div className="relative hidden md:block">
              <IconPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-signal" />
              <select
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value)}
                aria-label="Cambio rápido de provincia"
                className="h-9 appearance-none rounded-[4px] border border-line-strong bg-surface pl-7 pr-8 text-xs font-medium text-ink transition-colors hover:border-obsidian focus:border-obsidian focus:outline-none"
              >
                <option value="ALL">Todo el país (24 prov.)</option>
                {data.availableProvinces.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-3 text-xs font-medium transition-colors ${
                userLocation
                  ? "border-cobalt bg-cobalt-soft text-cobalt"
                  : "border-line-strong bg-surface text-ink hover:border-obsidian hover:bg-surface-hover"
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
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-obsidian bg-obsidian px-3.5 text-xs font-medium text-surface transition-colors hover:bg-obsidian-raised disabled:opacity-60"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isLoading ? "Actualizando..." : "Actualizar"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Upper Architectural Blueprint Frame (persistent 1px vertical rails) */}
        <div className="mx-auto max-w-[1280px] border-x border-line">
          {/* Hero Fold + Elevated Live Console */}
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
            onJumpToExplorer={() =>
              explorerRef.current?.scrollIntoView({ behavior: "smooth" })
            }
            onJumpToTrip={() =>
              tripRef.current?.scrollIntoView({ behavior: "smooth" })
            }
          />

          {/* Clean White Hairline Filter Console */}
          <section
            aria-label="Filtros de provincia y combustible"
            className="border-t border-line bg-surface px-5 py-6 sm:px-8 lg:px-10"
          >
            {/* Tier 1: Province & Locality Filter */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Provincia
                </span>

                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={province}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    aria-label="Elegir provincia"
                    className="h-9 w-full min-w-[230px] appearance-none rounded-[4px] border border-line-strong bg-paper pl-3 pr-8 text-xs font-medium text-ink transition-colors hover:border-obsidian focus:border-obsidian focus:bg-surface focus:outline-none sm:w-auto"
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
                      className="h-9 w-full max-w-[230px] appearance-none rounded-[4px] border border-line-strong bg-paper pl-3 pr-8 text-xs font-medium text-ink focus:border-obsidian focus:bg-surface focus:outline-none"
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
                    className="inline-flex h-9 items-center rounded-[4px] border border-line-strong bg-paper px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-obsidian hover:text-ink"
                  >
                    × Ver país
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAllProvinces((v) => !v)}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[6px] border px-3.5 text-xs font-medium transition-colors ${
                  showAllProvinces
                    ? "border-obsidian bg-obsidian text-surface"
                    : "border-line-strong bg-surface text-ink hover:border-obsidian hover:bg-surface-hover"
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
            <div className="no-scrollbar -mx-1 mt-3.5 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
              {QUICK_PROVINCES.map((qp) => {
                const active = province === qp.key;
                return (
                  <button
                    key={qp.key}
                    type="button"
                    onClick={() => handleProvinceChange(qp.key)}
                    className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-obsidian bg-obsidian text-surface"
                        : "border-line bg-paper text-ink-secondary hover:border-obsidian hover:text-ink"
                    }`}
                  >
                    {qp.label}
                  </button>
                );
              })}
            </div>

            {/* Expandable 24-Province Price Matrix (sharp 0px Swiss grid) */}
            {showAllProvinces && (
              <div className="mt-4 border border-line bg-paper p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    Precio promedio de {currentFuelMeta.label} por provincia
                  </p>
                  <span className="font-mono text-[11px] text-ink-muted">
                    Tocá cualquier provincia para filtrar
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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
                        className={`flex flex-col items-start justify-between p-2.5 text-left transition-colors ${
                          active
                            ? "bg-obsidian text-ink-on-dark"
                            : "bg-surface text-ink hover:bg-surface-hover"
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
                            className={`font-mono text-[10px] ${
                              active ? "text-ink-on-dark-secondary" : "text-ink-muted"
                            }`}
                          >
                            {p.count}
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
                      className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-signal bg-signal text-surface"
                          : "border-line bg-paper text-ink-secondary hover:border-obsidian hover:text-ink"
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
                            : "border-line bg-paper text-ink-muted hover:border-obsidian hover:text-ink"
                        }`}
                        style={active ? { backgroundColor: meta.accent } : undefined}
                      >
                        <span
                          className={`h-2 w-2 rounded-[1px] ${
                            active ? "bg-surface/90" : ""
                          }`}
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
                    className="h-8 appearance-none rounded-[4px] border border-line-strong bg-paper pl-2.5 pr-7 text-xs font-medium text-ink focus:border-obsidian focus:bg-surface focus:outline-none"
                  >
                    <option value="90d">Vigencia: 90 días</option>
                    <option value="30d">Vigencia: 30 días</option>
                    <option value="all">Todas (incl. viejas)</option>
                  </select>
                  <IconChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                </div>

                <div className="inline-flex h-8 items-center rounded-[4px] border border-line bg-paper p-0.5">
                  <button
                    type="button"
                    onClick={() => setSchedule("Diurno")}
                    className={`h-6.5 rounded-[3px] px-2.5 text-xs font-medium transition-colors ${
                      schedule === "Diurno"
                        ? "bg-obsidian text-surface"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Diurno
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchedule("Nocturno")}
                    className={`h-6.5 rounded-[3px] px-2.5 text-xs font-medium transition-colors ${
                      schedule === "Nocturno"
                        ? "bg-obsidian text-surface"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Nocturno
                  </button>
                </div>
              </div>
            </div>

            {locationNotice && (
              <div className="mt-3 rounded-[4px] border border-cobalt-line bg-cobalt-soft px-3 py-2 text-xs font-medium text-cobalt">
                {locationNotice}
              </div>
            )}

            {errorMsg && (
              <div className="mt-3 rounded-[4px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                {errorMsg}
              </div>
            )}
          </section>

          {/* 4-Brand Comparison Swiss Ledger Grid */}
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
        </div>

        {/* Full-Width High-Contrast #121212 Dark Interlude: Market Spread & Tank Calculator */}
        <TankCalculator
          summaries={data.brandSummaries}
          selectedFuel={fuel}
          liters={tankLiters}
          onLitersChange={setTankLiters}
          activePromo={activePromo}
          selectedDay={selectedDay}
        />

        {/* Lower Architectural Blueprint Frame (Trip Planner, Historical Chart, Station Explorer) */}
        <div className="mx-auto max-w-[1280px] border-x border-line">
          <div ref={tripRef}>
            <TripPlanner
              selectedFuel={fuel}
              summaries={data.brandSummaries}
              availableProvinces={data.availableProvinces}
              activePromo={activePromo}
              selectedDay={selectedDay}
            />
          </div>

          <HistoricalPriceChart selectedFuel={fuel} />

          {/* Responsive Station Explorer */}
          <section
            ref={explorerRef}
            className="border-t border-line px-5 py-10 sm:px-8 lg:px-10"
            aria-label="Explorador de estaciones"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[36px] sm:leading-[44px]">
                  Estaciones y mapa · {locationLabel}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Buscá por dirección, barrio o localidad y compará todos los surtidores cercanos.
                </p>
              </div>

              {/* Mobile View Switcher */}
              <div className="inline-flex items-center rounded-[4px] border border-line bg-surface p-0.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileTab("list")}
                  className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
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
        </div>
      </main>

      {/* Signature testmuai #121212 Dark Footer with FAQ & Subtle Architectural Wordmark */}
      <footer className="border-t border-obsidian-border bg-obsidian text-ink-on-dark">
        <div className="mx-auto max-w-[1280px] border-x border-obsidian-border px-5 py-12 sm:px-8 lg:px-10">
          <FooterFaq />

          <div className="mt-10 flex flex-col justify-between gap-6 border-b border-obsidian-border pb-8 md:flex-row md:items-end">
            <div className="space-y-3">
              <LlenaloLogo size="md" showWordmark showDomain tone="dark" />
              <p className="max-w-md text-xs leading-relaxed text-ink-on-dark-secondary">
                Comparador independiente de precios en surtidor en Argentina. Datos oficiales de la{" "}
                <strong className="font-medium text-ink-on-dark">
                  {data.source.name}
                </strong>{" "}
                ({data.source.resolution}).
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 font-mono text-xs text-ink-on-dark-secondary md:items-end">
              <a
                href="https://datos.energia.gob.ar/dataset/precios-en-surtidor"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-on-dark underline decoration-obsidian-border-strong underline-offset-4 transition-colors hover:text-signal-darkmode hover:decoration-signal-darkmode"
              >
                datos.energia.gob.ar ↗
              </a>
              <span className="tabular-nums text-[11px]">
                {formatNumber(data.source.totalStationsLoaded)} estaciones · Dataset{" "}
                {formatDateTimeAr(
                  data.source.datasetUpdatedAt ?? data.source.fetchedAt
                )}
              </span>
            </div>
          </div>

          <div
            className="mt-6 flex items-baseline justify-between overflow-hidden select-none"
            aria-hidden="true"
          >
            <span className="text-[48px] font-medium leading-none tracking-[-0.045em] text-obsidian-watermark sm:text-[84px] lg:text-[112px]">
              Llenalo.
            </span>
            <span className="hidden font-mono text-xs text-ink-on-dark-muted sm:inline">
              AR · 24 JURISDICCIONES
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
