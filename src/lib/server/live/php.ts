/**
 * Lettore del formato «serialize» di PHP, quello dei file del live timing FIS.
 * Le lunghezze delle stringhe sono in byte: si lavora sul buffer, non sulla stringa JS.
 */
export type PhpValue = null | number | boolean | string | { [k: string]: PhpValue };

export function unserialize(buf: Uint8Array): PhpValue {
  const dec = new TextDecoder("utf-8");
  let p = 0;
  const until = (ch: number) => {
    const e = buf.indexOf(ch, p);
    if (e < 0) throw new Error("php: fine inattesa");
    const v = dec.decode(buf.subarray(p, e));
    p = e + 1;
    return v;
  };
  const SEMI = 59, COLON = 58;
  function value(): PhpValue {
    const t = String.fromCharCode(buf[p]);
    p += 2;
    switch (t) {
      case "N": return null;
      case "i": return parseInt(until(SEMI), 10);
      case "d": return parseFloat(until(SEMI));
      case "b": return until(SEMI) === "1";
      case "s": {
        const n = parseInt(until(COLON), 10);
        p += 1; // apice
        const s = dec.decode(buf.subarray(p, p + n));
        p += n + 2; // apice e punto e virgola
        return s;
      }
      case "a": {
        const n = parseInt(until(COLON), 10);
        p += 1; // {
        const o: { [k: string]: PhpValue } = {};
        for (let i = 0; i < n; i++) {
          const k = value();
          o[String(k)] = value();
        }
        p += 1; // }
        return o;
      }
      default:
        throw new Error(`php: tipo «${t}» non previsto`);
    }
  }
  return value();
}
