// promppi.com Worker
// - /api/posts : 발행 시각이 지난 글만 목록·검색·페이지 단위로 돌려줌 (예약 발행)
// - ?lang=en   : 영어판이 있는 글만 영어 제목·태그·표지로 돌려줌 (본문은 /_data/en/)
// - /_data/*   : 아직 발행 전인 글 본문은 404
// - /m/<해시>.jpg : 개인 홈에서 승인한 글의 이미지 (KV)
// - /api/contact : Contact 폼 내용을 메일로 보냄 (받는 주소는 비밀 값 CONTACT_TO)
// - /p/<slug>  : 목록 화면 + 우측 패널

const INDEX = "/_data/index.json";

// 저장소의 글(index.json) + 개인 홈에서 승인한 글(D1). 번호가 같으면 D1 글을 쓴다
async function loadIndex(env, origin) {
  const res = await env.ASSETS.fetch(new Request(origin + INDEX));
  const data = res.ok ? await res.json() : {};
  const files = Array.isArray(data.posts) ? data.posts : [];
  let rows = [];
  try {
    rows = (await env.SITE.prepare("SELECT slug,num,title,publish_at,category,tags,cover,excerpt,substr(md,1,4000) text FROM posts WHERE publish_at<=?").bind(Date.now()).all()).results
      .map(({ publish_at, tags, ...r }) => ({ ...r, tags: JSON.parse(tags || "[]"), publishAt: new Date(publish_at).toISOString(), draft: false }));
  } catch (e) { console.error("D1", e.message); }
  const own = new Set(rows.map((r) => r.slug));
  for (const r of rows) r.en = files.find((f) => f.slug === r.slug)?.en;
  return rows.concat(files.filter((f) => !own.has(f.slug)));
}

const english = (p) => p.en && { ...p, ...p.en, cover: p.en.cover || p.cover };
const isPublished = (p, now) => !p.draft && Date.parse(p.publishAt) <= now;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const norm = (s) => (s || "").toString().toLowerCase().normalize("NFC");

// Contact 폼 → 메일. 답장하면 문의한 사람에게 가도록 replyTo 를 넣는다
async function contact(request, env, url) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (request.headers.get("origin") !== url.origin) return json({ error: "origin" }, 403);
  const { success } = await env.CONTACT_LIMIT.limit({ key: request.headers.get("cf-connecting-ip") || "local" });
  if (!success) return json({ error: "limit" }, 429);
  if (Number(request.headers.get("content-length")) > 40000) return json({ error: "invalid" }, 413);
  const b = await request.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "invalid" }, 400);
  if (b.website) return json({ ok: true }); // 사람 눈에 안 보이는 칸이 채워졌으면 봇
  const line = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  const email = line(b.email), name = line(b.name), message = String(b.message ?? "").trim();
  if (email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) || !name || name.length > 60 || !message || message.length > 5000) return json({ error: "invalid" }, 400);
  try {
    await env.EMAIL.send({
      from: { email: "promppi@promppi.com", name: "프롬삐 문의" },
      to: env.CONTACT_TO,
      replyTo: email,
      subject: `[프롬삐 문의] ${name}`,
      text: `담당자: ${name}\n답변 받을 이메일: ${email}\n\n${message}\n`,
    });
    return json({ ok: true });
  } catch (e) {
    console.error("contact", e.code, e.message);
    return json({ error: "send" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const now = Date.now();

    // www → 기본 주소
    if (url.hostname === "www.promppi.com") {
      url.hostname = "promppi.com";
      return Response.redirect(url.toString(), 301);
    }

    if (path === "/api/contact") return contact(request, env, url);

    // 글 목록 API
    if (path === "/api/posts") {
      const en = url.searchParams.get("lang") === "en";
      const all = (await loadIndex(env, url.origin))
        .filter((p) => isPublished(p, now) && (!en || p.en))
        .map((p) => (en ? english(p) : p))
        .sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));

      const q = norm(url.searchParams.get("q")).trim();
      const tag = url.searchParams.get("tag");
      if (url.searchParams.get("sort") === "old") all.reverse();
      const tags = [...new Set(all.flatMap((p) => p.tags || []))];
      let list = all;
      if (tag) list = list.filter((p) => (p.tags || []).includes(tag));
      if (q) {
        const words = q.split(/\s+/);
        list = list.filter((p) => {
          const hay = norm([p.num, p.title, p.excerpt, (p.tags || []).join(" "), p.text].join(" "));
          return words.every((w) => hay.includes(w));
        });
      }

      const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10));
      const limit = Math.min(30, Math.max(1, parseInt(url.searchParams.get("limit") || "12", 10)));
      const page = list.slice(offset, offset + limit).map(({ text, draft, en, ...rest }) => rest);
      return json({ tags, total: list.length, offset, limit, posts: page });
    }

    // 글 한 편 정보
    if (path.startsWith("/api/post/")) {
      const slug = decodeURIComponent(path.slice("/api/post/".length));
      const post = (await loadIndex(env, url.origin)).find((p) => p.slug === slug);
      if (!post || !isPublished(post, now)) return json({ error: "not_found" }, 404);
      const { text, draft, en, ...meta } = (url.searchParams.get("lang") === "en" && english(post)) || post;
      return json({ ...meta, lang: url.searchParams.get("lang") === "en" && en ? "en" : "ko" });
    }

    // 승인한 글의 이미지: 이름이 내용 해시라 오래 저장해도 된다
    const media = path.match(/^\/m\/([0-9a-f]{32})\.jpg$/);
    if (media) {
      const body = await env.MEDIA.get(media[1], "stream");
      if (!body) return new Response("Not found", { status: 404 });
      return new Response(body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
    }

    // 데이터 파일: 목록 원본은 비공개, 본문은 발행된 글만
    if (path.startsWith("/_data/")) {
      if (path === INDEX) return new Response("Not found", { status: 404 });
      const m = path.match(/^\/_data\/(posts|en)\/([^/]+)\.md$/);
      if (m) {
        const slug = decodeURIComponent(m[2]);
        const post = (await loadIndex(env, url.origin)).find((p) => p.slug === slug);
        if (!post || !isPublished(post, now)) return new Response("Not found", { status: 404 });
        const row = m[1] === "posts" && await env.SITE.prepare("SELECT md FROM posts WHERE slug=? AND publish_at<=?").bind(slug, now).first().catch(() => null);
        if (row) return new Response(row.md, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store" } });
        const res = await env.ASSETS.fetch(request);
        const out = new Response(res.body, res);
        out.headers.set("cache-control", "no-store");
        return out;
      }
      return env.ASSETS.fetch(request);
    }

    // 글 주소로 바로 들어와도 목록 화면 + 우측 분할 패널로 열림
    if (path.startsWith("/p/") || path === "/contact") {
      return env.ASSETS.fetch(new Request(url.origin + "/", request));
    }

    return env.ASSETS.fetch(request);
  },
};
