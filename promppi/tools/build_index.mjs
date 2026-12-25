// 글(.md) 머리말을 읽어 public/_data/index.json 을 다시 만든다.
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

// 영어판: _data/en/<slug>.md (머리말 title·tags·cover·excerpt). 없으면 영어 목록에 나오지 않는다
const enDir = join(root, "public/_data/en");
function english(slug) {
  const file = join(enDir, `${slug}.md`);
  if (!existsSync(file)) return undefined;
  const { meta, body } = parseFront(readFileSync(file, "utf8"));
  if (!meta.title) throw new Error(`en/${slug}.md: title 없음`);
  return { title: meta.title, tags: Array.isArray(meta.tags) ? meta.tags : [], cover: meta.cover || "", excerpt: meta.excerpt || plain(body).slice(0, 160), text: plain(body).slice(0, 4000) };
}

const posts = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  const slug = f.replace(/\.md$/, "");
  const { meta, body } = parseFront(readFileSync(join(dir, f), "utf8"));
  for (const k of ["title", "publishAt"]) if (!meta[k]) throw new Error(`${f}: ${k} 없음`);
  if (Number.isNaN(Date.parse(meta.publishAt))) throw new Error(`${f}: publishAt 형식 오류 (예: 2026-12-24T09:00:00+09:00)`);
  posts.push({
    slug,
    num: meta.num || "",
    title: meta.title,
    publishAt: meta.publishAt,
    category: meta.category || "Prompt",
    tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? [meta.tags] : [],
    cover: meta.cover || "",
    excerpt: meta.excerpt || plain(body).slice(0, 160),
    draft: meta.draft === true,
    text: plain(body).slice(0, 4000),
    en: english(slug),
  });
}
posts.sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));
writeFileSync(join(root, "public/_data/index.json"), JSON.stringify({ updated: new Date().toISOString(), posts }, null, 1) + "\n");
console.log(`index.json: ${posts.length}개`);
for (const p of posts) console.log(`  ${p.publishAt}  ${p.draft ? "[초안] " : ""}${p.slug}`);
