// FF Chat 커넥터: Notion 로그인 마무리(토큰 교환)와 페이지 검색 중계
// 비밀값: Supabase Edge Function Secrets 의 NOTION_CLIENT_SECRET (코드에는 넣지 않아요)
// 배포: Verify JWT 끔 (챗 주소에서 온 요청만 받아요)
const CHAT = "https://chat.frenchfries777.com";
const NOTION_CLIENT = "444d872b-594c-8179-bf41-0037df40aa03";
const REDIR = "https://chat.frenchfries777.com/connect/";
const cors = {
  "Access-Control-Allow-Origin": CHAT,
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const plain = (a: any): string => (Array.isArray(a) ? a.map((x) => x?.plain_text || "").join("") : "");
function titleOf(o: any): string {
  if (o?.object === "database") return plain(o.title);
  const p = o?.properties || {};
  for (const k of Object.keys(p)) if (p[k]?.type === "title") return plain(p[k].title);
  return "";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (req.headers.get("origin") !== CHAT) return json({ error: "origin" }, 403);
  const b = await req.json().catch(() => ({}));

  if (b?.a === "token") {
    const secret = Deno.env.get("NOTION_CLIENT_SECRET");
    if (!secret) return json({ error: "setup" }, 500);
    if (b.redirect_uri !== REDIR || typeof b.code !== "string" || b.code.length > 500) return json({ error: "bad" }, 400);
    const r = await fetch("https://api.notion.com/v1/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Basic " + btoa(NOTION_CLIENT + ":" + secret) },
      body: JSON.stringify({ grant_type: "authorization_code", code: b.code, redirect_uri: REDIR }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) return json({ error: "token" }, 400);
    return json({ token: j.access_token, ws: j.workspace_name || "" });
  }

  if (b?.a === "search") {
    if (typeof b.token !== "string" || b.token.length < 10 || b.token.length > 400) return json({ error: "bad" }, 400);
    const r = await fetch("https://api.notion.com/v1/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + b.token, "Notion-Version": "2022-06-28" },
      body: JSON.stringify({ query: String(b.q || "").slice(0, 100), page_size: 20, sort: { direction: "descending", timestamp: "last_edited_time" } }),
    });
    if (r.status === 401) return json({ error: "unauthorized" }, 401);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: "notion" }, 502);
    const results = (j.results || []).map((o: any) => ({
      id: o.id,
      title: titleOf(o),
      url: o.url,
      icon: o.icon?.type === "emoji" ? o.icon.emoji : "",
      edited: o.last_edited_time || "",
    })).filter((x: any) => typeof x.url === "string" && x.url.startsWith("https://"));
    return json({ results });
  }

  return json({ error: "action" }, 400);
});
