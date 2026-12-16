import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { utenteCorrente } from "@/lib/auth/dal";

/** Allegato (il PDF del report) di un'email simulata, solo per gli amministratori. */
export async function GET(_req: Request, ctx: RouteContext<"/api/email-simulate/[id]">) {
  const u = await utenteCorrente();
  if (!u || u.ruolo !== "amministratore") return new Response("Accesso negato", { status: 403 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("Non trovata", { status: 404 });
  const [e] = await db
    .select({ nome: schema.emailSimulate.allegatoNome, tipo: schema.emailSimulate.allegatoTipo, dati: schema.emailSimulate.allegatoDati })
    .from(schema.emailSimulate)
    .where(eq(schema.emailSimulate.id, id));
  if (!e?.dati) return new Response("Non trovata", { status: 404 });
  return new Response(new Uint8Array(e.dati), {
    headers: {
      "Content-Type": e.tipo ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${(e.nome ?? "allegato").replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
