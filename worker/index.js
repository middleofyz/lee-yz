// lee-yz.com Worker (포트폴리오). 프롬삐 블로그는 promppi/ 폴더의 별도 Worker(promppi.com)
// - /?preview=1 : 목록에 unlisted 글까지 넣어 보는 확인용 화면
// - /api/posts : 발행 시각이 지난 글만 목록·검색으로 돌려줌 (예약 발행). kind=work(왼쪽) | info(오른쪽)
// - /_data/*   : 아직 발행 전인 글 본문은 404
// - /api/words : 씰짱백과 단어 모음(/words). 공개된 글의 단어만. 글이 공개되는 시각에 저절로 더해진다
// - /p/<slug>  : 목록 화면 + 우측 패널. unlisted 글은 주소로만 열리고 검색에 잡히지 않음

const INDEX = "/_data/index.json", WORDS = "/_data/words.json";

async function published(env, origin) {
  const res = await env.ASSETS.fetch(new Request(origin + INDEX));
  const posts = res.ok ? (await res.json()).posts : [];
  const now = Date.now();
  return posts.filter((p) => !p.draft && Date.parse(p.publishAt) <= now); // unlisted는 목록에서만 뺀다
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});
const norm = (s) => (s || "").toString().toLowerCase().normalize("NFC");
const strip = ({ text, draft, ...rest }) => rest;
const notFound = () => new Response("Not found", { status: 404 });
const decode = (s) => { try { return decodeURIComponent(s); } catch { return ""; } };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (url.hostname === "www.lee-yz.com") {
      url.hostname = "lee-yz.com";
      return Response.redirect(url.toString(), 301);
    }

    if (path === "/api/posts") {
      const all = (await published(env, url.origin)).filter((p) => !p.unlisted || url.searchParams.has("preview")).sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));
      if (url.searchParams.get("sort") === "old") all.reverse();
      const tags = [...new Set(all.flatMap((p) => p.tags))];
      const kind = url.searchParams.get("kind"), tag = url.searchParams.get("tag");
      const words = norm(url.searchParams.get("q")).split(/\s+/).filter(Boolean);
      const posts = all.filter((p) => {
        if (kind && p.kind !== kind) return false;
        if (tag && !p.tags.includes(tag)) return false;
        const hay = norm([p.num, p.title, p.excerpt, p.tags.join(" "), p.text].join(" "));
        return words.every((w) => hay.includes(w));
      });
      const dict = await env.ASSETS.fetch(new Request(url.origin + WORDS)), has = dict.ok ? await dict.json() : {};
      return json({ tags, posts: posts.map(strip), words: all.some((p) => has[p.slug]) }); // words: 단어 모음에 보일 단어가 있는지
    }

    if (path.startsWith("/api/post/")) {
      const slug = decode(path.slice("/api/post/".length));
      const post = (await published(env, url.origin)).find((p) => p.slug === slug);
      return post ? json(strip(post)) : json({ error: "not_found" }, 404);
    }

    if (path === "/api/words") {
      const res = await env.ASSETS.fetch(new Request(url.origin + WORDS));
      const all = res.ok ? await res.json() : {}, eps = [], words = [];
      for (const p of (await published(env, url.origin)).filter((p) => !p.unlisted && all[p.slug])) {
        const d = all[p.slug];
        eps.push({ name: d.name, cat: d.cat, cover: /^(https?:)?\//.test(p.cover) ? p.cover : "/" + p.cover, href: "/p/" + encodeURIComponent(p.slug) });
        for (const [w, m] of d.words) words.push([eps.length - 1, w, m]);
      }
      return json({ eps, words });
    }

    // 비슷한 글 6개: 같은 태그 > 같은 종류 > 겹치는 단어 순. 비공개 글에서는 비공개 글도 후보(공개 전 확인용)
    if (path.startsWith("/api/related/")) {
      const slug = decode(path.slice("/api/related/".length)), all = await published(env, url.origin);
      const me = all.find((p) => p.slug === slug);
      if (!me) return json({ posts: [] }, 404);
      const words = (p) => new Set(norm([p.title, p.excerpt, p.text].join(" ")).match(/[가-힣a-z]{2,}/g) || []);
      const mine = words(me);
      const score = (p) => p.tags.filter((t) => me.tags.includes(t)).length * 100 + (p.kind === me.kind ? 50 : 0) + Math.min(49, [...words(p)].filter((w) => mine.has(w)).length);
      const posts = all.filter((p) => p !== me && (me.unlisted || !p.unlisted)).map((p) => [score(p), p])
        .sort((a, b) => b[0] - a[0] || Date.parse(b[1].publishAt) - Date.parse(a[1].publishAt)).slice(0, 6).map(([, p]) => strip(p));
      return json({ posts });
    }

    // 데이터 파일: 목록 원본은 비공개, 본문은 발행된 글만
    if (path.startsWith("/_data/") && path !== "/_data/site.json") {
      const m = path.match(/^\/_data\/posts\/([^/]+)\.(?:md|json)$/);
      const slug = m && decode(m[1]);
      if (!slug || !(await published(env, url.origin)).some((p) => p.slug === slug)) return notFound();
      const res = await env.ASSETS.fetch(request);
      const out = new Response(res.body, res);
      out.headers.set("cache-control", "no-store");
      return out;
    }

    // 글 주소로 바로 들어와도 목록 화면 + 우측 분할 패널로 열림
    if (path.startsWith("/p/") || path === "/contact") {
      const res = await env.ASSETS.fetch(new Request(url.origin + "/", request));
      const slug = decode(path.slice(3));
      if (!(await published(env, url.origin)).some((p) => p.slug === slug && p.unlisted)) return res;
      const out = new Response(res.body, res);
      out.headers.set("x-robots-tag", "noindex");
      return out;
    }

    // 미리보기 주소(/?preview=1)는 검색에 잡히지 않게
    if (path === "/" && url.searchParams.has("preview")) {
      const res = await env.ASSETS.fetch(request), out = new Response(res.body, res);
      out.headers.set("x-robots-tag", "noindex");
      return out;
    }
    return env.ASSETS.fetch(request);
  },
};
