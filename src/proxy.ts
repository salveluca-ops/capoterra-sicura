import { NextResponse, type NextRequest } from "next/server";

/**
 * Controllo veloce: senza cookie di sessione l'area riservata rimanda al login.
 * La verifica vera (sessione valida, ruolo, competenze) avviene sul server
 * in ogni pagina e azione.
 */
export function proxy(req: NextRequest) {
  if (!req.cookies.has("cs_sessione")) {
    return NextResponse.redirect(new URL("/accesso", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/area-riservata/:path*"],
};
