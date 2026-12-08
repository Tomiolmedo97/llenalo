import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const CKAN_PACKAGE_URL =
  "https://datos.energia.gob.ar/api/3/action/package_show?id=precios-en-surtidor";
const FALLBACK_CSV_URL =
  "https://datos.energia.gob.ar/dataset/ae44cdea-0226-4a9d-8821-b32e719de6af/resource/3805dd67-4b26-456f-8d9f-261ccd37bb4a/download/precios_en_surtidor_resolucion_3142016_237.csv";

function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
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
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else if (ch === "\r") {
      if (i + 1 < len && csvText[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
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

function normalizeBrand(raw) {
  const u = raw.trim().toUpperCase();
  if (u === "YPF") return "YPF";
  if (u.includes("SHELL")) return "SHELL";
  if (u.includes("AXION")) return "AXION";
  if (u.includes("PUMA")) return "PUMA";
  return null;
}

function normalizeFuel(raw) {
  const l = raw.trim().toLowerCase();
  if (l.includes("nafta") && (l.includes("súper") || l.includes("super"))) return "nafta_super";
  if (l.includes("nafta") && l.includes("premium")) return "nafta_premium";
  if (l.includes("grado 2")) return "gasoil_g2";
  if (l.includes("grado 3")) return "gasoil_g3";
  if (l === "gnc") return "gnc";
  return null;
}

async function main() {
  let csvUrl = FALLBACK_CSV_URL;
  let datasetUpdatedAt = null;

  try {
    const pkgRes = await fetch(CKAN_PACKAGE_URL, {
      headers: { Accept: "application/json", "User-Agent": "NaftaAR-Sync/1.0" },
    });
    if (pkgRes.ok) {
      const pkg = await pkgRes.json();
      const resources = pkg.result?.resources ?? [];
      const active =
        resources.find(
          (r) =>
            r.format?.toUpperCase() === "CSV" &&
            r.name?.toLowerCase().includes("314/2016") &&
            !r.name?.toLowerCase().includes("histor")
        ) ??
        resources.find(
          (r) => r.format?.toUpperCase() === "CSV" && !r.name?.toLowerCase().includes("histor")
        );
      if (active?.url) csvUrl = active.url;
      datasetUpdatedAt = active?.last_modified ?? pkg.result?.metadata_modified ?? null;
    }
  } catch {
    // use fallback URL
  }

  console.log("Downloading official CSV:", csvUrl);
  const res = await fetch(csvUrl, { headers: { "User-Agent": "NaftaAR-Sync/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const csvText = await res.text();
  const rows = parseCsvRows(csvText);

  const header = rows[0].map((c) => c.trim().toLowerCase());
  const col = (name) => header.indexOf(name);

  // Store compact array tuples:
  // [stationId, stationName, address, locality, provinceRaw, brand, fuel, schedule, price, updatedAt, lat, lng]
  const deduped = new Map();
  for (let i = 1; i < rows.length; i++) {
    const c = rows[i];
    if (c.length < 16) continue;
    const brand = normalizeBrand(c[col("empresabandera")] ?? "");
    if (!brand) continue;
    const fuel = normalizeFuel(c[col("producto")] ?? "");
    if (!fuel) continue;

    const schedule =
      (c[col("tipohorario")] ?? "").trim().toLowerCase() === "nocturno"
        ? "Nocturno"
        : "Diurno";
    const price = Number.parseFloat((c[col("precio")] ?? "").replace(",", "."));
    if (!Number.isFinite(price)) continue;
    if (price < (fuel === "gnc" ? 150 : 400) || price > 15000) continue;

    const stationId = (c[col("idempresa")] ?? "").trim();
    if (!stationId) continue;

    const updatedAt = (c[col("fecha_vigencia")] ?? "").trim();
    const key = `${stationId}|${fuel}|${schedule}`;
    const prev = deduped.get(key);
    if (prev && prev[9] >= updatedAt) continue;

    const latRaw = Number.parseFloat(c[col("latitud")] ?? "");
    const lngRaw = Number.parseFloat(c[col("longitud")] ?? "");
    const validCoords =
      Number.isFinite(latRaw) &&
      Number.isFinite(lngRaw) &&
      latRaw >= -56 &&
      latRaw <= -21 &&
      lngRaw >= -74 &&
      lngRaw <= -53;

    deduped.set(key, [
      stationId,
      (c[col("empresa")] ?? "").trim(),
      (c[col("direccion")] ?? "").trim(),
      (c[col("localidad")] ?? "").trim(),
      (c[col("provincia")] ?? "").trim(),
      brand,
      fuel,
      schedule,
      price,
      updatedAt,
      validCoords ? Math.round(latRaw * 1e5) / 1e5 : null,
      validCoords ? Math.round(lngRaw * 1e5) / 1e5 : null,
    ]);
  }

  const snapshot = {
    datasetUpdatedAt,
    syncedAt: new Date().toISOString(),
    rows: Array.from(deduped.values()),
  };

  const outPath = resolve(process.cwd(), "src/data/official-snapshot.json");
  const rowsSerialized = JSON.stringify(snapshot.rows);

  if (existsSync(outPath)) {
    try {
      const prev = JSON.parse(readFileSync(outPath, "utf8"));
      if (
        prev.datasetUpdatedAt === snapshot.datasetUpdatedAt &&
        JSON.stringify(prev.rows) === rowsSerialized
      ) {
        console.log(
          `No changes detected (${snapshot.rows.length} records, dataset ${snapshot.datasetUpdatedAt}). Skipping write.`
        );
        return;
      }
    } catch {
      // overwrite if previous file cannot be parsed
    }
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(snapshot));
  console.log(`Wrote ${snapshot.rows.length} official records to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
