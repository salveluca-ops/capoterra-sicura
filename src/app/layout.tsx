import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Capoterra SiCura · Segnala un problema in città",
    template: "%s · Capoterra SiCura",
  },
  description:
    "Segnala in modo anonimo buche, perdite d'acqua, marciapiedi rotti e altri problemi nel territorio di Capoterra.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b5c8a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className="h-full">
      <body className="flex min-h-full flex-col">
        <a
          href="#contenuto"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Vai al contenuto
        </a>
        <header className="bg-mare-700 text-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 whitespace-nowrap text-lg font-bold no-underline">
              <svg aria-hidden viewBox="0 0 64 64" className="h-8 w-8">
                <rect width="64" height="64" rx="14" fill="#fff" fillOpacity=".15" />
                <path
                  d="M32 12c-8.3 0-15 6.5-15 14.6C17 37.5 32 52 32 52s15-14.5 15-25.4C47 18.5 40.3 12 32 12zm0 20a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z"
                  fill="#fff"
                />
              </svg>
              Capoterra SiCura
            </Link>
            <Link
              href="/segnala"
              className="whitespace-nowrap rounded-lg bg-sole-400 px-3 py-2 text-sm font-semibold text-slate-900 no-underline hover:brightness-95"
            >
              Segnala<span className="hidden sm:inline"> un problema</span>
            </Link>
          </div>
        </header>
        <main id="contenuto" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white text-sm text-slate-600">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5">
            <p>Capoterra SiCura · segnalazioni dei cittadini</p>
            <nav className="flex gap-4">
              <Link href="/privacy">Informativa privacy</Link>
              <Link href="/accesso">Area riservata</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
