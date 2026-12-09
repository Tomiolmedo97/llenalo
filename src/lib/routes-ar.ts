export interface ArgentineCity {
  id: string;
  name: string;
  provinceKey: string;
  provinceLabel: string;
  lat: number;
  lng: number;
}

export const ARGENTINE_CITIES: ArgentineCity[] = [
  { id: "caba", name: "Buenos Aires (CABA)", provinceKey: "CAPITAL FEDERAL", provinceLabel: "CABA", lat: -34.6037, lng: -58.3816 },
  { id: "la-plata", name: "La Plata", provinceKey: "BUENOS AIRES", provinceLabel: "Buenos Aires", lat: -34.9205, lng: -57.9536 },
  { id: "mar-del-plata", name: "Mar del Plata", provinceKey: "BUENOS AIRES", provinceLabel: "Buenos Aires", lat: -38.0055, lng: -57.5426 },
  { id: "bahia-blanca", name: "Bahía Blanca", provinceKey: "BUENOS AIRES", provinceLabel: "Buenos Aires", lat: -38.7183, lng: -62.2663 },
  { id: "tandil", name: "Tandil", provinceKey: "BUENOS AIRES", provinceLabel: "Buenos Aires", lat: -37.3217, lng: -59.1332 },
  { id: "pinamar", name: "Pinamar / Costa Atlántica", provinceKey: "BUENOS AIRES", provinceLabel: "Buenos Aires", lat: -37.1079, lng: -56.8614 },
  { id: "rosario", name: "Rosario", provinceKey: "SANTA FE", provinceLabel: "Santa Fe", lat: -32.9442, lng: -60.6505 },
  { id: "santa-fe", name: "Santa Fe", provinceKey: "SANTA FE", provinceLabel: "Santa Fe", lat: -31.6107, lng: -60.6973 },
  { id: "cordoba", name: "Córdoba Capital", provinceKey: "CORDOBA", provinceLabel: "Córdoba", lat: -31.4201, lng: -64.1888 },
  { id: "carlos-paz", name: "Villa Carlos Paz", provinceKey: "CORDOBA", provinceLabel: "Córdoba", lat: -31.4241, lng: -64.4978 },
  { id: "mendoza", name: "Mendoza", provinceKey: "MENDOZA", provinceLabel: "Mendoza", lat: -32.8895, lng: -68.8458 },
  { id: "san-rafael", name: "San Rafael", provinceKey: "MENDOZA", provinceLabel: "Mendoza", lat: -34.6177, lng: -68.3301 },
  { id: "bariloche", name: "San Carlos de Bariloche", provinceKey: "RIO NEGRO", provinceLabel: "Río Negro", lat: -41.1335, lng: -71.3103 },
  { id: "neuquen", name: "Neuquén", provinceKey: "NEUQUEN", provinceLabel: "Neuquén", lat: -38.9516, lng: -68.0591 },
  { id: "salta", name: "Salta", provinceKey: "SALTA", provinceLabel: "Salta", lat: -24.7821, lng: -65.4232 },
  { id: "jujuy", name: "San Salvador de Jujuy", provinceKey: "JUJUY", provinceLabel: "Jujuy", lat: -24.1858, lng: -65.2995 },
  { id: "tucuman", name: "San Miguel de Tucumán", provinceKey: "TUCUMAN", provinceLabel: "Tucumán", lat: -26.8083, lng: -65.2176 },
  { id: "iguazu", name: "Puerto Iguazú", provinceKey: "MISIONES", provinceLabel: "Misiones", lat: -25.5991, lng: -54.5735 },
  { id: "posadas", name: "Posadas", provinceKey: "MISIONES", provinceLabel: "Misiones", lat: -27.3671, lng: -55.8961 },
  { id: "parana", name: "Paraná", provinceKey: "ENTRE RIOS", provinceLabel: "Entre Ríos", lat: -31.7413, lng: -60.5115 },
  { id: "corrientes", name: "Corrientes", provinceKey: "CORRIENTES", provinceLabel: "Corrientes", lat: -27.4692, lng: -58.8306 },
  { id: "san-juan", name: "San Juan", provinceKey: "SAN JUAN", provinceLabel: "San Juan", lat: -31.5375, lng: -68.5364 },
  { id: "san-luis", name: "San Luis", provinceKey: "SAN LUIS", provinceLabel: "San Luis", lat: -33.3017, lng: -66.3378 },
  { id: "puerto-madryn", name: "Puerto Madryn", provinceKey: "CHUBUT", provinceLabel: "Chubut", lat: -42.7692, lng: -65.0385 },
  { id: "calafate", name: "El Calafate", provinceKey: "SANTA CRUZ", provinceLabel: "Santa Cruz", lat: -50.3379, lng: -72.2648 },
  { id: "ushuaia", name: "Ushuaia", provinceKey: "TIERRA DEL FUEGO", provinceLabel: "Tierra del Fuego", lat: -54.8019, lng: -68.303 },
];

