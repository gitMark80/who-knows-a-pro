import { isTestToken } from "@/lib/outreach/self-test.mjs";
import { unsubscribe } from "@/lib/outreach/delivery.mjs";
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "Content-Security-Policy":
    "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
};
export function GET(req) {
  if (isTestToken(new URL(req.url).searchParams.get("t") || ""))
    return new Response(
      '<meta name="viewport" content="width=device-width"><h1>Who Knows a Pro</h1><p>This private test leaves your email preferences unchanged.</p><form method="post"><button>Test unsubscribe</button></form>',
      { headers },
    );
  return new Response(
    '<meta name="viewport" content="width=device-width"><h1>Who Knows a Pro</h1><form method="post"><button>Unsubscribe from all marketing emails</button></form>',
    { headers },
  );
}
export async function POST(req) {
  const token = new URL(req.url).searchParams.get("t") || "";
  const ok = await unsubscribe(token);
  if (ok && isTestToken(token))
    return new Response(
      "Test unsubscribe recorded. Your email preferences are unchanged.",
      { headers },
    );
  return new Response(
    ok
      ? "You have been unsubscribed from all Who Knows a Pro marketing."
      : "Invalid unsubscribe link.",
    { headers, status: ok ? 200 : 400 },
  );
}
