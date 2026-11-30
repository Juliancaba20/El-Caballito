import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Header, CONTENEDOR } from "@/components/header";
import { Footer } from "@/components/footer";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "El Caballito · La situación de la Argentina en datos", template: "%s · El Caballito" },
  description: "Inflación, pobreza, empleo, actividad, comercio exterior, dólar y más: la situación del país con datos oficiales.",
};

// Aplica el tema guardado (o el del sistema) antes de pintar, para evitar parpadeos.
const temaInicial = `try{var t=localStorage.getItem("tema");var d=t?t==="oscuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className={`${CONTENEDOR} flex-1 pb-16`}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
