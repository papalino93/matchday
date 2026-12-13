import type { SportEvent } from "./types";

/** Una persona del database esteso (data/people.json), caricato solo quando serve. */
export interface Person {
  id: string;
  name: string;
  sportId: string;
  italian: boolean;
  role?: string;
  born?: number;
  /** Squadre del catalogo (club, nazionale): seguirla mostra le loro partite. */
  teamIds?: string[];
  /** Club non presenti nel catalogo: solo da mostrare. */
  clubs?: string[];
  /** Competizioni a cui partecipa di solito (sport individuali). */
  compIds?: string[];
  /** Sesso, quando è noto: evita di proporre gare dell'altro sesso. */
  gender?: "f" | "m";
}

/** Sesso della gara dal titolo; null se mista, per entrambi o non detto. */
export function eventGender(e: SportEvent): "f" | "m" | null {
  const t = e.title;
  const f = /\b(femminil[ei]|donne|women|wta|ladies)\b/i.test(t);
  const m = /\b(maschil[ei]|uomini|men|atp)\b/i.test(t);
  return f && !m ? "f" : m && !f ? "m" : null;
}

/** Gara della sua disciplina senza lista iscritti: di solito c'è, ma non è confermato. */
export function usualEventFor(x: Person, e: SportEvent): boolean {
  if (!x.compIds?.includes(e.competitionId) || x.sportId !== e.sportId || e.homeId || e.athleteIds?.length) return false;
  if (x.italian && !e.italians) return false;
  const g = eventGender(e);
  return !(x.gender && g && g !== x.gender);
}

let byId: Record<string, Person> | null = null;
let list: Person[] = [];
let loading: Promise<Person[]> | null = null;
const listeners = new Set<() => void>();

export function loadPeople(): Promise<Person[]> {
  if (!loading) {
    loading = import("../../data/people.json")
      .then((m) => {
        list = (m.default ?? m) as unknown as Person[];
        byId = Object.fromEntries(list.map((p) => [p.id, p]));
        listeners.forEach((l) => l());
        return list;
      })
      .catch(() => {
        loading = null;
        return [];
      });
  }
  return loading;
}

export function peopleReady(): boolean {
  return byId !== null;
}
export function allPeople(): Person[] {
  return list;
}
export function personOf(id: string): Person | undefined {
  return byId?.[id];
}
export function onPeopleLoaded(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** La persona seguita che rende "tuo" questo evento (partita della sua squadra o gara della sua competizione). */
export function followedPersonFor(athletes: string[], e: SportEvent): Person | undefined {
  if (!byId || !athletes.length) return undefined;
  for (const id of athletes) {
    const x = byId[id];
    if (!x) continue;
    if (x.teamIds && ((e.homeId && x.teamIds.includes(e.homeId)) || (e.awayId && x.teamIds.includes(e.awayId)))) return x;
    if (usualEventFor(x, e)) return x;
  }
  return undefined;
}
