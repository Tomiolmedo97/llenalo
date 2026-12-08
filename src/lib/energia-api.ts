import {
  BRAND_ORDER,
  BrandId,
  BrandSummary,
  ComparisonApiResponse,
  FreshnessMode,
  FuelId,
  FuelPriceRecord,
  ScheduleType,
  StationPriceRow,
} from "./fuel-types";
import officialSnapshot from "@/data/official-snapshot.json";

const CKAN_PACKAGE_URL =
  "https://datos.energia.gob.ar/api/3/action/package_show?id=precios-en-surtidor";
const FALLBACK_CSV_URL =
  "https://datos.energia.gob.ar/dataset/ae44cdea-0226-4a9d-8821-b32e719de6af/resource/3805dd67-4b26-456f-8d9f-261ccd37bb4a/download/precios_en_surtidor_resolucion_3142016_237.csv";

const LIVE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SNAPSHOT_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DAY_MS = 24 * 60 * 60 * 1000;
const CACHE_SCHEMA_VERSION = 3;

interface CachedDataset {
  version: number;
  mode: "live" | "snapshot";
  records: FuelPriceRecord[];
  latestRecordMs: number;
  latestRecordDate: string | null;
  freshFuelMedians: Partial<Record<FuelId, number>>;
  fetchedAt: string;
  datasetUpdatedAt: string | null;
  totalStationsLoaded: number;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __naftaArCache: CachedDataset | undefined;
  // eslint-disable-next-line no-var
  var __naftaArInflight: Promise<CachedDataset> | undefined;
}

const PROVINCE_LABELS: Record<string, string> = {
  "CAPITAL FEDERAL": "CABA",
  "BUENOS AIRES": "Buenos Aires",
  CATAMARCA: "Catamarca",
  CHACO: "Chaco",
  CHUBUT: "Chubut",
  CORDOBA: "Córdoba",
  CORRIENTES: "Corrientes",
  "ENTRE RIOS": "Entre Ríos",
  FORMOSA: "Formosa",
  JUJUY: "Jujuy",
  "LA PAMPA": "La Pampa",
  "LA RIOJA": "La Rioja",
  MENDOZA: "Mendoza",
  MISIONES: "Misiones",
  NEUQUEN: "Neuquén",
  "RIO NEGRO": "Río Negro",
  SALTA: "Salta",
  "SAN JUAN": "San Juan",
  "SAN LUIS": "San Luis",
  "SANTA CRUZ": "Santa Cruz",
  "SANTA FE": "Santa Fe",
  "SANTIAGO DEL ESTERO": "Santiago del Estero",
  "TIERRA DEL FUEGO": "Tierra del Fuego",
  TUCUMAN: "Tucumán",
};

function normalizeBrand(raw: string): BrandId | null {
  const upper = raw.trim().toUpperCase();
  if (upper === "YPF") return "YPF";
  if (upper.includes("SHELL")) return "SHELL";
  if (upper.includes("AXION")) return "AXION";
  if (upper.includes("PUMA")) return "PUMA";
  return null;
}

function normalizeFuel(raw: string): FuelId | null {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("nafta") && (lower.includes("súper") || lower.includes("super"))) {
    return "nafta_super";
  }
  if (lower.includes("nafta") && lower.includes("premium")) {
    return "nafta_premium";
  }
  if (lower.includes("grado 2")) {
    return "gasoil_g2";
  }
  if (lower.includes("grado 3")) {
    return "gasoil_g3";
  }
  if (lower === "gnc") {
    return "gnc";
  }
  return null;
}

function normalizeProvinceKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatTitleCase(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed
    .toLowerCase()
    .replace(/(^|\s|\.|-)([a-záéíóúñü])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

function formatProvinceLabel(key: string): string {
  return PROVINCE_LABELS[key] ?? formatTitleCase(key);
}

function parseTimestampMs(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const iso = trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Fast RFC-4180 CSV parser that handles quoted commas, escaped quotes, and CRLF/LF.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const len = csvText.length;

  for (let i = 0; i < len; i++) {
    const ch = csvText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < len && csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") {
        rows.push(row);
      }
      row = [];
    } else if (ch === "\r") {
      if (i + 1 < len && csvText[i + 1] === "\n") {
        i++;
      }
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") {
        rows.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function computeMedian(sortedValues: number[]): number | null {
  if (sortedValues.length === 0) return null;
  const mid = Math.floor(sortedValues.length / 2);
  if (sortedValues.length % 2 === 0) {
    return (sortedValues[mid - 1] + sortedValues[mid]) / 2;
  }
  return sortedValues[mid];
}

async function resolveActiveCsvResource(): Promise<{
  csvUrl: string;
  datasetUpdatedAt: string | null;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(CKAN_PACKAGE_URL, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "User-Agent": "NaftaAR-Comparador/1.0",
      },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { csvUrl: FALLBACK_CSV_URL, datasetUpdatedAt: null };
    }

    const json = (await res.json()) as {
      success?: boolean;
      result?: {
        metadata_modified?: string;
        resources?: Array<{
          name?: string;
          format?: string;
          url?: string;
          last_modified?: string;
        }>;
      };
    };

    const resources = json.result?.resources ?? [];
    const activeCsv =
      resources.find(
        (r) =>
          r.format?.toUpperCase() === "CSV" &&
          r.name?.toLowerCase().includes("314/2016") &&
          !r.name?.toLowerCase().includes("histor")
      ) ??
      resources.find(
        (r) => r.format?.toUpperCase() === "CSV" && !r.name?.toLowerCase().includes("histor")
      );

    if (activeCsv?.url) {
      return {
        csvUrl: activeCsv.url,
        datasetUpdatedAt: activeCsv.last_modified ?? json.result?.metadata_modified ?? null,
      };
    }

    return {
      csvUrl: FALLBACK_CSV_URL,
      datasetUpdatedAt: json.result?.metadata_modified ?? null,
    };
  } catch (err) {
    clearTimeout(timer);
    // Fail fast if datos.energia.gob.ar is unreachable from this cloud region
    throw err;
  }
}

function finalizeDataset(
  records: FuelPriceRecord[],
  meta: {
    mode: "live" | "snapshot";
    fetchedAt: string;
    datasetUpdatedAt: string | null;
  }
): CachedDataset {
  const nowLimitMs = Date.now() + 2 * DAY_MS;

  let latestRecordMs = 0;
  let latestRecordDate: string | null = null;
  for (const rec of records) {
    if (rec.updatedAtMs > latestRecordMs && rec.updatedAtMs <= nowLimitMs) {
      latestRecordMs = rec.updatedAtMs;
      latestRecordDate = rec.updatedAt;
    }
  }

  const cutoff90Ms = latestRecordMs > 0 ? latestRecordMs - 90 * DAY_MS : 0;
  const freshPricesByFuel = new Map<FuelId, number[]>();
  for (const rec of records) {
    if (rec.updatedAtMs >= cutoff90Ms) {
      let arr = freshPricesByFuel.get(rec.fuel);
      if (!arr) {
        arr = [];
        freshPricesByFuel.set(rec.fuel, arr);
      }
      arr.push(rec.price);
    }
  }

  const freshFuelMedians: Partial<Record<FuelId, number>> = {};
  for (const [fuelId, arr] of freshPricesByFuel.entries()) {
    arr.sort((a, b) => a - b);
    const med = computeMedian(arr);
    if (med !== null) {
      freshFuelMedians[fuelId] = med;
    }
  }

  const uniqueStations = new Set<string>();
  for (const rec of records) {
    uniqueStations.add(rec.stationId);
    const med = freshFuelMedians[rec.fuel];
    const isOld = cutoff90Ms > 0 && rec.updatedAtMs < cutoff90Ms;
    const isLowOutlier = med !== undefined && rec.price < med * 0.6;
    const isHighOutlier = med !== undefined && rec.price > med * 1.65;
    rec.isStale = isOld || isLowOutlier || isHighOutlier;
  }

  return {
    version: CACHE_SCHEMA_VERSION,
    mode: meta.mode,
    records,
    latestRecordMs,
    latestRecordDate,
    freshFuelMedians,
    fetchedAt: meta.fetchedAt,
    datasetUpdatedAt: meta.datasetUpdatedAt,
    totalStationsLoaded: uniqueStations.size,
    expiresAt:
      Date.now() +
      (meta.mode === "live" ? LIVE_CACHE_TTL_MS : SNAPSHOT_CACHE_TTL_MS),
  };
}

function loadBundledOfficialSnapshot(): CachedDataset {
  const snap = officialSnapshot as {
    datasetUpdatedAt?: string | null;
    syncedAt?: string;
    rows: Array<
      [
        string,
        string,
        string,
        string,
        string,
        BrandId,
        FuelId,
        ScheduleType,
        number,
        string,
        number | null,
        number | null
      ]
    >;
  };

  const records: FuelPriceRecord[] = [];
  for (const r of snap.rows) {
    const provinceKey = normalizeProvinceKey(r[4] ?? "");
    if (!provinceKey) continue;
    records.push({
      stationId: r[0],
      stationName: r[1],
      address: r[2],
      locality: formatTitleCase(r[3] ?? ""),
      provinceKey,
      provinceLabel: formatProvinceLabel(provinceKey),
      brand: r[5],
      fuel: r[6],
      schedule: r[7],
      price: r[8],
      updatedAt: r[9],
      updatedAtMs: parseTimestampMs(r[9]),
      isStale: false,
      lat: r[10],
      lng: r[11],
    });
  }

  return finalizeDataset(records, {
    mode: "snapshot",
    fetchedAt: snap.syncedAt ?? new Date().toISOString(),
    datasetUpdatedAt: snap.datasetUpdatedAt ?? null,
  });
}

async function fetchAndParseDataset(): Promise<CachedDataset> {
  try {
    const { csvUrl, datasetUpdatedAt } = await resolveActiveCsvResource();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const res = await fetch(csvUrl, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": "NaftaAR-Comparador/1.0",
      },
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const csvText = await res.text();
    const rows = parseCsvRows(csvText);

    if (rows.length < 2) {
      throw new Error("CSV vacío");
    }

    const header = rows[0].map((col) => col.trim().toLowerCase());
    const colIdx = {
      idempresa: header.indexOf("idempresa"),
      empresa: header.indexOf("empresa"),
      direccion: header.indexOf("direccion"),
      localidad: header.indexOf("localidad"),
      provincia: header.indexOf("provincia"),
      producto: header.indexOf("producto"),
      tipohorario: header.indexOf("tipohorario"),
      precio: header.indexOf("precio"),
      fecha_vigencia: header.indexOf("fecha_vigencia"),
      empresabandera: header.indexOf("empresabandera"),
      latitud: header.indexOf("latitud"),
      longitud: header.indexOf("longitud"),
    };

    const deduped = new Map<string, FuelPriceRecord>();

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (cols.length < 16) continue;

      const brand = normalizeBrand(cols[colIdx.empresabandera] ?? "");
      if (!brand) continue;

      const fuel = normalizeFuel(cols[colIdx.producto] ?? "");
      if (!fuel) continue;

      const scheduleRaw = (cols[colIdx.tipohorario] ?? "").trim();
      const schedule: ScheduleType =
        scheduleRaw.toLowerCase() === "nocturno" ? "Nocturno" : "Diurno";

      const price = Number.parseFloat((cols[colIdx.precio] ?? "").replace(",", "."));
      if (!Number.isFinite(price)) continue;
      const minValid = fuel === "gnc" ? 150 : 400;
      const maxValid = 15000;
      if (price < minValid || price > maxValid) continue;

      const stationId = (cols[colIdx.idempresa] ?? "").trim();
      if (!stationId) continue;

      const provinceKey = normalizeProvinceKey(cols[colIdx.provincia] ?? "");
      if (!provinceKey) continue;

      const latRaw = Number.parseFloat(cols[colIdx.latitud] ?? "");
      const lngRaw = Number.parseFloat(cols[colIdx.longitud] ?? "");
      const validCoords =
        Number.isFinite(latRaw) &&
        Number.isFinite(lngRaw) &&
        latRaw >= -56 &&
        latRaw <= -21 &&
        lngRaw >= -74 &&
        lngRaw <= -53;

      const updatedAt = (cols[colIdx.fecha_vigencia] ?? "").trim();
      const updatedAtMs = parseTimestampMs(updatedAt);
      const key = `${stationId}|${fuel}|${schedule}`;
      const existing = deduped.get(key);
      if (existing && existing.updatedAtMs >= updatedAtMs) {
        continue;
      }

      deduped.set(key, {
        stationId,
        stationName: (cols[colIdx.empresa] ?? "").trim(),
        address: (cols[colIdx.direccion] ?? "").trim(),
        locality: formatTitleCase(cols[colIdx.localidad] ?? ""),
        provinceKey,
        provinceLabel: formatProvinceLabel(provinceKey),
        brand,
        fuel,
        schedule,
        price,
        updatedAt,
        updatedAtMs,
        isStale: false,
        lat: validCoords ? latRaw : null,
        lng: validCoords ? lngRaw : null,
      });
    }

    return finalizeDataset(Array.from(deduped.values()), {
      mode: "live",
      fetchedAt: new Date().toISOString(),
      datasetUpdatedAt,
    });
  } catch {
    // Graceful fallback to official bundled Secretaría de Energía snapshot
    // when datos.energia.gob.ar drops connections from cloud data centers.
    return loadBundledOfficialSnapshot();
  }
}

