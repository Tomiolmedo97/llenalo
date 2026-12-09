import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Llenalo — Comparador de precios de combustibles en Argentina";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const logoBuf = readFileSync(
    join(process.cwd(), "public/logos/llenalo-mark.png")
  );
  const logoDataUri = `data:image/png;base64,${logoBuf.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F5F4F0",
          padding: "64px 72px",
          fontFamily: "system-ui, sans-serif",
          color: "#121212",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt="Llenalo"
              width={64}
              height={64}
              style={{ objectFit: "contain" }}
            />
            <div
              style={{
                fontSize: "40px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              Llenalo
            </div>
          </div>

          <div
            style={{
              fontSize: "20px",
              color: "#4D4D4D",
              fontWeight: 600,
            }}
          >
            llenalo-ar.vercel.app
          </div>
        </div>

        {/* Center editorial statement */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "70px",
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Compará el surtidor en las 24 provincias de Argentina.
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#4D4D4D",
              maxWidth: "920px",
            }}
          >
            Precios oficiales de YPF, Shell, Axion y Puma · Descuentos bancarios · Planificador de viaje · Histórico oficial.
          </div>
        </div>

        {/* Bottom 4-brand color bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #DDDCD6",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
            {[
              { name: "YPF", color: "#0052A5" },
              { name: "Shell", color: "#DD1D21" },
              { name: "Axion", color: "#C8006E" },
              { name: "Puma", color: "#007A33" },
            ].map((b) => (
              <div
                key={b.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                <div
                  style={{
                    width: "14px",
                    height: "14px",
                    borderRadius: "2px",
                    backgroundColor: b.color,
                  }}
                />
                <span>{b.name}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: "18px",
              fontWeight: 700,
              color: "#FF5100",
            }}
          >
            Datos oficiales · Secretaría de Energía
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
