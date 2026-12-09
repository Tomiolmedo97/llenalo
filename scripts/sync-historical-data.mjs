import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";

const CKAN_PACKAGE_URL =
  "https://datos.energia.gob.ar/api/3/action/package_show?id=precios-en-surtidor";
const FALLBACK_HIST_URL =
  "https://datos.energia.gob.ar/dataset/ae44cdea-0226-4a9d-8821-b32e719de6af/resource/d73d28c3-e8aa-45d6-a98c-ad38df501827/download/precios_historicos_290.csv";

function normalizeBrand(raw) {
  const u = (raw || "").trim().toUpperCase();
  if (u === "YPF") return "YPF";
  if (u.includes("SHELL")) return "SHELL";
  if (u.includes("AXION")) return "AXION";
  if (u.includes("PUMA")) return "PUMA";
  return null;
}

function normalizeFuel(raw) {
  const l = (raw || "").trim().toLowerCase();
  if (l.includes("nafta") && (l.includes("súper") || l.includes("super"))) return "nafta_super";
  if (l.includes("nafta") && l.includes("premium")) return "nafta_premium";
  if (l.includes("grado 2")) return "gasoil_g2";
  if (l.includes("grado 3")) return "gasoil_g3";
  if (l === "gnc") return "gnc";
  return null;
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        q = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      q = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

async function resolveHistoricalUrl() {
  try {
    const r = await fetch(CKAN_PACKAGE_URL, {
      headers: { Accept: "application/json", "User-Agent": "Llenalo-Sync/1.0" },
    });
    if (!r.ok) return { url: FALLBACK_HIST_URL, modified: null };
    const j = await r.json();
    const resources = j.result?.resources ?? [];
    const hist = resources.find(
      (x) => x.format?.toUpperCase() === "CSV" && x.name?.toLowerCase().includes("histor")
    );
    return {
      url: hist?.url || FALLBACK_HIST_URL,
      modified: hist?.last_modified || j.result?.metadata_modified || null,
    };
  } catch {
    return { url: FALLBACK_HIST_URL, modified: null };
  }
}

async function main() {
  const { url, modified } = await resolveHistoricalUrl();
  console.log("Streaming official historical CSV:", url);

  const res = await fetch(url, { headers: { "User-Agent": "Llenalo-Sync/1.0" } });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

  const rl = createInterface({
    input: Readable.fromWeb(res.body),
    crlfDelay: Infinity,
  });

  // Aggregate monthly prices (from 2024-01 onwards) using reservoir/running stats per (fuel|month|brand)
  // Using exact sum + count + outlier guard based on year sanity bounds
  let header = null;
  let col = null;
  let totalLines = 0;
  let matchedLines = 0;

  // Map: `${fuel}|${ym}|${brand}` -> { sum, count, min, max }
  const buckets = new Map();

  for await (const line of rl) {
    if (!line) continue;
    if (!header) {
      header = parseCsvLine(line).map((c) => c.trim().toLowerCase());
      col = {
        producto: header.indexOf("producto"),
        tipohorario: header.indexOf("tipohorario"),
        precio: header.indexOf("precio"),
        fecha_vigencia: header.indexOf("fecha_vigencia"),
        empresabandera: header.indexOf("empresabandera"),
        anio: header.indexOf("anio"),
        mes: header.indexOf("mes"),
      };
      console.log("Header columns:", col);
      continue;
    }

    totalLines++;
    // Fast pre-check before full CSV parse: keep only Diurno rows from 2023-2026
    if (!line.includes(",Diurno,")) continue;
    if (
      !line.includes("/2023 ") &&
      !line.includes("/2024 ") &&
      !line.includes("/2025 ") &&
      !line.includes("/2026 ") &&
      !line.includes("2023.0,") &&
      !line.includes("2024.0,") &&
      !line.includes("2025.0,") &&
      !line.includes("2026.0,")
    ) {
      continue;
    }

    const cols = parseCsvLine(line);
    if (cols.length <= Math.max(col.empresabandera, col.mes)) continue;

    const brand = normalizeBrand(cols[col.empresabandera]);
    if (!brand) continue;

    const fuel = normalizeFuel(cols[col.producto]);
    if (!fuel) continue;

    if ((cols[col.tipohorario] || "").trim() !== "Diurno") continue;

    // Read anio & mes columns (fallback to DD/MM/YYYY in fecha_vigencia)
    let year = Number.parseInt(cols[col.anio] || "", 10);
    let month = Number.parseInt(cols[col.mes] || "", 10);
    if (!Number.isFinite(year) || !Number.isFinite(month)) {
      const m = (cols[col.fecha_vigencia] || "").match(/(\d{2})\/(\d{2})\/(20\d{2})/);
      if (m) {
        month = Number.parseInt(m[2], 10);
        year = Number.parseInt(m[3], 10);
      }
    }
    if (year < 2023 || year > 2026 || month < 1 || month > 12) continue;
    const ym = `${year}-${String(month).padStart(2, "0")}`;

    const price = Number.parseFloat((cols[col.precio] || "").replace(",", "."));
    if (!Number.isFinite(price)) continue;
    // Reasonable sanity bounds by year/fuel to ignore corrupted typo entries
    const minValid = fuel === "gnc" ? 40 : year === 2023 ? 120 : 400;
    const maxValid = year === 2023 ? 1500 : 6000;
    if (price < minValid || price > maxValid) continue;

    matchedLines++;
    const key = `${fuel}|${ym}|${brand}`;
    let b = buckets.get(key);
    if (!b) {
      b = { sum: 0, count: 0 };
      buckets.set(key, b);
    }
    b.sum += price;
    b.count += 1;
  }

  console.log(`Processed ${totalLines} total lines, ${matchedLines} matched 2024-2026 records.`);

  const fuels = ["nafta_super", "nafta_premium", "gasoil_g2", "gasoil_g3", "gnc"];
  const brands = ["YPF", "SHELL", "AXION", "PUMA"];

  // Collect sorted months
  const monthsSet = new Set();
  for (const key of buckets.keys()) {
    monthsSet.add(key.split("|")[1]);
  }
  const months = Array.from(monthsSet).sort();

  const seriesByFuel = {};
  for (const fuel of fuels) {
    seriesByFuel[fuel] = months
      .map((month) => {
        const entry = { month };
        let overallSum = 0;
        let overallCount = 0;
        for (const brand of brands) {
          const b = buckets.get(`${fuel}|${month}|${brand}`);
          if (b && b.count >= 2) {
            const avg = Math.round(b.sum / b.count);
            entry[brand] = avg;
            overallSum += b.sum;
            overallCount += b.count;
          } else {
            entry[brand] = null;
          }
        }
        entry.avg = overallCount > 0 ? Math.round(overallSum / overallCount) : null;
        entry.samples = overallCount;
        return entry;
      })
      .filter((e) => e.avg !== null);
  }

  const output = {
    source: "Secretaría de Energía de la Nación — Precios Históricos (Res. 314/2016)",
    datasetModifiedAt: modified,
    syncedAt: new Date().toISOString(),
    totalRowsScanned: totalLines,
    matchedRows: matchedLines,
    seriesByFuel,
  };

  const outPath = resolve(process.cwd(), "src/data/historical-series.json");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log(`Saved historical series (${months.length} months) to ${outPath}`);
  console.log("Sample nafta_super last 6 months:", seriesByFuel.nafta_super.slice(-6));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
