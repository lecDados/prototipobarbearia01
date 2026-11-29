// versão 3
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("unauthorized", { status: 401 });
  }

  const { fila_id, slug, barbearia, evento } = await req.json();
  const vez = evento === "vez";

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT")!,
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: subs } = await supabase
    .from("push_inscricoes")
    .select("id, endpoint, p256dh, auth")
    .eq("fila_id", fila_id);

  const payload = JSON.stringify({
    title: vez ? "É a sua vez!" : "Você é o próximo!",
    body: vez
      ? `Pode vir! A ${barbearia} já pode te atender.`
      : `Vá se encaminhando para a ${barbearia}. Sua vez está chegando.`,
    url: `/fila/${slug}`,
  });

  let enviados = 0;
  const erros: { status?: number; msg: string }[] = [];
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
      );
      enviados++;
    } catch (e: any) {
      const msg = String(e?.body ?? e?.message ?? e).slice(0, 200);
      erros.push({ status: e?.statusCode, msg });
      console.error("push erro", e?.statusCode, msg);
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await supabase.from("push_inscricoes").delete().eq("id", s.id);
      }
    }
  }

  return new Response(
    JSON.stringify({ inscricoes: subs?.length ?? 0, enviados, erros }),
    { status: 200 },
  );
});
