// 글(.md) 머리말을 읽어 public/_data/index.json 을 다시 만든다.
// kind: work(작업 포트폴리오, 왼쪽) | info(정보성 콘텐츠, 오른쪽)
// 글을 추가·수정한 뒤 `node tools/build_index.mjs` 실행 → 커밋·푸시.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public/_data/posts");

function parseFront(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) throw new Error("머리말(---) 없음");
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    let [, k, v] = kv;
    v = v.trim();
    if (v.startsWith("[") && v.endsWith("]")) v = v.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    else if (v === "true" || v === "false") v = v === "true";
    else v = v.replace(/^["']|["']$/g, "");
    meta[k] = v;
  }
  return { meta, body: m[2] };
}

const plain = (md) => md
  .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
  .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  .replace(/[#>*_`~\-]+/g, " ")
  .replace(/\s+/g, " ").trim();

// 정보성 글 템플릿(<slug>.json) 검사. 잘못된 채로 올라가지 않게 여기서 멈춘다
const LABS = [...readFileSync(join(root, "public/assets/labs.js"), "utf8").matchAll(/^  (\w+): \{$/gm)].map((m) => m[1]);
function guide(slug) {
  const f = join(dir, `${slug}.json`);
  if (!existsSync(f)) return false;
  const g = JSON.parse(readFileSync(f, "utf8")), bad = (m) => { throw new Error(`${slug}.json: ${m}`); };
  const has = (p) => existsSync(join(root, "public/assets/posts", slug, p));
  for (const k of ["start", "end"]) for (const [i, q] of (g[k] || []).entries()) {
    if (!q.q || !q.why || !(q.options?.length > 1) || !(q.answer in q.options)) bad(`${k} ${i + 1}번 문제의 q·options·answer·why 확인`);
    if (q.page > (g.slides || 0)) bad(`${k} ${i + 1}번 문제의 page가 슬라이드 장수보다 큼`);
    if (q.demo && !LABS.includes(q.demo)) bad(`${k} ${i + 1}번 문제의 demo '${q.demo}' 없음`);
    if (!q.demo) for (const f of [q.img, q.before, q.after]) if (f && !/^(https?:)?\//.test(f) && !has(f)) bad(`${f} 없음`);
  }
  if (g.pdf && !has(g.pdf)) bad(`${g.pdf} 없음`);
  for (let i = 1; i <= (g.slides || 0); i++) if (!has(`slides/${i}.jpg`)) bad(`slides/${i}.jpg 없음`);
  for (const t of g.try || []) if (!LABS.includes(t.type)) bad(`try 종류 '${t.type}' 없음 (${LABS.join(", ")})`);
  if (!g.start?.length && !g.end?.length && !g.try?.length && !g.pdf && !g.slides) bad("내용 없음");
  return true;
}

// 씰짱백과 편의 단어(<slug>.words.json) → _data/words.json. 공개 여부는 Worker가 글의 publishAt으로 거른다
const words = {};
function wordsOf(slug, meta) {
  const f = join(dir, `${slug}.words.json`);
  if (!existsSync(f)) { if (!meta.unlisted && /씰짱백과/.test(meta.title + [].concat(meta.tags || []).join())) console.warn(`  ! ${slug}: 단어 파일(${slug}.words.json)이 없어 단어 모음에 나오지 않음`); return; }
  const d = JSON.parse(readFileSync(f, "utf8"));
  if (!d.name || !d.cat || !d.words?.length || d.words.some((w) => w.length !== 2 || !w[0] || !w[1])) throw new Error(`${slug}.words.json: name·cat·words 확인`);
  if (!meta.cover) throw new Error(`${slug}.md: 단어 모음 썸네일로 쓸 cover 없음`);
  words[slug] = d;
}

const posts = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  const slug = f.replace(/\.md$/, "");
  const { meta, body } = parseFront(readFileSync(join(dir, f), "utf8"));
  for (const k of ["title", "publishAt"]) if (!meta[k]) throw new Error(`${f}: ${k} 없음`);
  if (Number.isNaN(Date.parse(meta.publishAt))) throw new Error(`${f}: publishAt 형식 오류 (예: 2026-12-24T09:00:00+09:00)`);
  if (!["work", "info"].includes(meta.kind)) throw new Error(`${f}: kind 는 work 또는 info`);
  wordsOf(slug, meta);
  posts.push({
    slug,
    kind: meta.kind,
    num: meta.num || "",
    title: meta.title,
    publishAt: meta.publishAt,
    tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? [meta.tags] : [],
    cover: meta.cover || "",
    excerpt: meta.excerpt || plain(body).slice(0, 160),
    draft: meta.draft === true,
    unlisted: meta.unlisted === true,
    guide: guide(slug),
    text: plain(body).slice(0, 4000),
  });
}
posts.sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));
writeFileSync(join(root, "public/_data/index.json"), JSON.stringify({ updated: new Date().toISOString(), posts }, null, 1) + "\n");
writeFileSync(join(root, "public/_data/words.json"), JSON.stringify(words) + "\n");
console.log(`index.json: ${posts.length}개, 단어: ${Object.values(words).reduce((n, d) => n + d.words.length, 0)}개`);
for (const p of posts) console.log(`  ${p.publishAt}  ${p.draft ? "[초안] " : ""}${p.unlisted ? "[주소로만] " : ""}${p.kind}  ${p.slug}`);
