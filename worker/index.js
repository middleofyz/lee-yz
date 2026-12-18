// lee-yz.com Worker
// - /promppi/api/posts : 발행 시각이 지난 글만 목록·검색·페이지 단위로 돌려줌 (예약 발행)
// - /promppi/_data/*   : 아직 발행 전인 글 본문은 404
// - /promppi/p/<slug>  : 글 화면(post.html)

const INDEX = "/promppi/_data/index.json";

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
    if (url.hostname === "www.lee-yz.com") {
      url.hostname = "lee-yz.com";
      return Response.redirect(url.toString(), 301);
    }

    if (path === "/promppi") return Response.redirect(url.origin + "/promppi/", 301);

    // 글 목록 API
    if (path === "/promppi/api/posts") {
      const all = (await loadIndex(env, url.origin))
        .filter((p) => isPublished(p, now))
        .sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));

      const q = norm(url.searchParams.get("q")).trim();
      const tag = url.searchParams.get("tag");
      let list = all;
      if (tag) list = list.filter((p) => (p.tags || []).includes(tag));
      if (q) {
        const words = q.split(/\s+/);
        list = list.filter((p) => {
          const hay = norm([p.title, p.excerpt, (p.tags || []).join(" "), p.text].join(" "));
          return words.every((w) => hay.includes(w));
        });
      }

      const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10));
      const limit = Math.min(30, Math.max(1, parseInt(url.searchParams.get("limit") || "12", 10)));
      const page = list.slice(offset, offset + limit).map(({ text, draft, ...rest }) => rest);
      return json({ total: list.length, offset, limit, posts: page });
    }

    // 글 한 편 정보
    if (path.startsWith("/promppi/api/post/")) {
      const slug = decodeURIComponent(path.slice("/promppi/api/post/".length));
      const post = (await loadIndex(env, url.origin)).find((p) => p.slug === slug);
      if (!post || !isPublished(post, now)) return json({ error: "not_found" }, 404);
      const { text, draft, ...meta } = post;
      return json(meta);
    }

    // 데이터 파일: 목록 원본은 비공개, 본문은 발행된 글만
    if (path.startsWith("/promppi/_data/")) {
      if (path === INDEX) return new Response("Not found", { status: 404 });
      const m = path.match(/^\/promppi\/_data\/posts\/([^/]+)\.md$/);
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
    if (path.startsWith("/promppi/p/") || path === "/promppi/contact") {
      return env.ASSETS.fetch(new Request(url.origin + "/promppi/", request));
    }

    return env.ASSETS.fetch(request);
  },
};
