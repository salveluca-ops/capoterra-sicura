import "server-only";

/**
 * Verifica Cloudflare Turnstile, se configurato. Senza chiavi la verifica
 * viene saltata e restano il campo trappola e il limite di invii.
 */
export async function verificaAntibot(token: string | null): Promise<boolean> {
  const segreto = process.env.TURNSTILE_SECRET_KEY;
  if (!segreto) return true;
  if (!token) return false;
  try {
    const risposta = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret: segreto, response: token }),
      },
    );
    const esito = (await risposta.json()) as { success?: boolean };
    return esito.success === true;
  } catch {
    return false;
  }
}
