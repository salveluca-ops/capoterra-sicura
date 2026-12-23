import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { puoVedereTipologia, utenteCorrente } from "@/lib/auth/dal";

/** Le foto non sono pubbliche: le vede solo chi ha accesso alla segnalazione. */
export async function GET(_req: Request, ctx: RouteContext<"/api/foto/[id]">) {
  const { id } = await ctx.params;
  const u = await utenteCorrente();
  if (!u) return new Response("Accesso richiesto", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Non trovata", { status: 404 });

  const [riga] = await db
    .select({ dati: schema.foto.dati, tipoMime: schema.foto.tipoMime, tipologiaId: schema.segnalazioni.tipologiaId })
    .from(schema.foto)
    .innerJoin(schema.segnalazioni, eq(schema.segnalazioni.id, schema.foto.segnalazioneId))
    .where(eq(schema.foto.id, id));
  if (!riga || !puoVedereTipologia(u, riga.tipologiaId)) {
    return new Response("Non trovata", { status: 404 });
  }
  return new Response(new Uint8Array(riga.dati), {
    headers: {
      "Content-Type": riga.tipoMime,
      // Niente cache: dopo una sfocatura si deve vedere subito la foto nuova.
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
    },
  });
}
