import { NextRequest, NextResponse } from "next/server";
import { queryFuelComparison } from "@/lib/energia-api";
import { BRAND_ORDER, BrandId, FreshnessMode, FuelId, ScheduleType } from "@/lib/fuel-types";

export const dynamic = "force-dynamic";

const VALID_FUELS = new Set<FuelId>([
  "nafta_super",
  "nafta_premium",
  "gasoil_g2",
  "gasoil_g3",
  "gnc",
]);

const VALID_BRANDS = new Set<BrandId>(BRAND_ORDER);

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;

    const fuelParam = (sp.get("fuel") ?? "nafta_super") as FuelId;
    const fuel: FuelId = VALID_FUELS.has(fuelParam) ? fuelParam : "nafta_super";

    const province = (sp.get("province") ?? "ALL").trim().toUpperCase() || "ALL";
    const locality = (sp.get("locality") ?? "ALL").trim() || "ALL";

    const scheduleParam = sp.get("schedule");
    const schedule: ScheduleType =
      scheduleParam === "Nocturno" ? "Nocturno" : "Diurno";

    const freshnessParam = sp.get("freshness");
    const freshness: FreshnessMode =
      freshnessParam === "30d" || freshnessParam === "all"
        ? freshnessParam
        : "90d";

    const brandsParam = sp.get("brands");
    const brands: BrandId[] = brandsParam
      ? brandsParam
          .split(",")
          .map((b) => b.trim().toUpperCase() as BrandId)
          .filter((b) => VALID_BRANDS.has(b))
      : [...BRAND_ORDER];

    const query = sp.get("q") ?? "";
    const sortParam = sp.get("sort") ?? "price_asc";
    const sort =
      sortParam === "price_desc" ||
      sortParam === "distance" ||
      sortParam === "updated"
        ? sortParam
        : "price_asc";

    const latParam = sp.get("lat");
    const lngParam = sp.get("lng");
    const parsedLat = latParam ? Number.parseFloat(latParam) : Number.NaN;
    const parsedLng = lngParam ? Number.parseFloat(lngParam) : Number.NaN;
    const userLat = Number.isFinite(parsedLat) ? parsedLat : null;
    const userLng = Number.isFinite(parsedLng) ? parsedLng : null;

    const limitParam = Number.parseInt(sp.get("limit") ?? "120", 10);
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(limitParam, 10), 400)
      : 120;

    const forceRefresh = sp.get("refresh") === "1";

    const result = await queryFuelComparison({
      fuel,
      province,
      locality,
      schedule,
      freshness,
      brands,
      query,
      sort,
      userLat,
      userLng,
      limit,
      forceRefresh,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error inesperado al consultar los precios de combustibles.";
    return NextResponse.json(
      { error: message },
      { status: 502 }
    );
  }
}
