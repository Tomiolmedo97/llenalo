import { queryFuelComparison } from "@/lib/energia-api";
import { BRAND_ORDER } from "@/lib/fuel-types";
import { FuelComparatorApp } from "@/components/FuelComparatorApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await queryFuelComparison({
    fuel: "nafta_super",
    province: "ALL",
    locality: "ALL",
    schedule: "Diurno",
    freshness: "90d",
    brands: [...BRAND_ORDER],
    query: "",
    sort: "price_asc",
    userLat: null,
    userLng: null,
    limit: 150,
    forceRefresh: false,
  });

  return <FuelComparatorApp initialData={initialData} />;
}
