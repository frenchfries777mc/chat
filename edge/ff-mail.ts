import { createClient } from "npm:@supabase/supabase-js@2";

// 이메일 인증 코드를 만들어 Resend로 보내요. chat 사이트와 계정 설정(2단계 인증 페이지)에서만 부를 수 있어요.
// 필요한 비밀 값: RESEND_API_KEY (Supabase > Edge Functions > Secrets)
const CHAT = "https://chat.frenchfries777.com";
const ORIGINS = [CHAT, "https://frenchfries777.com", "https://frenchfries777mc.github.io"];
const FROM = "Frenchfries777 <noreply@frenchfries777.com>";
const corsFor = (origin: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : CHAT,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const WHAT: Record<string, string> = {
  login: "로그인 인증",
  enroll: "이메일 인증 등록",
  change: "보안 설정 변경",
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const tpl = (title: string, desc: string, code: string, extra = "") => {
  const cells = code.split("").map((x) =>
    `<td style="width:46px;height:58px;background:#fdf8e8;border:1.5px solid #d4af37;border-radius:10px;text-align:center;font:700 30px/58px 'SF Mono',Menlo,Consolas,monospace;color:#111">${esc(x)}</td><td style="width:7px"></td>`
  ).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3f5;padding:24px 0;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:12px;padding:32px 28px;color:#111;border-top:4px solid #c9a227"><tr><td><p style="margin:0 0 24px;font-size:18px;font-weight:800;letter-spacing:-0.3px;color:#b8901c">🍟 Frenchfries777</p><p style="margin:0 0 8px;font-size:22px;font-weight:700">${title}</p>${extra}<p style="margin:0 0 20px;font-size:15px;color:#555;line-height:1.6">${desc}</p><table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>${cells}</tr></table><p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#888">본인이 요청하지 않았다면 이 메일은 무시해도 돼요. Frenchfries777은 인증 코드를 절대 먼저 물어보지 않아요.<br>© Frenchfries777 · frenchfries777.com</p></td></tr></table></td></tr></table>`;
};

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const cors = corsFor(origin);
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!ORIGINS.includes(origin)) return json({ error: "origin" }, 403);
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

  const where = purpose === "login" ? `<p style="margin:0 0 8px;font-size:15px;color:#555;line-height:1.6">${esc(host)} 에 로그인하려는 중이에요.</p>` : "";
  const html = tpl(`${WHAT[purpose]} 코드`, "아래 코드를 입력해 주세요. 코드는 5분 동안 쓸 수 있어요.", String(data.code), where);
  const text = `Frenchfries777 ${WHAT[purpose]} 코드: ${data.code}\n5분 안에 입력해 주세요. 본인이 한 요청이 아니라면 무시하고, 코드를 남에게 알려 주지 마세요.`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [data.email], subject: `[Frenchfries777] ${WHAT[purpose]} 코드`, html, text }),
  });
  if (!r.ok) {
    console.error("resend", r.status, (await r.text()).slice(0, 300));
    return json({ error: "send" }, 502);
  }
  // 코드는 응답에 넣지 않아요. 메일로만 가요
  return json({ ok: true, exp: data.exp });
});
