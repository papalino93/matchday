import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pt-16 max-w-xl mx-auto text-center">
      <p className="font-display font-black text-7xl text-gold-tx">404</p>
      <h1 className="text-2xl font-black mt-3">Fuorigioco: questa pagina non esiste.</h1>
      <Link href="/" className="inline-block mt-6 rounded-full bg-gold text-deep font-display font-bold px-5 py-3">Torna a Oggi</Link>
    </div>
  );
}
