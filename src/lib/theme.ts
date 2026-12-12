/**
 * Tema del sito: chiaro, scuro o automatico (scelta del dispositivo, salvata in localStorage).
 * Automatico = scuro se il telefono è in modalità scura, e comunque di sera (dal tramonto alle 7).
 */
export type ThemeChoice = "light" | "dark" | "auto";
export const THEME_KEY = "matchday:theme";

// Codice eseguito nel <head> prima del primo disegno: niente lampo del tema sbagliato.
// Tramonto medio in Italia per mese (ora locale, decimale); il buio parte mezz'ora dopo.
export const THEME_SCRIPT = `(function(){try{
var S=[17,17.6,18.2,19.8,20.4,20.8,20.7,20.1,19.3,18.4,16.9,16.7];
function dark(c){if(c==="dark")return true;if(c==="light")return false;
if(matchMedia("(prefers-color-scheme: dark)").matches)return true;
var d=new Date(),h=d.getHours()+d.getMinutes()/60;return h>=S[d.getMonth()]+0.5||h<7;}
function apply(){var c=localStorage.getItem("${THEME_KEY}")||"auto";var t=dark(c)?"dark":"light";
var r=document.documentElement;r.dataset.theme=t;r.dataset.themeChoice=c;
var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].setAttribute("content",t==="dark"?"#070d18":"#ffffff");}
window.__mdTheme=apply;apply();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",apply);
setInterval(apply,60000);document.addEventListener("visibilitychange",apply);
}catch(e){}})();`;

export function readThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

const listeners = new Set<() => void>();

export function setThemeChoice(c: ThemeChoice) {
  try {
    if (c === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, c);
  } catch {
    /* modalità privata: vale solo per questa visita */
  }
  (window as { __mdTheme?: () => void }).__mdTheme?.();
  listeners.forEach((l) => l());
}

export function subscribeTheme(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === THEME_KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
