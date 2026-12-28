// FF Chat 외부 커넥터 호출 중계
// 챗에서 명령을 실행하면 이 함수가 개발자가 등록한 요청 주소로 POST를 보내고 결과를 돌려줌
// 배포: Verify JWT 끔 (아래에서 로그인 토큰을 직접 확인함)
const CHAT = "https://chat.frenchfries777.com";
const cors = {
  "Access-Control-Allow-Origin": CHAT,
  "Access-Control-Allow-Headers": "content-type, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SB = { apikey: KEY, Authorization: "Bearer " + KEY };

function privateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const l = ip.toLowerCase();
    return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe8") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb") || l.startsWith("::ffff:");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return true;
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
}

async function safeUrl(u: string): Promise<URL | null> {
  let x: URL;
  try { x = new URL(u); } catch { return null; }
  if (x.protocol !== "https:" || x.username || x.password) return null;
  if (x.port && x.port !== "443") return null;
  const h = x.hostname.toLowerCase();
  if (!h.includes(".") || /^[0-9.]+$/.test(h) || h.includes(":") || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".localhost")) return null;
  try {
    const a = await Deno.resolveDns(h, "A").catch(() => [] as string[]);
    const b = await Deno.resolveDns(h, "AAAA").catch(() => [] as string[]);
    if (!a.length && !b.length) return null;
    if ([...a, ...b].some(privateIp)) return null;
  } catch { return null; }
  return x;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (req.headers.get("origin") !== CHAT) return json({ error: "origin" }, 403);

  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return json({ error: "login" }, 401);
  const ur = await fetch(URL_ + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
  if (!ur.ok) return json({ error: "login" }, 401);
  const user = await ur.json().catch(() => null);
  if (!user?.id) return json({ error: "login" }, 401);

  const b = await req.json().catch(() => ({}));
  const cid = String(b?.cid || "");
  const cmd = String(b?.cmd || "").slice(0, 20);
  if (!/^[0-9a-f-]{36}$/.test(cid) || !cmd) return json({ error: "bad" }, 400);
  const args: Record<string, string> = {};
  if (b?.args && typeof b.args === "object") {
    for (const k of Object.keys(b.args).slice(0, 10)) args[String(k).slice(0, 30)] = String(b.args[k]).slice(0, 500);
  }

  const cr = await fetch(`${URL_}/rest/v1/ffc_connectors?id=eq.${cid}&select=owner,endpoint,cmds,secret,status`, { headers: SB });
  const rows = await cr.json().catch(() => []);
  const c = Array.isArray(rows) ? rows[0] : null;
  if (!c) return json({ error: "notfound" }, 404);
  if (c.status !== "live" && c.owner !== user.id) return json({ error: "notfound" }, 404);
  if (!Array.isArray(c.cmds) || !c.cmds.some((x: any) => x?.name === cmd)) return json({ error: "cmd" }, 400);

  const target = await safeUrl(c.endpoint);
  if (!target) return json({ error: "endpoint" }, 400);

  let name = "";
  try {
    const pr = await fetch(`${URL_}/rest/v1/profiles?id=eq.${user.id}&select=display_name,username`, { headers: SB });
    const pj = await pr.json();
    name = pj?.[0]?.display_name || pj?.[0]?.username || "";
  } catch { /* 이름 없이 진행 */ }

  let r: Response;
  try {
    r = await fetch(target.toString(), {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", "X-FF-Secret": c.secret, "User-Agent": "FFChat-Connector/1" },
      body: JSON.stringify({ command: cmd, args, user: { id: user.id, name }, connector: cid }),
    });
  } catch {
    return json({ error: "timeout" }, 504);
  }
  if (r.status < 200 || r.status >= 300) return json({ error: "status", status: r.status }, 502);
  const raw = (await r.text()).slice(0, 100000);
  let j: any = null;
  try { j = JSON.parse(raw); } catch { /* 일반 텍스트로 처리 */ }
  let text = "", url = "", title = "";
  if (j && typeof j === "object") {
    text = typeof j.text === "string" ? j.text : "";
    url = typeof j.url === "string" ? j.url : "";
    title = typeof j.title === "string" ? j.title : "";
  } else {
    text = raw;
  }
  if (!/^https:\/\/[^\s]{1,500}$/.test(url)) url = "";
  text = text.slice(0, 1500);
  title = title.slice(0, 80);
  if (!text && !url) return json({ error: "empty" }, 502);
  return json({ ok: true, text, url, title });
});
