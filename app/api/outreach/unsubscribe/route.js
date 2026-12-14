import { unsubscribe } from "@/lib/outreach/delivery.mjs";
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "Content-Security-Policy":
    "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
};
export function GET() {
  return new Response(
    '<meta name="viewport" content="width=device-width"><h1>Who Knows a Pro</h1><form method="post"><button>Unsubscribe from all marketing emails</button></form>',
    { headers },
  );
}
export async function POST(req) {
  const ok = await unsubscribe(new URL(req.url).searchParams.get("t") || "");
  return new Response(
    ok
      ? "You have been unsubscribed from all Who Knows a Pro marketing."
      : "Invalid unsubscribe link.",
    { headers, status: ok ? 200 : 400 },
  );
}
