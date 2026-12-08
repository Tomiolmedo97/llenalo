const arsIntegerFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const arsDecimalFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("es-AR");

export function formatArs(value: number | null | undefined, decimals = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return decimals ? arsDecimalFormatter.format(value) : arsIntegerFormatter.format(Math.round(value));
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatDateTimeAr(isoOrSql: string | null | undefined): string {
  if (!isoOrSql) return "Sin fecha";
  const normalized = isoOrSql.includes("T") ? isoOrSql : isoOrSql.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrSql;
  const parts = new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Argentina/Buenos_Aires",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} ${get("hour")}:${get("minute")}`;
}

export function formatRelativeTime(isoOrSql: string | null | undefined): string {
  if (!isoOrSql) return "—";
  const normalized = isoOrSql.includes("T") ? isoOrSql : isoOrSql.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrSql;
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return "Recién";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Hace instantes";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Hace ${days} d`;
  return formatDateTimeAr(isoOrSql);
}
