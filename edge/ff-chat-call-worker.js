// FF Chat 음성 통화 Worker (Cloudflare Realtime SFU 중계)
// 바인딩: 변수 APP_ID, SB_URL, SB_KEY(공개 키), TURN_ID, 비밀 APP_SECRET, TURN_KEY
// 로그인한 사용자가 그 방의 멤버일 때만 중계함. 비밀값은 브라우저로 나가지 않음
const ORIGINS = ["https://chat.frenchfries777.com", "https://frenchfries777mc.github.io"];
const API = "https://rtc.live.cloudflare.com/v1/apps/";

function cors(o) {
  return { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": "content-type, authorization", "Access-Control-Allow-Methods": "POST, PUT, OPTIONS", "Vary": "Origin" };
}
const J = (b, st, o) => new Response(JSON.stringify(b), { status: st || 200, headers: { ...cors(o), "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function member(env, tok, rid) {
  if (!tok || !/^[0-9a-f-]{36}$/.test(rid)) return false;
  const r = await fetch(env.SB_URL + "/rest/v1/rpc/ffc_is_member", {
    method: "POST",
    headers: { apikey: env.SB_KEY, Authorization: "Bearer " + tok, "Content-Type": "application/json" },
    body: JSON.stringify({ rid }),
  });
  if (!r.ok) return false;
  return (await r.json().catch(() => false)) === true;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    if (!ORIGINS.includes(origin)) return new Response("forbidden", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (req.method !== "POST" && req.method !== "PUT") return J({ error: "method" }, 405, origin);

    const url = new URL(req.url), rid = url.searchParams.get("rid") || "";
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!(await member(env, tok, rid))) return J({ error: "login" }, 401, origin);

    const p = url.pathname;
    let up = null;
    let m;
    if (req.method === "POST" && p === "/session/new") up = "sessions/new";
    else if (req.method === "POST" && (m = /^\/sessions\/([0-9a-f]{32,64})\/tracks\/new$/.exec(p))) up = "sessions/" + m[1] + "/tracks/new";
    else if (req.method === "PUT" && (m = /^\/sessions\/([0-9a-f]{32,64})\/renegotiate$/.exec(p))) up = "sessions/" + m[1] + "/renegotiate";
    else if (req.method === "PUT" && (m = /^\/sessions\/([0-9a-f]{32,64})\/tracks\/close$/.exec(p))) up = "sessions/" + m[1] + "/tracks/close";
    if (req.method === "POST" && p === "/turn") {
      try {
        const tr = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + env.TURN_ID + "/credentials/generate-ice-servers", { method: "POST", headers: { Authorization: "Bearer " + env.TURN_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 86400 }) });
        return new Response(await tr.text(), { status: tr.status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
      } catch (e) { return J({ error: "net" }, 502, origin); }
    }
    if (!up) return J({ error: "bad" }, 404, origin);

    const body = req.method === "POST" && up === "sessions/new" ? undefined : (await req.text()).slice(0, 60000);
    try {
      const r = await fetch(API + env.APP_ID + "/" + up, {
        method: req.method,
        headers: { Authorization: "Bearer " + env.APP_SECRET, "Content-Type": "application/json" },
        body,
      });
      const t = await r.text();
      return new Response(t, { status: r.status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
    } catch (e) {
      return J({ error: "net" }, 502, origin);
    }
  },
};