export interface PopularRoute {
  label: string;
  originId: string;
  destId: string;
  roadKm: number;
}

export const POPULAR_ROUTES: PopularRoute[] = [
  { label: "CABA → Mar del Plata", originId: "caba", destId: "mar-del-plata", roadKm: 415 },
  { label: "CABA → Rosario", originId: "caba", destId: "rosario", roadKm: 300 },
  { label: "CABA → Córdoba", originId: "caba", destId: "cordoba", roadKm: 700 },
  { label: "CABA → Mendoza", originId: "caba", destId: "mendoza", roadKm: 1050 },
  { label: "CABA → Bariloche", originId: "caba", destId: "bariloche", roadKm: 1580 },
  { label: "Córdoba → Mendoza", originId: "cordoba", destId: "mendoza", roadKm: 670 },
];

// Known real highway distances (km) between popular pairs
const KNOWN_ROAD_KM: Record<string, number> = {
  "caba|mar-del-plata": 415,
  "caba|pinamar": 360,
  "caba|tandil": 355,
  "caba|bahia-blanca": 640,
  "caba|la-plata": 60,
  "caba|rosario": 300,
  "caba|santa-fe": 470,
  "caba|cordoba": 700,
  "caba|carlos-paz": 735,
  "caba|mendoza": 1050,
  "caba|bariloche": 1580,
  "caba|neuquen": 1150,
  "caba|salta": 1480,
  "caba|tucuman": 1220,
  "caba|iguazu": 1290,
  "caba|puerto-madryn": 1310,
  "caba|ushuaia": 3060,
  "cordoba|rosario": 400,
  "cordoba|mendoza": 670,
  "cordoba|tucuman": 560,
  "cordoba|salta": 880,
  "cordoba|bariloche": 1520,
  "rosario|mar-del-plata": 715,
  "rosario|mendoza": 870,
  "mendoza|bariloche": 1210,
  "mendoza|san-juan": 170,
  "mendoza|san-luis": 260,
};

/**
 * Computes realistic Argentine road distance between two cities (uses exact highway table when available,
 * otherwise Haversine × 1.18 road-winding factor).
 */
export function estimateRoadKm(origin: ArgentineCity, dest: ArgentineCity): number {
  if (origin.id === dest.id) return 0;
  const k1 = `${origin.id}|${dest.id}`;
  const k2 = `${dest.id}|${origin.id}`;
  if (KNOWN_ROAD_KM[k1]) return KNOWN_ROAD_KM[k1];
  if (KNOWN_ROAD_KM[k2]) return KNOWN_ROAD_KM[k2];

  const R = 6371;
  const dLat = ((dest.lat - origin.lat) * Math.PI) / 180;
  const dLng = ((dest.lng - origin.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((origin.lat * Math.PI) / 180) *
      Math.cos((dest.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(15, Math.round((straightKm * 1.18) / 5) * 5);
}

export interface VehiclePreset {
  id: string;
  label: string;
  kmPerLiter: number;
  tankLiters: number;
}

export const VEHICLE_PRESETS: VehiclePreset[] = [
  { id: "moto", label: "Moto", kmPerLiter: 30, tankLiters: 14 },
  { id: "compacto", label: "Auto chico", kmPerLiter: 14.5, tankLiters: 45 },
  { id: "sedan", label: "Sedán / Hatch", kmPerLiter: 12, tankLiters: 50 },
  { id: "suv", label: "SUV", kmPerLiter: 9.5, tankLiters: 60 },
  { id: "pickup", label: "Pickup 4x4", kmPerLiter: 8.5, tankLiters: 75 },
];
