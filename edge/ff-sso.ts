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
    // 이미 인증한 브라우저: 같은 사람이 전에 코드를 맞힌 브라우저면 코드를 다시 묻지 않아요
    const tr = String(b?.trust || "");
    const hash = async (x: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)))).map((c) => c.toString(16).padStart(2, "0")).join("");
    const okTr = /^[0-9a-f]{32,64}$/.test(tr);
    // 허브에서 이미 로그인한 사람(유효한 로그인 표를 들고 옴)은 코드를 다시 묻지 않아요
    let trusted = b?.login === true;
    if (okTr && !trusted) {
      const { data: t } = await admin.rpc("ff_tal_trust_ok", { u: u.user.id, h: await hash(tr) });
      trusted = t === true;
    }
    if (!trusted) {
      const { data: ok, error: e0 } = await admin.rpc("ff_tal_consume", { u: u.user.id, h: host });
      if (e0 || ok !== true) return json(o, { error: "code" }, 403);
      if (okTr) await admin.rpc("ff_tal_trust_add", { u: u.user.id, h: await hash(tr) }); // SQL이 아직 없으면 조용히 건너뜀
    }
  }
  const { data: l, error: e2 } = await admin.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  const t = l?.properties?.hashed_token;
  if (e2 || !t) return json(o, { error: "link" }, 500);
  return json(o, { t });
});
