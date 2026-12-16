import { z } from "zod";

const testoFacoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Massimo ${max} caratteri`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const schemaSegnalazione = z.object({
  tipologiaId: z.coerce
    .number({ error: "Scegli la tipologia del problema" })
    .int()
    .positive("Scegli la tipologia del problema"),
  indirizzo: z
    .string({ error: "Indica l'indirizzo o la località" })
    .trim()
    .min(3, "Indica l'indirizzo o la località")
    .max(200, "Massimo 200 caratteri"),
  descrizione: testoFacoltativo(2000),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null)
    .pipe(z.email("Indirizzo email non valido").max(254).nullable()),
  privacy: z.literal("on", {
    error: "Per inviare devi dichiarare di aver letto l'informativa privacy",
  }),
});

export type DatiSegnalazione = z.infer<typeof schemaSegnalazione>;

export const schemaPassword = z
  .string()
  .min(12, "La password deve avere almeno 12 caratteri")
  .max(200);

/** Elenco di email separate da virgola, punto e virgola o a capo. */
export function analizzaEmails(testo: string): {
  valide: string[];
  errate: string[];
} {
  const voci = testo
    .split(/[\s,;]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  const valide: string[] = [];
  const errate: string[] = [];
  for (const v of voci) {
    if (z.email().safeParse(v).success) {
      if (!valide.includes(v)) valide.push(v);
    } else errate.push(v);
  }
  return { valide, errate };
}

export type StatoModulo = {
  ok?: boolean;
  messaggio?: string;
  errori?: Record<string, string[] | undefined>;
};

export function erroriDaZod(err: z.ZodError): Record<string, string[]> {
  return z.flattenError(err).fieldErrors as Record<string, string[]>;
}
