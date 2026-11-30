import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://frenchfries777.com";
const CHAT = "https://chat.frenchfries777.com";
const TAL = new Set(["taloric.frenchfries777.com", "trlc.frenchfries777.com", "frenchfries777mc.github.io"]);
const cors = (o: string) => ({
  "Access-Control-Allow-Origin": o,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (o: string, b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors(o), "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const o = origin === CHAT ? CHAT : ORIGIN;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(o) });
  if (req.method !== "POST") return json(o, { error: "method" }, 405);
  if (origin !== ORIGIN && origin !== CHAT) return json(o, { error: "origin" }, 403);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(o, { error: "auth" }, 401);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error: e1 } = await admin.auth.getUser(token);
  if (e1 || !u?.user?.email) return json(o, { error: "auth" }, 401);
  if (origin === CHAT) {
    // Taloric 로그인: chat 인증 화면에서 코드를 맞힌 뒤에만, 딱 한 번 표를 내줘요
    const b = await req.json().catch(() => ({}));
    const host = String(b?.host || "");
    if (b?.mode !== "tal" || !TAL.has(host)) return json(o, { error: "mode" }, 400);
    const { data: ok, error: e0 } = await admin.rpc("ff_tal_consume", { u: u.user.id, h: host });
    if (e0 || ok !== true) return json(o, { error: "code" }, 403);
  }
  const { data: l, error: e2 } = await admin.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  const t = l?.properties?.hashed_token;
  if (e2 || !t) return json(o, { error: "link" }, 500);
  return json(o, { t });
});
