# CONTEXTO.md — Llenalo (`llenalo-ar.vercel.app`)

Documento de contexto técnico y de producto para continuar el desarrollo de **Llenalo** desde cualquier PC o sesión con agente.

---

## 1. Resumen del proyecto
- **Nombre de la app:** Llenalo
- **Objetivo:** Aplicación web responsive para comparar precios de combustibles en Argentina entre **YPF, Shell, Axion Energy y Puma Energy**, con filtro por las **24 provincias** y localidades, calculadora de tanque lleno, tabla detallada y mapa interactivo.
- **Repositorio GitHub:** `https://github.com/Tomiolmedo97/llenalo` (rama principal: `main`)
- **Producción en Vercel:**
  - URL principal: `https://llenalo-ar.vercel.app`
  - URL secundaria activa: `https://nafta-ar.vercel.app`
  - Proyecto Vercel: `llenalo` (`prj_GzwuzAtyri2j4JDwVT7s274lnDmt`)
  - Team Vercel: `tomiolmedo97s-projects` (`team_wv1QsliSsXqEmPKCPNmS8mSM`)
  - *(Nota: el subdominio exacto `llenalo.vercel.app` ya pertenece a otra cuenta en Vercel — error `409 owned-on-other-team` — por eso se asignó `llenalo-ar.vercel.app`).*
- **Deploy automático:** Cada `git push` a `main` dispara automáticamente un build y deploy a producción en Vercel.

---

