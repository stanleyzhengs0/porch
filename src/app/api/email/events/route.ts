import { bounceEvent } from "@/lib/mail";

// Resend's webhook (MAIL-3): a signed event is taken (a bounce marks its address); anything forged, changed or unsigned is refused and changes nothing.
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > 65_536) return new Response(null, { status: 413 });
  try {
    return new Response(null, { status: (await bounceEvent(await req.text(), req.headers)) ? 204 : 401 });
  } catch (e) {
    console.error("email event not stored:", e);
    return new Response(null, { status: 503 }); // the database is down: Resend tries again
  }
}
