"use client";

import { useEffect } from "react";
import { loadPeople, peopleReady } from "@/lib/people";
import { refreshPrefsView, usePrefs } from "@/lib/store";

/** Se segui atleti, carica il database esteso e ridisegna la pagina con le loro partite. */
export function PeopleLoader() {
  const [prefs] = usePrefs();
  const need = prefs.athletes.length > 0;
  useEffect(() => {
    if (!need || peopleReady()) return;
    loadPeople().then(() => refreshPrefsView());
  }, [need]);
  return null;
}