## 2. Stack tecnológico
- **Framework:** Next.js `15.5` (App Router) + React `19` + TypeScript
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/postcss`) con sistema visual inspirado en `testmuai.com` definido en `@theme` (`src/app/globals.css`): lienzo cálido `#F5F4F0`, rieles verticales arquitectónicos `#DDDCD6`, interludios oscuros `#121212` / `#1D1D1D` con tokens dedicados de alto contraste WCAG AAA (`--color-ink-on-dark`, `--color-ink-on-dark-secondary`, `--color-ink-on-dark-muted`, `--color-signal-darkmode`, `--color-accent-darkmode`, `--color-obsidian-border`, todos ≥ 7:1 sobre oscuro), acento naranja señal `#FF5100` y grillas suizas de `0px`.
- **Tipografías:** `Fraunces` (serif editorial variable con optical sizing para títulos `h1`/`h2` y wordmark vía `--font-display`) + `Hanken Grotesk` (grotesca neutra fuera del top 10 para texto corrido y UI vía `--font-sans`) + `Space Mono` (precios, telemetría y tablas vía `--font-mono`), cargadas vía Google Fonts `<link>` en `src/app/layout.tsx`.
- **Mapa:** Leaflet (`leaflet`) cargado dinámicamente en cliente (`ssr: false`) con tiles gratuitos de OpenStreetMap (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`), `ResizeObserver` para tabs móviles y animaciones de fade/zoom desactivadas (`fadeAnimation: false`, `zoomAnimation: false`, `markerZoomAnimation: false`) para respuesta instantánea sin revelados artificiales.
- **Íconos y preview:** Set mínimo propio (`src/components/Icons.tsx`, 0 dependencia de Lucide en componentes), logo oficial propio de Llenalo (`public/logos/llenalo-mark.png`, `src/app/icon.png` y `src/app/apple-icon.png`), logos oficiales de las 4 petroleras en `public/logos/` y `og:image` dinámico `1200×630` en `src/app/opengraph-image.tsx`.

---

## 3. Fuente de datos, hallazgos y arquitectura actual

### Fuente oficial
- Portal de Datos Abiertos de la **Secretaría de Energía de la Nación**:
  - CKAN API: `https://datos.energia.gob.ar/api/3/action/package_show?id=precios-en-surtidor`
  - Dataset CSV vigente (~9.3 MB, >36.000 filas; `datastore_active: false`, se descarga el CSV directo).
  - Banderas filtradas: `YPF`, `SHELL C.A.P.S.A.` → `SHELL`, `AXION`, `PUMA`.
  - Combustibles normalizados: `nafta_super`, `nafta_premium`, `gasoil_g2`, `gasoil_g3`, `gnc`.
  - Horarios: `Diurno` y `Nocturno`.

### Hallazgos importantes (¡leer antes de tocar el backend!)
1. **Declaraciones históricas viejas en el CSV oficial:** el CSV de Energía conserva registros sin actualizar desde 2017–2025 junto con precios actuales. Por eso `src/lib/energia-api.ts` aplica por defecto un **filtro de vigencia de 90 días** respecto a la fecha más reciente del dataset + filtro de valores atípicos (`< 60%` o `> 165%` de la mediana vigente). El usuario puede cambiar entre `90d` (default), `30d` o `all`.
2. **Por qué figuran pocas YPF recientes:** la **Resolución 717/2025** derogó la obligatoriedad de informar de la Res. 314/2016 y además YPF pasó a operar con *micropricing* dinámico. En el CSV figuran **1.516 YPF totales** (584 en BA + CABA), pero solo **17** tienen precio informado en los últimos 90 días frente a 308 Shell, 206 Axion y 99 Puma.
3. **Bloqueo de `datos.energia.gob.ar` a servidores cloud (AWS/Vercel) y sin CORS:**
   - Desde una PC en Argentina, `datos.energia.gob.ar` responde normalmente en vivo.
   - Desde Vercel (`gru1` y `sfo1`), `datos.energia.gob.ar:443` da timeout (`UND_ERR_CONNECT_TIMEOUT`). Tampoco expone headers CORS (`Access-Control-Allow-Origin: null`).
   - **Solución implementada:** `src/lib/energia-api.ts` intenta conexión en vivo con fail-fast de 3 s; si falla, usa automáticamente el snapshot oficial local empaquetado en `src/data/official-snapshot.json` (`28.419` registros oficiales compactados) y marca `source.mode = "snapshot"` (badge `OFICIAL` en lugar de `EN VIVO`).
4. **Sincronización automatizada:**
   - Script local/CI: `npm run sync-data` (`scripts/sync-official-data.mjs`), que descarga el CSV oficial, compacta los registros y solo sobrescribe `src/data/official-snapshot.json` si hubo cambios reales.
   - Workflow de GitHub Actions: `.github/workflows/sync-precios.yml` (corre cada 6 horas y admite `workflow_dispatch`). **Pendiente confirmar** si los runners de GitHub (Azure) logran conectar a `datos.energia.gob.ar` o si también son bloqueados por IP.

---

## 4. Mapa de archivos del proyecto

```text
.
├── .github/workflows/sync-precios.yml   # Cron cada 6h + manual para sincronizar CSV oficial
├── public/logos/
│   ├── llenalo-mark.png                 # Isotipo oficial de Llenalo (PNG transparente recortado)
│   ├── ypf.svg                          # Logo oficial YPF
│   ├── shell.svg                        # Logo oficial Shell (con viewBox)
│   ├── axion.png                        # Logo oficial AXION energy (transparente)
│   └── puma.svg                         # Logo oficial Puma Energy
├── scripts/
│   ├── sync-official-data.mjs           # Descarga CSV oficial vigente y actualiza official-snapshot.json
│   └── sync-historical-data.mjs         # Streamea CSV histórico oficial (793 MB) -> historical-series.json (47 meses)
├── src/
│   ├── app/
│   │   ├── api/precios/route.ts         # GET /api/precios (filtros, vigencia, distancia, ordenamiento)
│   │   ├── apple-icon.png               # Ícono iOS/Apple Touch de Llenalo (180×180)
│   │   ├── error.tsx                    # Error boundary amigable
│   │   ├── globals.css                  # Tokens @theme (tipografía + paleta clara/oscura AAA), slider y estilos Leaflet
│   │   ├── icon.png                     # Favicon oficial de Llenalo (256×256)
│   │   ├── layout.tsx                   # Metadata, OpenGraph, fuentes (Fraunces, Hanken Grotesk, Space Mono)
│   │   ├── opengraph-image.tsx          # Tarjeta dinámica 1200×630 para previews en WhatsApp/X
│   │   └── page.tsx                     # SSR inicial (soporta ?provincia=CORDOBA)
│   ├── components/
│   │   ├── BrandComparisonCards.tsx     # 4 tarjetas de ranking por petrolera + medidor mín/prom/máx
│   │   ├── BrandLogo.tsx                # Contenedor de logos oficiales reales de las 4 marcas
│   │   ├── FooterFaq.tsx                # Acordeón interactivo de preguntas frecuentes en el footer oscuro
│   │   ├── FuelComparatorApp.tsx        # App principal: navbar, filtro 24 provincias, comando, lista/mapa
│   │   ├── HeroSpotlight.tsx            # Hero editorial + consola elevada "Mejor promedio hoy"
│   │   ├── HistoricalPriceChart.tsx     # Gráfico SVG interactivo oficial (6M/1A/2A/Todo) por bandera
│   │   ├── Icons.tsx                    # Set mínimo de íconos SVG propios (sin Lucide)
│   │   ├── LlenaloLogo.tsx              # Logo oficial de Llenalo (PNG) + wordmark Fraunces
│   │   ├── PaymentSelector.tsx          # Selector "¿Con qué pagás hoy?" (apps, bancos, billeteras y topes)
│   │   ├── StationMap.tsx               # Mapa Leaflet sin fade/zoom-anim, dots por marca, pines top-12 y HUD flotante
│   │   ├── StationTable.tsx             # Lista buscable/ordenable de estaciones + links Google Maps
│   │   ├── TankCalculator.tsx           # Interludio oscuro de brecha + calculadora de tanque sincronizada con promos
│   │   └── TripPlanner.tsx              # Planificador de viaje por rutas argentinas + tip de carga por provincia
│   ├── data/
│   │   ├── historical-series.json       # Serie histórica oficial mensual (2023–2026, 647.983 registros)
│   │   └── official-snapshot.json       # Snapshot oficial compacto (28.419 registros)
│   └── lib/
│       ├── energia-api.ts               # Parser RFC-4180 CSV, caché en memoria, fallback y agregaciones
│       ├── format.ts                    # Formateadores ARS y fecha determinista (America/Argentina/Buenos_Aires)
│       ├── fuel-types.ts                # Tipos y metadatos de marcas/combustibles
│       ├── promos.ts                    # Motor de descuentos argentinos (App YPF, Shell Box, ON, Pris, MODO/bancos)
│       └── routes-ar.ts                 # Ciudades, rutas populares y consumos de vehículos en Argentina
├── package.json
├── README.md
└── CONTEXTO.md                          # Este archivo
```

---

## 5. Cómo continuar desde otra PC

```bash
git clone https://github.com/Tomiolmedo97/llenalo.git
cd llenalo
npm install
npm run dev
```
Abrir `http://localhost:3000`.

### Comandos útiles
- `npm run dev`: servidor local (desde Argentina trae datos **en vivo** directo de `datos.energia.gob.ar`).
- `npm run build`: build de producción.
- `npx tsc --noEmit`: chequeo estricto de TypeScript.
- `npm run sync-data`: actualiza `src/data/official-snapshot.json` desde `datos.energia.gob.ar`.
- `npm run sync-historical`: regenera `src/data/historical-series.json` streameando el CSV histórico oficial.

---

## 6. Próximos pasos sugeridos (roadmap pendiente)
1. **Validar GitHub Actions (`sync-precios.yml`):** ejecutar `Run workflow` en GitHub para verificar si Azure llega a `datos.energia.gob.ar`. Si da timeout, implementar sincronizador desde IP argentina hacia **Vercel Blob**.
2. **Reportes colaborativos de precios (prioridad alta para cubrir YPF):** agregar base de datos (ej. Neon Postgres o Supabase desde Vercel Marketplace) para que los usuarios puedan cargar/actualizar precios de surtidor en tiempo real en cualquiera de las ~3.300 estaciones del país (especialmente las 1.516 YPF afectadas por la derogación de la Res. 314/2016 y el *micropricing*).
3. **PWA instalable + estaciones favoritas:** manifiesto web, caché offline y alertas de aumento para las estaciones habituales del usuario.
4. **Dominio definitivo:** actualmente la web corre en `https://llenalo-ar.vercel.app` (si más adelante comprás un dominio propio `.com.ar`, solo hay que vincularlo en Vercel y actualizar `metadataBase`).
