import { BrandId, FuelId } from "./fuel-types";

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Dom ... 6=Sab

export interface PromoRule {
  id: string;
  label: string;
  shortLabel: string;
  category: "app" | "banco" | "billetera";
  brands: BrandId[];
  fuels: FuelId[];
  discountPct: number;
  capArs: number | null; // null = sin tope
  capPeriod: string;
  days: DayOfWeek[]; // empty = todos los días
  daysLabel: string;
  minLiters?: number;
  note: string;
  accent: string;
}

export const DAY_OPTIONS: Array<{ value: DayOfWeek; short: string; label: string }> = [
  { value: 1, short: "Lun", label: "Lunes" },
  { value: 2, short: "Mar", label: "Martes" },
  { value: 3, short: "Mié", label: "Miércoles" },
  { value: 4, short: "Jue", label: "Jueves" },
  { value: 5, short: "Vie", label: "Viernes" },
  { value: 6, short: "Sáb", label: "Sábado" },
  { value: 0, short: "Dom", label: "Domingo" },
];

const ALL_FUELS: FuelId[] = ["nafta_super", "nafta_premium", "gasoil_g2", "gasoil_g3", "gnc"];
const LIQUID_FUELS: FuelId[] = ["nafta_super", "nafta_premium", "gasoil_g2", "gasoil_g3"];
const PREMIUM_FUELS: FuelId[] = ["nafta_premium", "gasoil_g3"];
const ALL_BRANDS: BrandId[] = ["YPF", "SHELL", "AXION", "PUMA"];

