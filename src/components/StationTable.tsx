"use client";

import {
  ArrowDownWideNarrow,
  ChevronDown,
  ExternalLink,
  MapPin,
  Navigation,
  Search,
} from "lucide-react";
import { BRANDS, FUELS, FuelId, StationPriceRow } from "@/lib/fuel-types";
import { formatArs, formatDateTimeAr, formatNumber } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

interface StationTableProps {
  stations: StationPriceRow[];
  totalMatching: number;
  selectedFuel: FuelId;
  overallAvg: number | null;
  searchQuery: string;
  sortBy: "price_asc" | "price_desc" | "distance" | "updated";
  hasLocation: boolean;
  selectedStationId: string | null;
  onSearchChange: (val: string) => void;
  onSortChange: (val: "price_asc" | "price_desc" | "distance" | "updated") => void;
  onSelectStation: (station: StationPriceRow) => void;
}

export function StationTable({
  stations,
  totalMatching,
  selectedFuel,
  overallAvg,
  searchQuery,
  sortBy,
  hasLocation,
  selectedStationId,
  onSearchChange,
  onSortChange,
  onSelectStation,
}: StationTableProps) {
  const unit = selectedFuel === "gnc" ? "m³" : "L";

  return (
    <div className="surface-card flex flex-col overflow-hidden rounded-[22px]">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 border-b border-black/[0.06] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A929E]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar calle, barrio, localidad o estación..."
            className="h-10 w-full rounded-full border border-black/[0.08] bg-[#F8F8F5] pl-10 pr-4 text-xs font-medium text-[#0E1013] placeholder:text-[#8A929E] transition focus:border-[#0E1013] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="relative shrink-0">
          <ArrowDownWideNarrow className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(
                e.target.value as "price_asc" | "price_desc" | "distance" | "updated"
              )
            }
            aria-label="Ordenar estaciones"
            className="h-10 w-full appearance-none rounded-full border border-black/[0.08] bg-[#F8F8F5] pl-8 pr-8 text-xs font-semibold text-[#0E1013] focus:border-[#0E1013] focus:bg-white focus:outline-none sm:w-auto"
          >
            <option value="price_asc">Más baratas primero</option>
            <option value="price_desc">Más caras primero</option>
            <option value="updated">Más recientes</option>
            {hasLocation && <option value="distance">Más cercanas</option>}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7380]" />
        </div>
      </div>

      {/* Results meta strip */}
      <div className="flex items-center justify-between border-b border-black/[0.05] bg-[#FAFAF8] px-4 py-2 text-[11px] text-[#6B7380]">
        <span className="tabular-nums">
          Mostrando{" "}
          <strong className="font-bold text-[#0E1013]">
            {formatNumber(stations.length)}
          </strong>{" "}
          de{" "}
          <strong className="font-bold text-[#0E1013]">
            {formatNumber(totalMatching)}
          </strong>{" "}
          estaciones
        </span>
        <span className="hidden sm:inline">Tocá una fila para ver en el mapa</span>
      </div>

      {/* Station rows */}
      {stations.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F3EF] text-[#8A929E]">
            <MapPin className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#0E1013]">
            Sin estaciones para esta búsqueda
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#6B7380]">
            Probá limpiando el buscador, activando las 4 banderas o ampliando la vigencia.
          </p>
        </div>
      ) : (
        <div className="max-h-[540px] divide-y divide-black/[0.05] overflow-y-auto lg:max-h-[580px]">
          {stations.map((station) => {
            const meta = BRANDS[station.brand];
            const isSelected = selectedStationId === station.stationId;
            const diffFromAvg =
              overallAvg !== null ? Math.round(station.price - overallAvg) : null;
            const mapsUrl =
              station.lat !== null && station.lng !== null
                ? `https://www.google.com/maps/search/?api=1&query=${station.lat},${station.lng}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${meta.name} ${station.address} ${station.locality} ${station.provinceLabel} Argentina`
                  )}`;

            return (
              <div
                key={`${station.stationId}-${station.brand}`}
                onClick={() => onSelectStation(station)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectStation(station);
                  }
                }}
                className={`group flex cursor-pointer flex-col gap-3 px-4 py-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  isSelected
                    ? "bg-[#EFF5FD] ring-1 ring-inset ring-[#0052A5]/25"
                    : "hover:bg-[#FAF9F6]"
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <BrandLogo brand={station.brand} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{
                          backgroundColor: meta.accentSoft,
                          color: meta.badgeText,
                        }}
                      >
                        {meta.shortName}
                      </span>
                      <p className="truncate text-sm font-bold tracking-[-0.01em] text-[#0E1013]">
                        {station.address || station.stationName}
                      </p>
                      {station.distanceKm !== null && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold tabular-nums text-sky-700">
                          <Navigation className="h-2.5 w-2.5" />
                          {station.distanceKm} km
                        </span>
                      )}
                      {station.isStale && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                          Desactualizada
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 truncate text-xs text-[#6B7380]">
                      {station.locality}, {station.provinceLabel}
                      {station.stationName && station.address
                        ? ` · ${station.stationName}`
                        : ""}
                    </p>

                    {/* Other fuel prices at this station */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {FUELS.filter(
                        (f) => f.id !== selectedFuel && station.otherPrices[f.id] != null
                      ).map((f) => (
                        <span
                          key={f.id}
                          className="rounded-md bg-[#F3F3EF] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#4E5663]"
                        >
                          {f.shortLabel} {formatArs(station.otherPrices[f.id])}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Price + Maps CTA */}
                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-black/[0.04] pt-2.5 sm:flex-col sm:items-end sm:gap-1.5 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="flex items-baseline gap-1 sm:justify-end">
                      <span className="font-mono text-xl font-extrabold tracking-tight tabular-nums text-[#0E1013]">
                        {formatArs(station.price)}
                      </span>
                      <span className="text-[11px] font-semibold text-[#7A828F]">
                        /{unit}
                      </span>
                    </div>
                    {diffFromAvg !== null && (
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          diffFromAvg < 0
                            ? "text-emerald-700"
                            : diffFromAvg > 0
                            ? "text-rose-600"
                            : "text-[#6B7380]"
                        }`}
                      >
                        {diffFromAvg === 0
                          ? "En promedio"
                          : diffFromAvg < 0
                          ? `${formatArs(diffFromAvg)} vs prom.`
                          : `+${formatArs(diffFromAvg)} vs prom.`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium tabular-nums text-[#8A929E]">
                      {formatDateTimeAr(station.updatedAt)}
                    </span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex h-7 items-center gap-1 rounded-full border border-black/[0.1] bg-white px-2.5 text-[11px] font-bold text-[#0E1013] transition hover:border-[#0E1013] hover:bg-[#0E1013] hover:text-white"
                      title="Abrir indicaciones en Google Maps"
                    >
                      Ir
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
