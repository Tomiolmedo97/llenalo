"use client";

import { BRANDS, FUELS, FuelId, StationPriceRow } from "@/lib/fuel-types";
import { formatArs, formatDateTimeAr, formatNumber } from "@/lib/format";
import { IconChevronDown, IconSearch } from "./Icons";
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
    <div className="panel-surface flex flex-col overflow-hidden rounded-md">
      {/* Toolbar (only 2 minimal custom SVG icons total, zero per-row icons) */}
      <div className="flex flex-col gap-2.5 border-b border-line p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar calle, barrio, localidad o estación..."
            className="h-9 w-full rounded-[4px] border border-line-strong bg-paper pl-9 pr-3 text-xs font-medium text-ink placeholder:text-ink-muted focus:border-obsidian focus:bg-surface focus:outline-none sm:text-sm"
          />
        </div>

        <div className="relative shrink-0">
          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(
                e.target.value as "price_asc" | "price_desc" | "distance" | "updated"
              )
            }
            aria-label="Ordenar estaciones"
            className="h-9 w-full appearance-none rounded-[4px] border border-line-strong bg-paper pl-3 pr-8 text-xs font-semibold text-ink focus:border-obsidian focus:bg-surface focus:outline-none sm:w-auto"
          >
            <option value="price_asc">Más baratas primero</option>
            <option value="price_desc">Más caras primero</option>
            <option value="updated">Más recientes</option>
            {hasLocation && <option value="distance">Más cercanas</option>}
          </select>
          <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      {/* Results meta strip */}
      <div className="flex items-center justify-between border-b border-line bg-surface-subtle/60 px-4 py-2 text-[11px] text-ink-secondary">
        <span className="tabular-nums">
          Mostrando{" "}
          <strong className="font-bold text-ink">
            {formatNumber(stations.length)}
          </strong>{" "}
          de{" "}
          <strong className="font-bold text-ink">
            {formatNumber(totalMatching)}
          </strong>{" "}
          estaciones
        </span>
        <span className="hidden sm:inline">Tocá una fila para ver en el mapa</span>
      </div>

      {/* Station rows */}
      {stations.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-display text-base font-bold text-ink">
            Sin estaciones para esta búsqueda
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Probá limpiando el buscador, activando las 4 banderas o ampliando la vigencia.
          </p>
        </div>
      ) : (
        <div className="max-h-[540px] divide-y divide-line overflow-y-auto lg:max-h-[580px]">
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
                className={`flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isSelected
                    ? "bg-info-soft"
                    : "hover:bg-paper/75"
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <BrandLogo brand={station.brand} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-[2px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{
                          backgroundColor: meta.accentSoft,
                          color: meta.badgeText,
                        }}
                      >
                        {meta.shortName}
                      </span>
                      <p className="truncate text-sm font-bold text-ink">
                        {station.address || station.stationName}
                      </p>
                      {station.distanceKm !== null && (
                        <span className="rounded-[2px] bg-info-soft px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-info">
                          {station.distanceKm} km
                        </span>
                      )}
                      {station.isStale && (
                        <span className="rounded-[2px] border border-warn-line bg-warn-soft px-1.5 py-0.5 text-[10px] font-semibold text-warn">
                          Desactualizada
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {station.locality}, {station.provinceLabel}
                      {station.stationName && station.address
                        ? ` · ${station.stationName}`
                        : ""}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {FUELS.filter(
                        (f) => f.id !== selectedFuel && station.otherPrices[f.id] != null
                      ).map((f) => (
                        <span
                          key={f.id}
                          className="rounded-[2px] bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-ink-secondary"
                        >
                          {f.shortLabel} {formatArs(station.otherPrices[f.id])}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Price + Maps link (clean typographic arrow, zero Lucide SVG per row) */}
                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line pt-2.5 sm:flex-col sm:items-end sm:gap-1.5 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="flex items-baseline gap-1 sm:justify-end">
                      <span className="font-mono text-lg font-bold tracking-tight tabular-nums text-ink">
                        {formatArs(station.price)}
                      </span>
                      <span className="text-[11px] font-medium text-ink-muted">
                        /{unit}
                      </span>
                    </div>
                    {diffFromAvg !== null && (
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          diffFromAvg < 0
                            ? "text-accent"
                            : diffFromAvg > 0
                            ? "text-danger"
                            : "text-ink-muted"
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
                    <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                      {formatDateTimeAr(station.updatedAt)}
                    </span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex h-7 items-center rounded-[3px] border border-line-strong bg-surface px-2 text-[11px] font-bold text-ink transition-colors hover:border-obsidian hover:bg-obsidian hover:text-surface"
                      title="Abrir indicaciones en Google Maps"
                    >
                      Ir ↗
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
