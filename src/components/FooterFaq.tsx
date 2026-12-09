"use client";

import { useState } from "react";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "fuente",
    question: "¿De dónde salen los precios que muestra Llenalo?",
    answer:
      "Los valores provienen del portal de Datos Abiertos de la Secretaría de Energía de la Nación (Precios en Surtidor — Resolución 314/2016) para las 4 principales banderas del país: YPF, Shell, Axion Energy y Puma Energy, cubriendo las 24 jurisdicciones y la serie histórica mensual oficial desde 2023.",
  },
  {
    id: "vigencia",
    question: "¿Por qué se excluyen algunos registros y qué es «Vigencia: 90 días»?",
    answer:
      "El archivo oficial conserva declaraciones viejas de estaciones que no actualizaron sus pizarras desde años anteriores. Para evitar que esos precios desactualizados bajen artificialmente el promedio real, Llenalo filtra por defecto las estaciones con más de 90 días sin cambios y valores atípicos. Si querés ver el archivo completo, podés cambiar el selector a «30 días» o «Todas».",
  },
  {
    id: "ypf",
    question: "¿Por qué aparecen menos estaciones YPF que de otras banderas?",
    answer:
      "Aunque YPF tiene la red más extensa de Argentina (más de 1.500 bocas registradas), la Resolución 717/2025 derogó la obligatoriedad de reportar precios al portal estatal y YPF pasó a operar con micropricing dinámico por estación y franja horaria. Por eso, hoy una proporción menor de sus estaciones envía reportes recientes en comparación con Shell, Axion o Puma.",
  },
  {
    id: "descuentos",
    question: "¿Cómo funciona el selector «¿Con qué pagás hoy?» y los topes?",
    answer:
      "Elegís el día de la semana y tu app, banco o billetera (App YPF, Shell Box, ON Axion, Puma Pris, BNA+ MODO, Macro, Galicia, Santander, BBVA, ICBC, Personal Pay, entre otros). Llenalo aplica el porcentaje correspondiente, respeta el tope de reintegro de la promoción y recalcula automáticamente el precio efectivo por litro, la calculadora de tanque y el planificador de viaje.",
  },
  {
    id: "viaje",
    question: "¿Cómo calcula el planificador el costo de un viaje?",
    answer:
      "Toma la distancia estimada en ruta entre el origen y destino seleccionados (que podés ajustar manualmente en kilómetros), la divide por el consumo de tu vehículo (km/L) y multiplica los litros necesarios por el precio promedio de cada petrolera, aplicando tu promo activa. Además, compara el promedio entre ambas provincias para indicarte dónde conviene llenar el tanque.",
  },
  {
    id: "horarios",
    question: "¿Qué diferencia hay entre horario Diurno y Nocturno?",
    answer:
      "El sistema oficial registra precios diferenciados para la franja diurna y nocturna, ya que algunas estaciones y apps (como App YPF de 00 a 06 hs) aplican valores distintos de madrugada. Podés alternar entre Diurno y Nocturno en la barra de filtros para ver los precios exactos de cada franja.",
  },
  {
    id: "variacion",
    question: "¿Por qué el precio en mi estación puede diferir del promedio provincial?",
    answer:
      "Dentro de una misma provincia los valores en surtidor varían según la localidad, tasas viales municipales, costos logísticos, beneficios impositivos regionales (como en la Patagonia) y actualizaciones recientes. Para ver el valor puntual de una boca de expendio, buscala en la tabla o en el mapa interactivo y chequeá su fecha de vigencia.",
  },
];

export function FooterFaq() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div
      id="preguntas-frecuentes"
      className="grid grid-cols-1 gap-8 border-b border-obsidian-border pb-10 lg:grid-cols-12 lg:gap-12"
    >
      {/* Left Intro Column */}
      <div className="lg:col-span-4">
        <h2 className="font-display text-[26px] font-medium leading-[32px] tracking-[-0.025em] text-ink-on-dark sm:text-[32px] sm:leading-[38px]">
          Preguntas frecuentes
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-on-dark-secondary">
          Cómo obtenemos los precios oficiales, cómo se aplican los descuentos con tope y qué tener en cuenta al comparar estaciones en Argentina.
        </p>
      </div>

      {/* Right Swiss Hairline Accordion */}
      <div className="divide-y divide-obsidian-border border-y border-obsidian-border lg:col-span-8">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openId === item.id;
          const indexLabel = String(idx + 1).padStart(2, "0");

          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${item.id}`}
                className="flex w-full items-start justify-between gap-4 py-4 text-left transition-colors hover:bg-obsidian-hover"
              >
                <div className="flex items-baseline gap-3.5 pr-2">
                  <span className="shrink-0 font-mono text-[11px] font-bold text-signal-darkmode">
                    {indexLabel}
                  </span>
                  <span className="text-sm font-medium leading-snug text-ink-on-dark sm:text-[15px]">
                    {item.question}
                  </span>
                </div>

                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border font-mono text-xs font-bold transition-colors ${
                    isOpen
                      ? "border-signal bg-signal text-ink-on-dark"
                      : "border-obsidian-border-strong text-ink-on-dark"
                  }`}
                  aria-hidden="true"
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              {isOpen && (
                <div
                  id={`faq-panel-${item.id}`}
                  className="pb-5 pl-8 pr-6 text-xs leading-relaxed text-ink-on-dark-secondary sm:text-[13.5px] sm:leading-6"
                >
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