export const PAYMENT_PROMOS: PromoRule[] = [
  {
    id: "none",
    label: "Sin descuento (pizarra)",
    shortLabel: "Precio pizarra",
    category: "app",
    brands: ALL_BRANDS,
    fuels: ALL_FUELS,
    discountPct: 0,
    capArs: null,
    capPeriod: "",
    days: [],
    daysLabel: "Todos los días",
    note: "Valor oficial de surtidor sin promociones bancarias ni apps.",
    accent: "#0E1013",
  },
  // Apps de estaciones
  {
    id: "app_ypf_noche",
    label: "App YPF · Madrugada (00 a 06 hs)",
    shortLabel: "App YPF Noche",
    category: "app",
    brands: ["YPF"],
    fuels: LIQUID_FUELS,
    discountPct: 6,
    capArs: null,
    capPeriod: "sin tope",
    days: [],
    daysLabel: "Todos los días (00-06 hs)",
    note: "6% todos los días de madrugada vía App YPF (+3% adicional en autodespacho).",
    accent: "#0052A5",
  },
  {
    id: "app_ypf_infinia",
    label: "App YPF · Dinero en cuenta (Infinia)",
    shortLabel: "App YPF Infinia",
    category: "app",
    brands: ["YPF"],
    fuels: PREMIUM_FUELS,
    discountPct: 10,
    capArs: 5000,
    capPeriod: "tope $5.000/sem",
    days: [3],
    daysLabel: "Miércoles",
    note: "10% en Infinia Nafta y Diésel pagando con dinero en cuenta de App YPF.",
    accent: "#0052A5",
  },
  {
    id: "shell_box",
    label: "Shell Box · V-Power",
    shortLabel: "Shell Box",
    category: "app",
    brands: ["SHELL"],
    fuels: PREMIUM_FUELS,
    discountPct: 10,
    capArs: 5000,
    capPeriod: "tope $5.000/sem",
    days: [3],
    daysLabel: "Miércoles",
    note: "10% en V-Power Nafta y Diésel pagando desde la app Shell Box.",
    accent: "#DD1D21",
  },
  {
    id: "tarjeta_365",
    label: "Tarjeta 365 en Shell",
    shortLabel: "365 Shell",
    category: "app",
    brands: ["SHELL"],
    fuels: LIQUID_FUELS,
    discountPct: 5,
    capArs: 5000,
    capPeriod: "tope $5.000",
    days: [1, 2, 3, 4, 5],
    daysLabel: "Lun a Vie",
    note: "5% en Fórmula Súper / Evolux (y hasta 10% en V-Power) de lunes a viernes.",
    accent: "#DD1D21",
  },
  {
    id: "axion_on",
    label: "App ON Axion (Súper / Quantium)",
    shortLabel: "App ON Axion",
    category: "app",
    brands: ["AXION"],
    fuels: LIQUID_FUELS,
    discountPct: 5,
    capArs: 6000,
    capPeriod: "tope según nivel",
    days: [],
    daysLabel: "Todos los días (25L+)",
    minLiters: 25,
    note: "5% en Súper todos los días desde 25L (10% en Quantium lunes y viernes).",
    accent: "#C8006E",
  },
  {
    id: "puma_pris",
    label: "Puma Pris QR",
    shortLabel: "Puma Pris",
    category: "app",
    brands: ["PUMA"],
    fuels: LIQUID_FUELS,
    discountPct: 10,
    capArs: 6000,
    capPeriod: "tope $6.000",
    days: [3],
    daysLabel: "Miércoles",
    note: "10% los miércoles en Súper, Max Premium e Ion Diésel pagando con QR Puma Pris.",
    accent: "#007A33",
  },
  // Bancos y MODO
  {
    id: "bna_modo",
    label: "BNA+ MODO (Crédito)",
    shortLabel: "BNA+ MODO",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 20,
    capArs: 10000,
    capPeriod: "tope $10.000/mes",
    days: [5],
    daysLabel: "Viernes",
    note: "20% los viernes con tarjetas Visa/Mastercard del Banco Nación vía BNA+ MODO.",
    accent: "#0B66C3",
  },
  {
    id: "macro_selecta",
    label: "Banco Macro MODO (Visa)",
    shortLabel: "Macro MODO",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 20,
    capArs: 20000,
    capPeriod: "hasta 30% Selecta",
    days: [3],
    daysLabel: "Miércoles",
    note: "20% los miércoles vía MODO con Visa Macro (hasta 30% en cartera Selecta).",
    accent: "#003B73",
  },
  {
    id: "galicia_modo",
    label: "Banco Galicia MODO / NFC",
    shortLabel: "Galicia MODO",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 15,
    capArs: 20000,
    capPeriod: "tope $20.000/mes",
    days: [1],
    daysLabel: "Lunes",
    note: "10% a 15% con Mastercard vía MODO o NFC (+10% extra para cuenta sueldo).",
    accent: "#F36C21",
  },
  {
    id: "santander_sorpresa",
    label: "Santander Sorpresa / MODO",
    shortLabel: "Santander",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 15,
    capArs: 20000,
    capPeriod: "tope $20.000/mes",
    days: [4],
    daysLabel: "Jueves",
    note: "15% los jueves para clientes adheridos pagando con Visa desde app o MODO.",
    accent: "#EC0000",
  },
  {
    id: "bbva_black",
    label: "BBVA Visa Black+ MODO",
    shortLabel: "BBVA MODO",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 20,
    capArs: 25000,
    capPeriod: "clientes Black+",
    days: [],
    daysLabel: "Todos los días",
    note: "20% todos los días con Visa Black+ BBVA pagando con MODO.",
    accent: "#004481",
  },
  {
    id: "icbc_sueldo",
    label: "ICBC Cuenta Sueldo",
    shortLabel: "ICBC",
    category: "banco",
    brands: ["YPF", "SHELL", "AXION", "PUMA"],
    fuels: ALL_FUELS,
    discountPct: 15,
    capArs: 15000,
    capPeriod: "tope $15.000/mes",
    days: [2],
    daysLabel: "Martes",
    note: "15% los martes para clientes con cuenta sueldo ICBC.",
    accent: "#B81D24",
  },
  // Billeteras
  {
    id: "personal_pay",
    label: "Personal Pay (vía App YPF)",
    shortLabel: "Personal Pay",
    category: "billetera",
    brands: ["YPF"],
    fuels: LIQUID_FUELS,
    discountPct: 10,
    capArs: 5000,
    capPeriod: "tope $5.000/op",
    days: [2],
    daysLabel: "Martes",
    note: "10% los martes vinculando Personal Pay dentro de App YPF.",
    accent: "#00B4D8",
  },
  {
    id: "uala_brubank",
    label: "Ualá / Brubank / Prex (App YPF)",
    shortLabel: "Ualá / Brubank",
    category: "billetera",
    brands: ["YPF"],
    fuels: LIQUID_FUELS,
    discountPct: 10,
    capArs: 5000,
    capPeriod: "tope ~$5.000/sem",
    days: [1],
    daysLabel: "Lunes",
    note: "10% los lunes en cargas realizadas desde App YPF con tarjetas fintech.",
    accent: "#6C3CE9",
  },
];

