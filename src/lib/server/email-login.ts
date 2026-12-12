import { randomInt } from "node:crypto";
import { sql } from "./db";
import { sha256, type DbUser } from "./auth";

/** Codice di 6 cifre legato alla richiesta (il "poll" lo conosce solo il dispositivo che l'ha chiesta). */
export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}
export function codeHash(poll: string, code: string): string {
  return sha256(`${poll}:${code}`);
}

/** Descrizione breve del dispositivo che chiede l'accesso, mostrata nella pagina del link. */
export function deviceLabel(ua: string): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android"
    : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "dispositivo";
  const br = /EdgiOS|Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox"
    : /Safari\//.test(ua) ? "Safari" : /iPhone|iPad/.test(ua) ? "app matchday" : "browser";
  return `${os} · ${br}`;
}

/** Trova o crea l'utente per l'email confermata (o la collega all'account già aperto). */
export async function resolveEmailUser(email: string, linkUserId: string | null):
  Promise<{ userId: string; created?: boolean; linked?: boolean } | { error: "email_linked" }> {
  const db = sql();
  const [owner] = (await db`select * from users where email = ${email}`) as DbUser[];
  if (linkUserId) {
    if (owner && owner.id !== linkUserId) return { error: "email_linked" };
    await db`update users set email = ${email}, last_seen_at = now() where id = ${linkUserId}`;
    return { userId: linkUserId, linked: true };
  }
  if (owner) {
    await db`update users set last_seen_at = now() where id = ${owner.id}`;
    return { userId: owner.id };
  }
  const [u] = (await db`insert into users (email, name) values (${email}, ${email.split("@")[0]}) returning id`) as { id: string }[];
  return { userId: u.id, created: true };
}
