import { createClient } from "npm:@supabase/supabase-js@2";

// 이메일 인증 코드를 만들어 Resend로 보내요. chat 사이트에서만 부를 수 있어요.
// 필요한 비밀 값: RESEND_API_KEY (Supabase > Edge Functions > Secrets)
const CHAT = "https://chat.frenchfries777.com";
const FROM = "Frenchfries777 <noreply@frenchfries777.com>";
const cors = {
  "Access-Control-Allow-Origin": CHAT,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const WHAT: Record<string, string> = {
  login: "로그인 인증",
  enroll: "이메일 인증 등록",
  change: "보안 설정 변경",
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (req.headers.get("origin") !== CHAT) return json({ error: "origin" }, 403);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "auth" }, 401);
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return json({ error: "nokey" }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error: e1 } = await admin.auth.getUser(token);
  if (e1 || !u?.user?.id) return json({ error: "auth" }, 401);

  const b = await req.json().catch(() => ({}));
  const purpose = String(b?.purpose || "");
  const host = String(b?.host || "");
  if (!WHAT[purpose]) return json({ error: "purpose" }, 400);

  const { data, error } = await admin.rpc("ff_mfa_issue", { u: u.user.id, p: purpose, h: host });
  if (error || !data?.code) {
    const m = String(error?.message || "");
    for (const k of ["wait", "limit", "noemail", "host", "purpose"]) if (m.includes(k)) return json({ error: k }, k === "wait" || k === "limit" ? 429 : 400);
    return json({ error: "issue" }, 500);
  }

  const where = purpose === "login" ? `<p style="margin:0 0 8px">${esc(host)} 에 로그인하려는 중이에요.</p>` : "";
  const html = `<div style="font:16px/1.6 system-ui,sans-serif;color:#111;max-width:420px">
<p style="margin:0 0 8px"><b>Frenchfries777 ${WHAT[purpose]} 코드</b></p>${where}
<p style="font:700 32px/1.2 ui-monospace,monospace;letter-spacing:6px;margin:12px 0">${data.code}</p>
<p style="margin:0;color:#555;font-size:14px">5분 안에 입력해 주세요. 본인이 한 요청이 아니라면 이 메일을 무시하고, 코드를 남에게 알려 주지 마세요.</p></div>`;
  const text = `Frenchfries777 ${WHAT[purpose]} 코드: ${data.code}\n5분 안에 입력해 주세요. 본인이 한 요청이 아니라면 무시하고, 코드를 남에게 알려 주지 마세요.`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [data.email], subject: `[Frenchfries777] ${WHAT[purpose]} 코드 ${data.code}`, html, text }),
  });
  if (!r.ok) {
    console.error("resend", r.status, (await r.text()).slice(0, 300));
    return json({ error: "send" }, 502);
  }
  // 코드는 응답에 넣지 않아요. 메일로만 가요
  return json({ ok: true, exp: data.exp });
});
