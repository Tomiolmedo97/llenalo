"use client";

import { useEffect, useRef, useState } from "react";
import type LType from "leaflet";
import { BRANDS, FUELS, FuelId, StationPriceRow } from "@/lib/fuel-types";
import { formatArs, formatDateTimeAr } from "@/lib/format";

interface StationMapProps {
  stations: StationPriceRow[];
  selectedFuel: FuelId;
  selectedStationId: string | null;
  userLocation: { lat: number; lng: number } | null;
  onSelectStation: (station: StationPriceRow) => void;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildPopupHtml(station: StationPriceRow, selectedFuel: FuelId): string {
  const meta = BRANDS[station.brand];
  const unit = selectedFuel === "gnc" ? "m³" : "L";
  const mapsUrl =
    station.lat !== null && station.lng !== null
      ? `https://www.google.com/maps/search/?api=1&query=${station.lat},${station.lng}`
      : "#";

  const otherPricesHtml = FUELS.filter(
    (f) => station.otherPrices[f.id] != null
  )
    .map((f) => {
      const isCurrent = f.id === selectedFuel;
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0;font-size:12px;${
        isCurrent ? "font-weight:700;color:#0E1013;" : "color:#5D6470;"
      }">
        <span>${escapeHtml(f.label)}</span>
        <span style="font-family:monospace;">${escapeHtml(formatArs(station.otherPrices[f.id]))}</span>
      </div>`;
    })
    .join("");

  return `
    <div style="padding:14px 16px;min-width:248px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <span style="display:inline-block;padding:2px 9px;border-radius:9999px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;background:${meta.accentSoft};color:${meta.badgeText};">
          ${escapeHtml(meta.name)}
        </span>
        <span style="font-size:10px;color:#7A828F;">${escapeHtml(formatDateTimeAr(station.updatedAt))}</span>
      </div>
      <div style="font-size:13px;font-weight:700;color:#0E1013;line-height:1.3;">
        ${escapeHtml(station.address || station.stationName)}
      </div>
      <div style="font-size:11px;color:#6B7380;margin-top:2px;">
        ${escapeHtml(station.locality)}, ${escapeHtml(station.provinceLabel)}
      </div>
      <div style="margin:10px 0 8px;padding:9px 11px;border-radius:12px;background:#F5F5F2;display:flex;align-items:baseline;justify-content:space-between;">
        <span style="font-size:11px;font-weight:600;color:#575F6B;">${escapeHtml(meta.productNames[selectedFuel])}</span>
        <span style="font-size:18px;font-weight:800;font-family:monospace;color:#0E1013;">${escapeHtml(formatArs(station.price))}<span style="font-size:11px;font-weight:600;color:#7A828F;">/${unit}</span></span>
      </div>
      <div style="border-top:1px solid #EFEFEB;padding-top:6px;">
        ${otherPricesHtml}
      </div>
      <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="margin-top:11px;display:block;text-align:center;padding:8px 12px;border-radius:9999px;background:#0E1013;color:#ffffff;font-size:12px;font-weight:600;text-decoration:none;">
        Cómo llegar en Google Maps ↗
      </a>
    </div>
  `;
}

export default function StationMap({
  stations,
  selectedFuel,
  selectedStationId,
  userLocation,
  onSelectStation,
}: StationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const markersLayerRef = useRef<LType.LayerGroup | null>(null);
  const userLayerRef = useRef<LType.LayerGroup | null>(null);
  const layerByIdRef = useRef<Map<string, LType.Layer>>(new Map());
  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const [zoomLevel, setZoomLevel] = useState<number>(11);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const prevStationsKeyRef = useRef<string>("");

  // Initialize Leaflet map once with free OpenStreetMap street tiles
  useEffect(() => {
    let mounted = true;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [-34.6037, -58.3816],
        zoom: 11,
        zoomControl: true,
        preferCanvas: true,
        fadeAnimation: false,
        zoomAnimation: false,
        markerZoomAnimation: false,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      userLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      map.on("zoomend", () => {
        setZoomLevel(map.getZoom());
      });

      // Keep Leaflet crisp whenever container resizes or mobile tab switches from hidden -> block
      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize();
        });
        resizeObserver.observe(containerRef.current);
      }

      setMapReady(true);
    }

    initMap();

    return () => {
      mounted = false;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markersLayerRef.current = null;
      userLayerRef.current = null;
      layerByIdRef.current.clear();
    };
  }, []);

  // Render station markers cleanly
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const layer = markersLayerRef.current;
    if (!mapReady || !map || !L || !layer) return;

    layer.clearLayers();
    layerByIdRef.current.clear();

    const geoStations = stations.filter((s) => s.lat !== null && s.lng !== null);
    const boundsPoints: Array<[number, number]> = [];

    const showAllPills = zoomLevel >= 14 || geoStations.length <= 20;
    const cheapestIds = new Set<string>(
      [...geoStations]
        .sort((a, b) => a.price - b.price)
        .slice(0, 12)
        .map((s) => s.stationId)
    );

    const pillStations: StationPriceRow[] = [];
    const dotStations: StationPriceRow[] = [];

    for (const st of geoStations) {
      boundsPoints.push([st.lat!, st.lng!]);
      const isSelected = st.stationId === selectedStationId;
      if (showAllPills || isSelected || cheapestIds.has(st.stationId)) {
        pillStations.push(st);
      } else {
        dotStations.push(st);
      }
    }

    for (const st of dotStations) {
      const meta = BRANDS[st.brand];
      const dot = L.circleMarker([st.lat!, st.lng!], {
        radius: 6.5,
        color: "#ffffff",
        weight: 2,
        fillColor: meta.accent,
        fillOpacity: 0.94,
      });

      dot.bindTooltip(
        `<strong>${escapeHtml(meta.shortName)}</strong> · ${escapeHtml(
          formatArs(st.price)
        )}<br/><span style="font-size:11px;color:#5D6470;">${escapeHtml(
          st.address || st.locality
        )}</span>`,
        { direction: "top", offset: [0, -6] }
      );
      dot.bindPopup(buildPopupHtml(st, selectedFuel), { maxWidth: 300 });
      dot.on("click", () => onSelectRef.current(st));
      dot.addTo(layer);
      layerByIdRef.current.set(st.stationId, dot);
    }

    for (const st of pillStations) {
      const meta = BRANDS[st.brand];
      const isSelected = st.stationId === selectedStationId;

      const icon = L.divIcon({
        className: "nafta-marker-wrapper",
        html: `<div class="nafta-price-pin ${isSelected ? "is-selected" : ""}" style="background:${meta.accent};">
          <span>${meta.shortName}</span>
          <span>${escapeHtml(formatArs(st.price))}</span>
        </div>`,
        iconSize: [96, 26],
        iconAnchor: [48, 13],
      });

      const marker = L.marker([st.lat!, st.lng!], {
        icon,
        zIndexOffset: isSelected ? 1000 : 200,
      });

      marker.bindPopup(buildPopupHtml(st, selectedFuel), {
        maxWidth: 300,
        offset: [0, -10],
      });
      marker.on("click", () => onSelectRef.current(st));
      marker.addTo(layer);
      layerByIdRef.current.set(st.stationId, marker);
    }

    const stationsKey = `${geoStations.length}-${geoStations[0]?.stationId ?? ""}-${
      geoStations[geoStations.length - 1]?.stationId ?? ""
    }`;
    if (
      stationsKey !== prevStationsKeyRef.current &&
      boundsPoints.length > 0 &&
      !selectedStationId
    ) {
      prevStationsKeyRef.current = stationsKey;
      if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14, { animate: false });
      } else {
        const bounds = L.latLngBounds(boundsPoints);
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13, animate: false });
      }
    }
  }, [mapReady, stations, selectedFuel, selectedStationId, zoomLevel]);

  // Render user location marker
  useEffect(() => {
    const L = leafletRef.current;
    const layer = userLayerRef.current;
    if (!mapReady || !L || !layer) return;

    layer.clearLayers();
    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: "#ffffff",
        weight: 3,
        fillColor: "#2563EB",
        fillOpacity: 1,
      })
        .bindTooltip("Tu ubicación", { direction: "top" })
        .addTo(layer);
    }
  }, [mapReady, userLocation]);

  // Focus selected station smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !selectedStationId) return;
    const target = stations.find((s) => s.stationId === selectedStationId);
    if (target && target.lat !== null && target.lng !== null) {
      map.invalidateSize();
      map.setView([target.lat, target.lng], Math.max(map.getZoom(), 14), {
        animate: false,
      });
      const existingLayer = layerByIdRef.current.get(selectedStationId);
      if (existingLayer && "openPopup" in existingLayer) {
        (existingLayer as LType.Marker).openPopup();
      }
    }
  }, [mapReady, selectedStationId, stations]);

  return (
    <div className="panel-surface relative flex h-[540px] flex-col overflow-hidden lg:h-[678px]">
      {/* Crisp flat HUD legend bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-center justify-between gap-2 pl-11">
        <div className="pointer-events-auto rounded-[4px] border border-line bg-surface/95 px-3 py-1 text-[11px] font-semibold text-ink shadow-[0_1px_4px_rgba(20,22,26,0.1)]">
          <span className="tabular-nums font-bold">{stations.length}</span> estaciones
          <span className="hidden text-ink-muted sm:inline">
            {" "}
            · Acercá para ver todos los pines
          </span>
        </div>

        <div className="pointer-events-auto hidden items-center gap-2.5 rounded-[4px] border border-line bg-surface/95 px-3 py-1 text-[11px] font-semibold text-ink-secondary shadow-[0_1px_4px_rgba(20,22,26,0.1)] sm:flex">
          {(["YPF", "SHELL", "AXION", "PUMA"] as const).map((brand) => (
            <span key={brand} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-[1px]"
                style={{ backgroundColor: BRANDS[brand].accent }}
              />
              {BRANDS[brand].shortName}
            </span>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="h-full w-full flex-1 bg-surface-subtle" />
    </div>
  );
}
