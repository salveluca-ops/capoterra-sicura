import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Poppins } from "next/font/google";
import logo from "../../public/img/logo-alleanza-sardegna.png";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Capoterra SiCura · Persone, territorio, futuro",
    template: "%s · Capoterra SiCura",
  },
  description:
    "Segnala in modo anonimo buche, perdite d'acqua, marciapiedi rotti e altri problemi nel territorio di Capoterra.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#003a78",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`h-full ${poppins.variable}`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#contenuto"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Vai al contenuto
        </a>
        <header className="bg-mare-700 text-white shadow-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
            <Link href="/" className="flex min-w-0 items-center gap-3 no-underline">
              <Image
                src={logo}
                alt="Simbolo Alleanza Sardegna"
                width={52}
                height={52}
                priority
                className="h-11 w-11 shrink-0 rounded-full ring-2 ring-white/80 sm:h-13 sm:w-13"
              />
              <span className="min-w-0 leading-tight">
                <span className="block whitespace-nowrap text-lg font-bold tracking-tight sm:text-xl">
                  CAPOTERRA SiCura
                </span>
                <span className="hidden text-sm font-medium text-mare-200 sm:block">
                  Persone, territorio, futuro
                </span>
              </span>
            </Link>
            <Link
              href="/segnala"
              className="whitespace-nowrap rounded-lg bg-sabbia-200 px-3 py-2 text-sm font-semibold text-mare-800 no-underline hover:bg-sabbia-300"
            >
              Segnala<span className="hidden sm:inline"> un problema</span>
            </Link>
          </div>
        </header>
        <main id="contenuto" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t-4 border-sabbia-200 bg-mare-800 text-sm text-mare-100">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5">
            <p className="flex items-center gap-2">
              <Image src={logo} alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
              Capoterra SiCura · un&apos;iniziativa di Alleanza Sardegna
            </p>
            <nav className="flex gap-4 [&_a]:text-white">
              <Link href="/privacy">Informativa privacy</Link>
              <Link href="/accesso">Area riservata</Link>
            </nav>
          </div>
          <div className="border-t border-white/10">
            <p className="mx-auto max-w-5xl px-4 py-3 text-center text-xs tracking-wide text-mare-200">
              Powered by <span className="font-semibold text-white">SA Industrial<sup>™</sup></span>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