export interface AppliedPromoResult {
  applies: boolean;
  reasonIfNot: string | null;
  effectiveDiscountPct: number;
  grossTankCost: number;
  discountAmount: number;
  netTankCost: number;
  effectiveUnitPrice: number;
  hitCap: boolean;
}

export function evaluatePromoForBrand(params: {
  promo: PromoRule;
  brand: BrandId;
  fuel: FuelId;
  unitPrice: number;
  liters: number;
  dayOfWeek: DayOfWeek;
}): AppliedPromoResult {
  const { promo, brand, fuel, unitPrice, liters, dayOfWeek } = params;
  const grossTankCost = Math.round(unitPrice * liters);

  if (promo.id === "none" || promo.discountPct <= 0) {
    return {
      applies: false,
      reasonIfNot: null,
      effectiveDiscountPct: 0,
      grossTankCost,
      discountAmount: 0,
      netTankCost: grossTankCost,
      effectiveUnitPrice: unitPrice,
      hitCap: false,
    };
  }

  if (!promo.brands.includes(brand)) {
    return {
      applies: false,
      reasonIfNot: `Solo en ${promo.brands.join(", ")}`,
      effectiveDiscountPct: 0,
      grossTankCost,
      discountAmount: 0,
      netTankCost: grossTankCost,
      effectiveUnitPrice: unitPrice,
      hitCap: false,
    };
  }

  // Dynamic boost for Axion ON on Quantium Mon/Fri (10%) and Tarjeta 365 on V-Power (10%)
  let pct = promo.discountPct;
  if (
    promo.id === "axion_on" &&
    (fuel === "nafta_premium" || fuel === "gasoil_g3") &&
    (dayOfWeek === 1 || dayOfWeek === 5)
  ) {
    pct = 10;
  } else if (
    promo.id === "tarjeta_365" &&
    (fuel === "nafta_premium" || fuel === "gasoil_g3")
  ) {
    pct = 10;
  }

  if (!promo.fuels.includes(fuel)) {
    return {
      applies: false,
      reasonIfNot: "No aplica a este combustible",
      effectiveDiscountPct: 0,
      grossTankCost,
      discountAmount: 0,
      netTankCost: grossTankCost,
      effectiveUnitPrice: unitPrice,
      hitCap: false,
    };
  }

  if (promo.days.length > 0 && !promo.days.includes(dayOfWeek)) {
    return {
      applies: false,
      reasonIfNot: `Válido ${promo.daysLabel}`,
      effectiveDiscountPct: 0,
      grossTankCost,
      discountAmount: 0,
      netTankCost: grossTankCost,
      effectiveUnitPrice: unitPrice,
      hitCap: false,
    };
  }

  if (promo.minLiters && liters < promo.minLiters) {
    return {
      applies: false,
      reasonIfNot: `Mínimo ${promo.minLiters} L`,
      effectiveDiscountPct: 0,
      grossTankCost,
      discountAmount: 0,
      netTankCost: grossTankCost,
      effectiveUnitPrice: unitPrice,
      hitCap: false,
    };
  }

  const rawDiscount = Math.round((grossTankCost * pct) / 100);
  const hitCap = promo.capArs !== null && rawDiscount > promo.capArs;
  const discountAmount = hitCap && promo.capArs !== null ? promo.capArs : rawDiscount;
  const netTankCost = Math.max(0, grossTankCost - discountAmount);
  const effectiveUnitPrice =
    liters > 0 ? Math.round((netTankCost / liters) * 100) / 100 : unitPrice;

  return {
    applies: true,
    reasonIfNot: null,
    effectiveDiscountPct: pct,
    grossTankCost,
    discountAmount,
    netTankCost,
    effectiveUnitPrice,
    hitCap,
  };
}
