/** La build in linea: l'app la confronta con la sua per aggiornarsi da sola. */
export async function GET() {
  return Response.json(
    { build: process.env.NEXT_PUBLIC_BUILD_SHA ?? null },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
