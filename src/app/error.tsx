"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="panel-surface w-full max-w-md rounded-md p-6 text-left">
        <h1 className="font-display text-xl font-bold text-ink">
          No pudimos conectar con el portal de Energía
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {error.message ||
            "El servidor de datos abiertos de la Secretaría de Energía (datos.energia.gob.ar) no respondió a tiempo."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center rounded-[4px] bg-obsidian px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-obsidian-raised"
        >
          Reintentar ahora
        </button>
      </div>
    </main>
  );
}
