"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pt-16" role="alert">
      <h1 className="text-4xl font-semibold tracking-tight">Algo salió mal</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">No pudimos mostrar esta página. Pruebe de nuevo en unos instantes.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-lg bg-sky-strong px-5 py-3 font-medium text-on-sky">Reintentar</button>
    </div>
  );
}
