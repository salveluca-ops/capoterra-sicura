import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { randomInt } from "node:crypto";

export function hashPassword(password: string) {
  return hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function verificaPassword(hashSalvato: string, password: string) {
  try {
    return await verify(hashSalvato, password);
  } catch {
    return false;
  }
}

/** Password provvisoria leggibile, da comunicare al nuovo utente. */
export function generaPasswordProvvisoria() {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const parti = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => alfabeto[randomInt(alfabeto.length)]).join(""),
  );
  return parti.join("-");
}
