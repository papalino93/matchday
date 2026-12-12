import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

/** Connessione al database (DATABASE_URL, pooled). */
export function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL non configurata");
    client = neon(url);
  }
  return client;
}

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);
