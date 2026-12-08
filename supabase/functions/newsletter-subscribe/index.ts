import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const allowedOrigins = new Set([
  "https://libres.sbs",
  "https://www.libres.sbs",
  "http://localhost:5173",
]);

function json(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins.has(origin)) {
    return json({ ok: false, code: "origin_not_allowed" }, 403);
  }
  if (req.method === "OPTIONS") return json({ ok: true }, 200, origin);
  if (req.method !== "POST") return json({ ok: false, code: "method_not_allowed" }, 405, origin);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json({ ok: false, code: "unsupported_media_type" }, 415, origin);
  }

  try {
    const declaredLength = Number(req.headers.get("content-length") ?? 0);
    if (declaredLength > 4096) return json({ ok: false, code: "payload_too_large" }, 413, origin);
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 4096) {
      return json({ ok: false, code: "payload_too_large" }, 413, origin);
    }
    const body = JSON.parse(rawBody);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ ok: false, code: "invalid_payload" }, 400, origin);
    }
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    const expectedPublishableKey = publishableKeys.default ?? Deno.env.get("SUPABASE_ANON_KEY");
    if (!expectedPublishableKey || req.headers.get("apikey") !== expectedPublishableKey) {
      return json({ ok: false, code: "unauthorized" }, 401, origin);
    }

    const email = String(body?.email ?? "").trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return json({ ok: false, code: "invalid_email" }, 200, origin);
    }

    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const secretKey = secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!secretKey || !supabaseUrl) {
      console.error("Newsletter function is missing Supabase server credentials.");
      return json({ ok: false, code: "server_configuration" }, 500, origin);
    }

    const admin = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: existing, error: lookupError } = await admin
      .from("newsletter_subscribers")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) return json({ ok: true, duplicate: true, notificationSent: false }, 200, origin);

    const { count, error: countError } = await admin
      .from("newsletter_subscribers")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);
    if (countError) throw countError;
    if ((count ?? 0) >= 20) {
      return json({ ok: false, code: "capacity" }, 200, origin);
    }

    const { error: insertError } = await admin.from("newsletter_subscribers").insert({
      email,
      is_active: true,
      source: "comunicadores-libres",
      consented_at: new Date().toISOString(),
    });
    if (insertError) {
      if (String(insertError.message).includes("newsletter_capacity_reached")) {
        return json({ ok: false, code: "capacity" }, 200, origin);
      }
      if (insertError.code === "23505") {
        return json({ ok: true, duplicate: true, notificationSent: false }, 200, origin);
      }
      throw insertError;
    }

    let notificationSent = false;
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromAddress = Deno.env.get("RESEND_FROM_EMAIL");
    if (resendKey && fromAddress) {
      try {
        const notification = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddress,
            to: ["strategy@vilanovagroup.site"],
            subject: "Nueva suscripción al Radar de Comunicadores Libres",
            html: `<h2>Nueva suscripción al Radar</h2><p>Se registró este correo:</p><p><strong>${escapeHtml(email)}</strong></p><p>Fecha: ${new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}</p><p>Registro privado en Supabase · Comunicadores Libres.</p>`,
          }),
        });
        notificationSent = notification.ok;
        if (!notification.ok) console.error("Resend notification failed:", await notification.text());
      } catch (mailError) {
        console.error("Newsletter notification error:", mailError);
      }
    }

    return json({ ok: true, duplicate: false, notificationSent }, 200, origin);
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    return json({ ok: false, code: "internal_error" }, 500, origin);
  }
});
