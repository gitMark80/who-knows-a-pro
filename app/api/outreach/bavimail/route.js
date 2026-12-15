import { bavimailWebhook } from "@/lib/outreach/bavimail.mjs";
import { record } from "@/lib/outreach/delivery.mjs";

export async function POST(req) {
  if (Number(req.headers.get("content-length")) > 256000)
    return new Response(null, { status: 413 });
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req.body || []) {
      size += chunk.length;
      if (size > 256000) return new Response(null, { status: 413 });
      chunks.push(chunk);
    }
    return new Response(null, {
      status: await bavimailWebhook(Buffer.concat(chunks), req.headers, record),
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