export async function getDataset(forceRefresh = false): Promise<{
  dataset: CachedDataset;
  cached: boolean;
}> {
  const existing = globalThis.__naftaArCache;
  if (
    !forceRefresh &&
    existing &&
    existing.version === CACHE_SCHEMA_VERSION &&
    existing.expiresAt > Date.now()
  ) {
    return { dataset: existing, cached: true };
  }

  if (!forceRefresh && globalThis.__naftaArInflight) {
    const dataset = await globalThis.__naftaArInflight;
    return { dataset, cached: false };
  }

  const promise = fetchAndParseDataset()
    .then((fresh) => {
      globalThis.__naftaArCache = fresh;
      globalThis.__naftaArInflight = undefined;
      return fresh;
    })
    .catch((err) => {
      globalThis.__naftaArInflight = undefined;
      if (existing && existing.version === CACHE_SCHEMA_VERSION) {
        return existing;
      }
      throw err;
    });

  globalThis.__naftaArInflight = promise;
  const dataset = await promise;
  return { dataset, cached: false };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function matchesFreshness(
  rec: FuelPriceRecord,
  freshness: FreshnessMode,
  cutoffMs: number
): boolean {
  if (freshness === "all") return true;
  if (rec.isStale) return false;
  return rec.updatedAtMs >= cutoffMs;
}

export interface ComparisonQueryOptions {
  fuel: FuelId;
  province: string; // "ALL" or provinceKey
  locality: string; // "ALL" or locality name
  schedule: ScheduleType;
  freshness: FreshnessMode;
  brands: BrandId[];
  query: string;
  sort: "price_asc" | "price_desc" | "distance" | "updated";
  userLat: number | null;
  userLng: number | null;
  limit: number;
  forceRefresh: boolean;
}

export async function queryFuelComparison(
  opts: ComparisonQueryOptions
): Promise<ComparisonApiResponse> {
  const { dataset, cached } = await getDataset(opts.forceRefresh);
  const activeBrands = new Set<BrandId>(opts.brands.length > 0 ? opts.brands : BRAND_ORDER);
  const searchLower = opts.query.trim().toLowerCase();

  const windowDays = opts.freshness === "30d" ? 30 : opts.freshness === "90d" ? 90 : 0;
  const cutoffMs =
    windowDays > 0 && dataset.latestRecordMs > 0
      ? dataset.latestRecordMs - windowDays * DAY_MS
      : 0;
  const cutoffDate = cutoffMs > 0 ? new Date(cutoffMs).toISOString() : null;

  // Build per-station other fuel prices respecting the active freshness mode
  const stationPricesByFuel = new Map<string, Partial<Record<FuelId, number>>>();
  const provinceStations = new Map<string, Set<string>>();
  const provincePrices = new Map<string, number[]>();
  const localitiesInProvince = new Map<string, Set<string>>();

  // Seed all 24 official Argentine jurisdictions so every province is always selectable
  for (const provKey of Object.keys(PROVINCE_LABELS)) {
    provinceStations.set(provKey, new Set<string>());
    provincePrices.set(provKey, []);
  }

  for (const rec of dataset.records) {
    if (rec.schedule !== opts.schedule) continue;
    if (!matchesFreshness(rec, opts.freshness, cutoffMs)) continue;

    let priceMap = stationPricesByFuel.get(rec.stationId);
    if (!priceMap) {
      priceMap = {};
      stationPricesByFuel.set(rec.stationId, priceMap);
    }
    priceMap[rec.fuel] = rec.price;

    if (rec.fuel === opts.fuel && activeBrands.has(rec.brand)) {
      let provSet = provinceStations.get(rec.provinceKey);
      if (!provSet) {
        provSet = new Set<string>();
        provinceStations.set(rec.provinceKey, provSet);
      }
      provSet.add(rec.stationId);

      let pArr = provincePrices.get(rec.provinceKey);
      if (!pArr) {
        pArr = [];
        provincePrices.set(rec.provinceKey, pArr);
      }
      pArr.push(rec.price);

      if (opts.province !== "ALL" && rec.provinceKey === opts.province && rec.locality) {
        let locSet = localitiesInProvince.get(rec.locality);
        if (!locSet) {
          locSet = new Set<string>();
          localitiesInProvince.set(rec.locality, locSet);
        }
        locSet.add(rec.stationId);
      }
    }
  }

  // Filter matching records for the selected fuel, schedule, geography, freshness, and search query
  const filtered: FuelPriceRecord[] = [];
  let excludedStaleCount = 0;

  for (const rec of dataset.records) {
    if (rec.fuel !== opts.fuel) continue;
    if (rec.schedule !== opts.schedule) continue;
    if (!activeBrands.has(rec.brand)) continue;
    if (opts.province !== "ALL" && rec.provinceKey !== opts.province) continue;
    if (
      opts.locality !== "ALL" &&
      rec.locality.toLowerCase() !== opts.locality.toLowerCase()
    ) {
      continue;
    }
    if (searchLower) {
      const haystack =
        `${rec.stationName} ${rec.address} ${rec.locality} ${rec.provinceLabel} ${rec.brand}`.toLowerCase();
      if (!haystack.includes(searchLower)) continue;
    }

    if (!matchesFreshness(rec, opts.freshness, cutoffMs)) {
      excludedStaleCount++;
      continue;
    }

    filtered.push(rec);
  }

  // Group by brand to build brand comparison cards
  const byBrand = new Map<BrandId, FuelPriceRecord[]>();
  for (const b of BRAND_ORDER) {
    byBrand.set(b, []);
  }
  for (const rec of filtered) {
    byBrand.get(rec.brand)?.push(rec);
  }

  const rawSummaries: BrandSummary[] = BRAND_ORDER.map((brand) => {
    const list = byBrand.get(brand) ?? [];
    if (list.length === 0) {
      return {
        brand,
        stationCount: 0,
        avgPrice: null,
        medianPrice: null,
        minPrice: null,
        maxPrice: null,
        diffFromCheapest: null,
        diffPercent: null,
        latestUpdate: null,
        cheapestStation: null,
      };
    }

    const sortedByPrice = [...list].sort((a, b) => a.price - b.price);
    const prices = sortedByPrice.map((r) => r.price);
    const sum = prices.reduce((acc, v) => acc + v, 0);
    const avgPrice = Math.round((sum / prices.length) * 100) / 100;
    const medianPrice = computeMedian(prices);
    const cheapest = sortedByPrice[0];
    const mostExpensive = sortedByPrice[sortedByPrice.length - 1];

    let latestUpdate = list[0].updatedAt;
    for (const r of list) {
      if (r.updatedAt > latestUpdate) latestUpdate = r.updatedAt;
    }

    return {
      brand,
      stationCount: list.length,
      avgPrice,
      medianPrice,
      minPrice: cheapest.price,
      maxPrice: mostExpensive.price,
      diffFromCheapest: null,
      diffPercent: null,
      latestUpdate,
      cheapestStation: {
        stationId: cheapest.stationId,
        stationName: cheapest.stationName,
        address: cheapest.address,
        locality: cheapest.locality,
        provinceLabel: cheapest.provinceLabel,
        price: cheapest.price,
      },
    };
  });

  const validBrandSummaries = rawSummaries.filter((s) => s.avgPrice !== null);
  const cheapestBrandSummary =
    validBrandSummaries.length > 0
      ? validBrandSummaries.reduce((best, cur) =>
          (cur.avgPrice ?? Infinity) < (best.avgPrice ?? Infinity) ? cur : best
        )
      : null;
  const mostExpensiveBrandSummary =
    validBrandSummaries.length > 0
      ? validBrandSummaries.reduce((worst, cur) =>
          (cur.avgPrice ?? -Infinity) > (worst.avgPrice ?? -Infinity) ? cur : worst
        )
      : null;

  const baseCheapestAvg = cheapestBrandSummary?.avgPrice ?? null;

  const brandSummaries: BrandSummary[] = rawSummaries.map((s) => {
    if (s.avgPrice === null || baseCheapestAvg === null) return s;
    const diff = Math.round((s.avgPrice - baseCheapestAvg) * 100) / 100;
    const diffPercent =
      baseCheapestAvg > 0
        ? Math.round(((s.avgPrice - baseCheapestAvg) / baseCheapestAvg) * 1000) / 10
        : 0;
    return {
      ...s,
      diffFromCheapest: diff,
      diffPercent,
    };
  });

  brandSummaries.sort((a, b) => {
    if (a.avgPrice === null && b.avgPrice === null) return 0;
    if (a.avgPrice === null) return 1;
    if (b.avgPrice === null) return -1;
    return a.avgPrice - b.avgPrice;
  });

  const allPrices = filtered.map((r) => r.price);
  const overallAvg =
    allPrices.length > 0
      ? Math.round((allPrices.reduce((a, b) => a + b, 0) / allPrices.length) * 100) / 100
      : null;
  const overallMin = allPrices.length > 0 ? Math.min(...allPrices) : null;
  const overallMax = allPrices.length > 0 ? Math.max(...allPrices) : null;

  const spreadPerLiter =
    cheapestBrandSummary?.avgPrice != null && mostExpensiveBrandSummary?.avgPrice != null
      ? Math.round((mostExpensiveBrandSummary.avgPrice - cheapestBrandSummary.avgPrice) * 100) / 100
      : null;
  const spreadPer50L = spreadPerLiter != null ? Math.round(spreadPerLiter * 50) : null;

  const stationRows: StationPriceRow[] = filtered.map((rec) => {
    const distanceKm =
      opts.userLat !== null &&
      opts.userLng !== null &&
      rec.lat !== null &&
      rec.lng !== null
        ? Math.round(haversineKm(opts.userLat, opts.userLng, rec.lat, rec.lng) * 10) / 10
        : null;

    return {
      stationId: rec.stationId,
      stationName: rec.stationName,
      address: rec.address,
      locality: rec.locality,
      provinceKey: rec.provinceKey,
      provinceLabel: rec.provinceLabel,
      brand: rec.brand,
      price: rec.price,
      updatedAt: rec.updatedAt,
      isStale: rec.isStale,
      lat: rec.lat,
      lng: rec.lng,
      distanceKm,
      otherPrices: stationPricesByFuel.get(rec.stationId) ?? {},
    };
  });

  stationRows.sort((a, b) => {
    if (opts.sort === "price_desc") return b.price - a.price;
    if (opts.sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
    if (opts.sort === "distance") {
      if (a.distanceKm === null && b.distanceKm === null) return a.price - b.price;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    }
    return a.price - b.price;
  });

  const stations = stationRows.slice(0, opts.limit);
  const mapStations = stationRows
    .filter((s) => s.lat !== null && s.lng !== null)
    .slice(0, 350);

  const availableProvinces = Array.from(provinceStations.entries())
    .map(([key, set]) => {
      const prices = provincePrices.get(key) ?? [];
      const avgPrice =
        prices.length > 0
          ? Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100
          : null;
      return {
        key,
        label: formatProvinceLabel(key),
        count: set.size,
        avgPrice,
      };
    })
    .sort((a, b) => {
      if (a.key === "CAPITAL FEDERAL") return -1;
      if (b.key === "CAPITAL FEDERAL") return 1;
      if (a.key === "BUENOS AIRES") return -1;
      if (b.key === "BUENOS AIRES") return 1;
      return a.label.localeCompare(b.label, "es-AR");
    });

  const availableLocalities = Array.from(localitiesInProvince.entries())
    .map(([name, set]) => ({ name, count: set.size }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es-AR"))
    .slice(0, 200);

  return {
    source: {
      name: "Secretaría de Energía de la Nación",
      resolution: "Resolución 314/2016",
      datasetUpdatedAt: dataset.datasetUpdatedAt,
      latestRecordDate: dataset.latestRecordDate,
      cutoffDate,
      fetchedAt: dataset.fetchedAt,
      cached,
      mode: dataset.mode,
      totalRecordsLoaded: dataset.records.length,
      totalStationsLoaded: dataset.totalStationsLoaded,
    },
    filters: {
      fuel: opts.fuel,
      province: opts.province,
      locality: opts.locality,
      schedule: opts.schedule,
      freshness: opts.freshness,
      brands: Array.from(activeBrands),
      query: opts.query,
    },
    availableProvinces,
    availableLocalities,
    brandSummaries,
    marketStats: {
      overallAvg,
      overallMin,
      overallMax,
      cheapestBrand: cheapestBrandSummary?.brand ?? null,
      mostExpensiveBrand: mostExpensiveBrandSummary?.brand ?? null,
      spreadPerLiter,
      spreadPer50L,
      matchingStations: filtered.length,
      excludedStaleCount,
    },
    stations,
    mapStations,
  };
}
