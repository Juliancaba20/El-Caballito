import Link from "next/link";

export default function NoEncontrada() {
  return (
    <div className="pt-16">
      <h1 className="text-4xl font-semibold tracking-tight">No encontramos esa página</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">Puede que la dirección esté mal escrita o que la sección ya no exista.</p>
      <Link prefetch={false} href="/" className="mt-6 inline-block rounded-lg bg-sky-strong px-5 py-3 font-medium text-on-sky">Volver al inicio</Link>
    </div>
  );
}
