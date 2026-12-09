"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Globe2,
  LayoutGrid,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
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
    <div className="surface-card flex h-[540px] items-center justify-center rounded-[22px] text-sm font-medium text-[#6B7380] lg:h-[620px]">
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

  // Set default promo day to user's actual local weekday after hydration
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
      {/* Translucent Precision Top Bar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#F5F5F2]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Llenalo Bespoke Logo + Live Badge */}
          <div className="flex items-center gap-2.5">
            <LlenaloLogo size="md" showWordmark />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-500/20">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              {data.source.mode === "live" ? "En vivo" : "Oficial"}
            </span>
          </div>

          {/* Right Controls + Quick Province Pill */}
          <div className="flex items-center gap-2">
            {/* Sticky Quick Province Selector on desktop/tablet */}
            <div className="relative hidden md:block">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
              <select
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value)}
                aria-label="Cambio rápido de provincia"
                className="h-9 appearance-none rounded-full border border-black/[0.09] bg-white pl-8 pr-8 text-xs font-bold text-[#0E1013] shadow-2xs transition hover:border-black/20 focus:border-[#0E1013] focus:outline-none"
              >
                <option value="ALL">Todo el país (24 prov.)</option>
                {data.availableProvinces.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
            </div>

            <div className="hidden items-center gap-1.5 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[11px] font-medium text-[#575F6B] xl:flex">
              <Clock className="h-3.5 w-3.5 text-[#8A929E]" />
              <span className="tabular-nums" suppressHydrationWarning>
                Sync {formatDateTimeAr(data.source.fetchedAt)} · {minsLeft}:{secsLeft}
              </span>
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition sm:px-3.5 ${
                userLocation
                  ? "border-sky-300 bg-sky-50 text-sky-800"
                  : "border-black/[0.09] bg-white text-[#0E1013] hover:border-black/20 hover:bg-[#FAF9F7]"
              }`}
              title="Ordenar por estaciones cercanas a tu ubicación"
            >
              <LocateFixed className={`h-3.5 w-3.5 ${locating ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">
                {userLocation ? "Ubicación activa" : "Cerca mío"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fetchComparison({ forceRefresh: true })}
              disabled={isLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0E1013] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#23272E] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-5 sm:space-y-8 sm:px-6 sm:pt-7">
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

        {/* Sleek Responsive Command Dock with First-Class Province Filtering */}
        <section
          aria-label="Filtros de provincia y combustible"
          className="surface-card rounded-[24px] p-4 sm:p-5"
        >
          {/* Tier 1: Prominent Province & Locality Filter */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A828F]">
                    Filtrar por provincia
                  </p>
                  <p className="text-xs font-bold text-[#0E1013]">
                    {province === "ALL"
                      ? "Todas las provincias (24)"
                      : selectedProvinceMeta?.label ?? province}
                  </p>
                </div>
              </div>

              {/* Primary 24-Province Select Dropdown with Live Avg Prices */}
              <div className="relative flex-1 sm:flex-none">
                <select
                  value={province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  aria-label="Elegir provincia"
                  className="h-10 w-full min-w-[220px] appearance-none rounded-full border border-black/[0.12] bg-[#F8F8F5] pl-4 pr-9 text-xs font-bold text-[#0E1013] transition hover:border-black/25 focus:border-[#0E1013] focus:bg-white focus:outline-none sm:w-auto"
                >
                  <option value="ALL">
                    Todas las provincias (Argentina)
                  </option>
                  {data.availableProvinces.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                      {p.avgPrice !== null ? ` — ${formatArs(p.avgPrice)}` : ""} ({formatNumber(p.count)})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#575F6B]" />
              </div>

              {/* Dynamic Locality Select when a Province is selected */}
              {province !== "ALL" && data.availableLocalities.length > 0 && (
                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={locality}
                    onChange={(e) => {
                      setLocality(e.target.value);
                      setSelectedStationId(null);
                    }}
                    aria-label="Seleccionar localidad"
                    className="h-10 w-full max-w-[230px] appearance-none rounded-full border border-black/[0.1] bg-white pl-4 pr-8 text-xs font-semibold text-[#0E1013] focus:border-[#0E1013] focus:outline-none"
                  >
                    <option value="ALL">Todas las localidades</option>
                    {data.availableLocalities.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name} ({loc.count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
                </div>
              )}

              {province !== "ALL" && (
                <button
                  type="button"
                  onClick={() => handleProvinceChange("ALL")}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3EF] px-2.5 text-[11px] font-semibold text-[#4E5663] transition hover:bg-[#E5E5DF] hover:text-[#0E1013]"
                  title="Volver a todo el país"
                >
                  <X className="h-3 w-3" />
                  Ver país
                </button>
              )}
            </div>

            {/* Expandable 24-Province Price Matrix Toggle */}
            <button
              type="button"
              onClick={() => setShowAllProvinces((v) => !v)}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition ${
                showAllProvinces
                  ? "border-[#0E1013] bg-[#0E1013] text-white"
                  : "border-black/[0.1] bg-white text-[#0E1013] hover:border-black/25 hover:bg-[#F8F8F5]"
              }`}
            >
              <Globe2 className="h-3.5 w-3.5" />
              <span>Comparar las 24 provincias</span>
              {showAllProvinces ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Quick Province Chips Rail */}
          <div className="no-scrollbar -mx-1 mt-3 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
            {QUICK_PROVINCES.map((qp) => {
              const active = province === qp.key;
              return (
                <button
                  key={qp.key}
                  type="button"
                  onClick={() => handleProvinceChange(qp.key)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0E1013] text-white shadow-2xs"
                      : "bg-[#F4F4F0] text-[#4E5663] hover:bg-[#E8E8E2] hover:text-[#0E1013]"
                  }`}
                >
                  {qp.label}
                </button>
              );
            })}
          </div>

          {/* Expandable 24-Province Price Matrix */}
          {showAllProvinces && (
            <div className="mt-4 rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#575F6B]">
                  Precio promedio de {currentFuelMeta.label} por provincia
                </p>
                <span className="text-[11px] text-[#7A828F]">
                  Tocá cualquier provincia para filtrar el tablero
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
                      className={`flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition ${
                        active
                          ? "border-[#0E1013] bg-[#0E1013] text-white shadow-xs"
                          : "border-black/[0.06] bg-white text-[#0E1013] hover:border-black/20 hover:shadow-2xs"
                      }`}
                    >
                      <span className="line-clamp-1 text-[11px] font-bold">
                        {p.label}
                      </span>
                      <div className="mt-1.5 flex w-full items-baseline justify-between gap-1 tabular-nums">
                        <span
                          className={`font-mono text-xs font-extrabold ${
                            active ? "text-emerald-300" : "text-[#0E1013]"
                          }`}
                        >
                          {p.avgPrice !== null ? formatArs(p.avgPrice) : "—"}
                        </span>
                        <span
                          className={`text-[10px] ${
                            active ? "text-white/65" : "text-[#8A929E]"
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

          {/* Tier 2: Fuel Tabs + Brand Pills + Freshness & Schedule */}
          <div className="mt-4 flex flex-col gap-3 border-t border-black/[0.06] pt-3.5 xl:flex-row xl:items-center xl:justify-between">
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
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-emerald-600 text-white shadow-2xs"
                        : "bg-[#F4F4F0] text-[#4E5663] hover:bg-[#E8E8E2] hover:text-[#0E1013]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Brand filter pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {BRAND_ORDER.map((b) => {
                  const meta = BRANDS[b];
                  const active = brands.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleToggleBrand(b)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold transition ${
                        active
                          ? "border-transparent text-white shadow-2xs"
                          : "border-black/[0.09] bg-white text-[#7A828F] hover:border-black/20 hover:text-[#0E1013]"
                      }`}
                      style={active ? { backgroundColor: meta.accent } : undefined}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${active ? "bg-white/90" : ""}`}
                        style={!active ? { backgroundColor: meta.accent } : undefined}
                      />
                      {meta.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
                <select
                  value={freshness}
                  onChange={(e) => {
                    setFreshness(e.target.value as FreshnessMode);
                    setSelectedStationId(null);
                  }}
                  aria-label="Filtro de vigencia de precios"
                  className="h-8 appearance-none rounded-full border border-black/[0.09] bg-[#F8F8F5] pl-8 pr-7 text-xs font-semibold text-[#0E1013] transition focus:border-[#0E1013] focus:bg-white focus:outline-none"
                >
                  <option value="90d">Vigencia: 90 días</option>
                  <option value="30d">Vigencia: 30 días</option>
                  <option value="all">Todas (incl. viejas)</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
              </div>

              <div className="inline-flex h-8 items-center rounded-full bg-[#F3F3EF] p-0.5">
                <button
                  type="button"
                  onClick={() => setSchedule("Diurno")}
                  className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition ${
                    schedule === "Diurno"
                      ? "bg-white text-[#0E1013] shadow-2xs"
                      : "text-[#6B7380] hover:text-[#0E1013]"
                  }`}
                >
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                  Diurno
                </button>
                <button
                  type="button"
                  onClick={() => setSchedule("Nocturno")}
                  className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition ${
                    schedule === "Nocturno"
                      ? "bg-white text-[#0E1013] shadow-2xs"
                      : "text-[#6B7380] hover:text-[#0E1013]"
                  }`}
                >
                  <Moon className="h-3.5 w-3.5 text-indigo-500" />
                  Nocturno
                </button>
              </div>
            </div>
          </div>

          {locationNotice && (
            <div className="mt-3 rounded-xl bg-sky-50 px-3.5 py-2 text-xs font-medium text-sky-900">
              {locationNotice}
            </div>
          )}

          {errorMsg && (
            <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}
        </section>

        {/* Sculptural 4-Brand Comparison Cards */}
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

        {/* Bento Analytics + Obsidian Tank Calculator (synced with active promo) */}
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

        {/* Responsive Station Explorer: Split on Desktop, Tabs on Mobile */}
        <section
          ref={explorerRef}
          className="space-y-4"
          aria-label="Explorador de estaciones"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B7380]">
                Red de bocas de expendio · {locationLabel}
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.025em] text-[#0E1013] sm:text-xl">
                Estaciones y mapa interactivo
              </h2>
            </div>

            {/* Mobile/Tablet View Switcher (< lg) */}
            <div className="inline-flex items-center rounded-full border border-black/[0.08] bg-white p-1 shadow-2xs lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTab("list")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  mobileTab === "list"
                    ? "bg-[#0E1013] text-white"
                    : "text-[#575F6B]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Lista ({data.stations.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileTab("map")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  mobileTab === "map"
                    ? "bg-[#0E1013] text-white"
                    : "text-[#575F6B]"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Mapa
              </button>
            </div>

            {/* Desktop View Switcher (>= lg) */}
            <div className="hidden items-center rounded-full border border-black/[0.08] bg-white p-1 shadow-2xs lg:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "split"
                    ? "bg-[#0E1013] text-white"
                    : "text-[#575F6B] hover:text-[#0E1013]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Combinada
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "list"
                    ? "bg-[#0E1013] text-white"
                    : "text-[#575F6B] hover:text-[#0E1013]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Lista
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "map"
                    ? "bg-[#0E1013] text-white"
                    : "text-[#575F6B] hover:text-[#0E1013]"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Mapa
              </button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-5 ${
              viewMode === "split" ? "lg:grid-cols-12" : ""
            }`}
          >
            {/* List Column */}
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

            {/* Map Column */}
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

        {/* Editorial Footer with Llenalo Logo */}
        <footer className="rounded-[22px] border border-black/[0.06] bg-white/80 px-5 py-4 text-xs text-[#6B7380] sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <LlenaloLogo size="sm" showWordmark showDomain />
              <span className="hidden text-black/15 sm:inline">|</span>
              <div>
                <strong className="font-semibold text-[#0E1013]">Fuente oficial:</strong>{" "}
                {data.source.name} ({data.source.resolution}) ·{" "}
                <a
                  href="https://datos.energia.gob.ar/dataset/precios-en-surtidor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0052A5] underline decoration-[#0052A5]/35 underline-offset-2 hover:decoration-[#0052A5]"
                >
                  datos.energia.gob.ar
                </a>
              </div>
            </div>
            <div className="tabular-nums text-[11px] sm:text-xs">
              {formatNumber(data.source.totalStationsLoaded)} estaciones · Dataset{" "}
              <strong className="font-semibold text-[#0E1013]">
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
