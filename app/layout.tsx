import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Header, CONTENEDOR } from "@/components/header";
import { Footer } from "@/components/footer";
import "./globals.css";

const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(sitio),
  openGraph: { type: "website", locale: "es_AR", siteName: "El Caballito" },
  title: { default: "El Caballito · La situación de la Argentina en datos", template: "%s · El Caballito" },
  description: "Inflación, pobreza, empleo, actividad, comercio exterior, dólar y más: la situación del país con datos oficiales.",
};

// Aplica el tema guardado (o el del sistema) antes de pintar, para evitar parpadeos.
const temaInicial = `try{var t=localStorage.getItem("tema");var d=t?t==="oscuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" suppressHydrationWarning className={GeistSans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-strong focus:px-4 focus:py-2 focus:text-on-sky">Saltar al contenido</a>
        <Header />
        <main id="contenido" tabIndex={-1} className={`${CONTENEDOR} flex-1 pb-16 outline-none`}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
