// promppi.com Worker
// - /api/posts : 발행 시각이 지난 글만 목록·검색·페이지 단위로 돌려줌 (예약 발행)
// - /_data/*   : 아직 발행 전인 글 본문은 404
// - /p/<slug>  : 목록 화면 + 우측 패널

const INDEX = "/_data/index.json";

async function loadIndex(env, origin) {
  const res = await env.ASSETS.fetch(new Request(origin + INDEX));
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.posts) ? data.posts : [];
}

const isPublished = (p, now) => !p.draft && Date.parse(p.publishAt) <= now;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const norm = (s) => (s || "").toString().toLowerCase().normalize("NFC");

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

    // 글 목록 API
    if (path === "/api/posts") {
      const all = (await loadIndex(env, url.origin))
        .filter((p) => isPublished(p, now))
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
      const page = list.slice(offset, offset + limit).map(({ text, draft, ...rest }) => rest);
      return json({ tags, total: list.length, offset, limit, posts: page });
    }

    // 글 한 편 정보
    if (path.startsWith("/api/post/")) {
      const slug = decodeURIComponent(path.slice("/api/post/".length));
      const post = (await loadIndex(env, url.origin)).find((p) => p.slug === slug);
      if (!post || !isPublished(post, now)) return json({ error: "not_found" }, 404);
      const { text, draft, ...meta } = post;
      return json(meta);
    }

    // 데이터 파일: 목록 원본은 비공개, 본문은 발행된 글만
    if (path.startsWith("/_data/")) {
      if (path === INDEX) return new Response("Not found", { status: 404 });
      const m = path.match(/^\/_data\/posts\/([^/]+)\.md$/);
      if (m) {
        const slug = decodeURIComponent(m[1]);
        const post = (await loadIndex(env, url.origin)).find((p) => p.slug === slug);
        if (!post || !isPublished(post, now)) return new Response("Not found", { status: 404 });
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
