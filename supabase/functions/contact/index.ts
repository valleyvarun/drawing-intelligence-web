const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
};

const inbox = "drawing-intelligence@pm.me";
const confirmationFrom = "contact@drawing-intelligence.com";

function result(status: number, confirmationSent?: boolean) {
  return Response.json({ sent: status === 200, confirmationSent }, { status, headers: cors });
}

async function sendEmail(key: string, id: string, email: {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  text: string;
}) {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      body: JSON.stringify(email),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429) return 429;
    return response.ok && (await response.json())?.id ? 200 : 502;
  } catch {
    return 502;
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return result(405);

  const authorization = request.headers.get("Authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) return result(401);

  try {
    // Ask Supabase Auth for the current account. Never accept sender or recipient
    // addresses from the form, even when the gateway has validated a JWT.
    const url = Deno.env.get("SUPABASE_URL");
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const apikey = keys.default || Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !apikey) return result(503);

    const auth = await fetch(url + "/auth/v1/user", {
      headers: { authorization, apikey },
      signal: AbortSignal.timeout(10000),
    });
    if (auth.status === 429) return result(429);
    if (!auth.ok) return result(auth.status >= 500 ? 502 : 401);
    const user = await auth.json();
    if (!user?.id || user.is_anonymous || !user.email) return result(401);

    const body = await request.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 4000) return result(400);

    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return result(503);

    // Keep retries of the same submission separate from other users and emails.
    const submissionId = typeof body.submissionId === "string" && /^[a-f0-9-]{36}$/i.test(body.submissionId)
      ? body.submissionId : crypto.randomUUID();
    const id = "contact/" + user.id + "/" + submissionId;
    const status = await sendEmail(key, id + "/message", {
      from: Deno.env.get("CONTACT_FROM_EMAIL") || confirmationFrom,
      to: [inbox],
      reply_to: user.email,
      subject: "Drawing Intelligence contact form",
      text: "From " + user.email + "\n\n" + message,
    });
    if (status !== 200) return result(status);

    // The message is already sent even if the sender's copy fails.
    const confirmation = await sendEmail(key, id + "/confirmation", {
      from: confirmationFrom,
      to: [user.email],
      reply_to: inbox,
      subject: "Your message to Drawing Intelligence",
      text: `You sent the following message to ${inbox} from your Drawing Intelligence account (${user.email}).\n\n${message}`,
    });
    return result(200, confirmation === 200);
  } catch {
    // Keep credentials, account information, and provider errors out of responses.
    return result(502);
  }
});
