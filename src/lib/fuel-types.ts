export type BrandId = "YPF" | "SHELL" | "AXION" | "PUMA";

export type FuelId =
  | "nafta_super"
  | "nafta_premium"
  | "gasoil_g2"
  | "gasoil_g3"
  | "gnc";

export type ScheduleType = "Diurno" | "Nocturno";

export type FreshnessMode = "90d" | "30d" | "all";

export interface BrandMeta {
  id: BrandId;
  name: string;
  shortName: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  badgeText: string;
  productNames: Record<FuelId, string>;
}

export interface FuelMeta {
  id: FuelId;
  label: string;
  shortLabel: string;
  description: string;
  rawMatch: string;
}

export const BRANDS: Record<BrandId, BrandMeta> = {
  YPF: {
    id: "YPF",
    name: "YPF",
    shortName: "YPF",
    accent: "#0052A5",
    accentSoft: "#EBF4FF",
    accentBorder: "#BFD9FA",
    badgeText: "#003D7A",
    productNames: {
      nafta_super: "Súper",
      nafta_premium: "Infinia",
      gasoil_g2: "Ultra Diésel",
      gasoil_g3: "Infinia Diésel",
      gnc: "GNC",
    },
  },
  SHELL: {
    id: "SHELL",
    name: "Shell",
    shortName: "Shell",
    accent: "#DD1D21",
    accentSoft: "#FFF7D6",
    accentBorder: "#F7D44C",
    badgeText: "#A81316",
    productNames: {
      nafta_super: "Fórmula Súper",
      nafta_premium: "V-Power Nafta",
      gasoil_g2: "Evolux Diésel",
      gasoil_g3: "V-Power Diésel",
      gnc: "GNC",
    },
  },
  AXION: {
    id: "AXION",
    name: "Axion Energy",
    shortName: "Axion",
    accent: "#C8006E",
    accentSoft: "#FDF0F7",
    accentBorder: "#F4B8DA",
    badgeText: "#9B0055",
    productNames: {
      nafta_super: "Axion Súper",
      nafta_premium: "Quantium",
      gasoil_g2: "Diésel X10",
      gasoil_g3: "Quantium Diésel",
      gnc: "GNC",
    },
  },
  PUMA: {
    id: "PUMA",
    name: "Puma Energy",
    shortName: "Puma",
    accent: "#007A33",
    accentSoft: "#ECF9F0",
    accentBorder: "#B4E4C6",
    badgeText: "#005A25",
    productNames: {
      nafta_super: "Puma Súper",
      nafta_premium: "Max Premium",
      gasoil_g2: "Puma Diésel",
      gasoil_g3: "Ion Diésel",
      gnc: "GNC",
    },
  },
};

export const BRAND_ORDER: BrandId[] = ["YPF", "SHELL", "AXION", "PUMA"];

export const FUELS: FuelMeta[] = [
  {
    id: "nafta_super",
    label: "Nafta Súper",
    shortLabel: "Súper",
    description: "92 a 95 RON",
    rawMatch: "nafta (súper)",
  },
  {
    id: "nafta_premium",
    label: "Nafta Premium",
    shortLabel: "Premium",
    description: "Más de 95 RON",
    rawMatch: "nafta (premium)",
  },
  {
    id: "gasoil_g2",
    label: "Gasoil Común",
    shortLabel: "Gasoil G2",
    description: "Grado 2",
    rawMatch: "gas oil grado 2",
  },
  {
    id: "gasoil_g3",
    label: "Gasoil Premium",
    shortLabel: "Gasoil G3",
    description: "Grado 3 Euro",
    rawMatch: "gas oil grado 3",
  },
  {
    id: "gnc",
    label: "GNC",
    shortLabel: "GNC",
    description: "Metro cúbico",
    rawMatch: "gnc",
  },
];

export interface FuelPriceRecord {
  stationId: string;
  stationName: string;
  address: string;
  locality: string;
  provinceKey: string;
  provinceLabel: string;
  brand: BrandId;
  fuel: FuelId;
  schedule: ScheduleType;
  price: number;
  updatedAt: string;
  updatedAtMs: number;
  isStale: boolean;
  lat: number | null;
  lng: number | null;
}

export interface BrandSummary {
  brand: BrandId;
  stationCount: number;
  avgPrice: number | null;
  medianPrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  diffFromCheapest: number | null;
  diffPercent: number | null;
  latestUpdate: string | null;
  cheapestStation: {
    stationId: string;
    stationName: string;
    address: string;
    locality: string;
    provinceLabel: string;
    price: number;
  } | null;
}

export interface StationPriceRow {
  stationId: string;
  stationName: string;
  address: string;
  locality: string;
  provinceKey: string;
  provinceLabel: string;
  brand: BrandId;
  price: number;
  updatedAt: string;
  isStale: boolean;
  lat: number | null;
  lng: number | null;
  distanceKm: number | null;
  otherPrices: Partial<Record<FuelId, number>>;
}

export interface ComparisonApiResponse {
  source: {
    name: string;
    resolution: string;
    datasetUpdatedAt: string | null;
    latestRecordDate: string | null;
    cutoffDate: string | null;
    fetchedAt: string;
    cached: boolean;
    mode: "live" | "snapshot";
    totalRecordsLoaded: number;
    totalStationsLoaded: number;
  };
  filters: {
    fuel: FuelId;
    province: string;
    locality: string;
    schedule: ScheduleType;
    freshness: FreshnessMode;
    brands: BrandId[];
    query: string;
  };
  availableProvinces: Array<{
    key: string;
    label: string;
    count: number;
    avgPrice: number | null;
  }>;
  availableLocalities: Array<{ name: string; count: number }>;
  brandSummaries: BrandSummary[];
  marketStats: {
    overallAvg: number | null;
    overallMin: number | null;
    overallMax: number | null;
    cheapestBrand: BrandId | null;
    mostExpensiveBrand: BrandId | null;
    spreadPerLiter: number | null;
    spreadPer50L: number | null;
    matchingStations: number;
    excludedStaleCount: number;
  };
  stations: StationPriceRow[];
  mapStations: StationPriceRow[];
}
