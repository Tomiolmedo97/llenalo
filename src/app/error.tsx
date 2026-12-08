"use client";

import { RefreshCw, WifiOff } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F6F3] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E4E4DF] bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-[#111315]">
          No pudimos conectar con el portal de Energía
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#68707C]">
          {error.message ||
            "El servidor de datos abiertos de la Secretaría de Energía (datos.energia.gob.ar) no respondió a tiempo."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#272B30]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reintentar ahora
        </button>
      </div>
    </main>
  );
}
