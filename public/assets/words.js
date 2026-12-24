// 씰짱백과 단어 모음. 공개 페이지(/words)와 개인 홈의 미리보기가 이 파일을 함께 쓴다
// 데이터: { eps: [{ name, cat, cover, href }], words: [[eps 번호, 단어, 뜻(줄은 ^로 나눔)]], all? }
//   공개 페이지는 /api/words — 공개된 글의 단어만 온다. all이면 단어가 없는 분류도 보인다(미리보기)
(() => {
  // 분류 순서와 종이 색 (색 이름은 style.css 팔레트)
  const CATS = [
    ["디자인", "yellow"], ["사진·영상", "blue-light"], ["글쓰기", "red-light"], ["마케팅", "orange"], ["판매", "green"], ["회사 업무", "gray-light"],
    ["돈·계약", "green-light"], ["취업·공부", "purple-light"], ["AI·개발", "blue", 1], ["일상생활", "orange-light"], ["기타", "gray-soft"],
  ];
  const ALL = "종합", HUE = new Map(CATS.map(([c, h]) => [c, h])); // 맨 위 검정 종이: 모든 분류의 단어. 검색 결과도 여기에 나온다
  const TILT = [.45, -.55, .5, -.35, .6, -.6, .35, -.5, .55, -.4, .5, -.45]; // 도
  const PEEK = 5; // 접힌 종이에 미리 그려 두는 줄 수
  const STEP = 40; // 펼친 종이는 이만큼씩, 아래로 내려가면 이어서 그린다(수천 줄을 한꺼번에 그리면 느림)
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/\s+/g, "");
  const CHO = "ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ";
  const bare = (w) => w.replace(/^[^0-9a-z가-힣]+/i, "") || w;
  const initial = (w) => { const c = bare(w)[0], n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : /[a-z]/i.test(c) ? c.toUpperCase() : "0–9"; };
  const rank = (i) => i === "0–9" ? 2 : /[A-Z]/.test(i) ? 1 : 0; // ㄱ–ㅎ → A–Z → 숫자
  const coll = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });
  const el = (tag, cls, html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

  const root = document.body, sp = new URLSearchParams(location.search);
  let q = sp.get("q") || "", open = sp.get("cat") || "", sheets = [], EPS = [];

  // 같은 분류에 같은 단어가 여러 편이면 한 줄로 묶고 썸네일을 나란히 둔다
  const css = (w) => w.replace(/^([a-z-]+)\s*:\s+(?=[a-z\d])/, "$1: "); // 'text-wrap : balance' → 'text-wrap: balance'
  function group({ eps, words }) {
    const by = new Map([ALL, ...HUE.keys()].map((c) => [c, new Map()]));
    for (const [e, raw, mean] of words) {
      const word = css(raw), m = word.match(/^(.*?)\s*\(([^()]+)\)$/), k = norm(m && m[1] ? m[1] : word);
      for (const c of [ALL, HUE.has(eps[e].cat) ? eps[e].cat : "기타"]) {
        const M = by.get(c);
        if (!M.has(k)) M.set(k, { w: m && m[1] ? m[1] : word, en: m && m[1] ? m[2] : "", of: [] });
        M.get(k).of.push({ e, raw, mean: String(mean).split("^").map((s) => s.trim()).filter(Boolean) });
      }
    }
    return [[ALL, "ink", 1], ...CATS].map(([cat, color, dark], i) => {
      const L = [...by.get(cat).values()].map((r) => ({ ...r, ini: initial(r.w), key: bare(r.w).replace(/(\d),(?=\d)/g, "$1"), hay: norm([r.w, r.en, ...r.of.flatMap((o) => [...o.mean, eps[o.e].name])].join(" ")) }));
      L.sort((a, b) => rank(a.ini) - rank(b.ini) || coll.compare(a.key, b.key));
      return { cat, color, dark, tilt: TILT[i], L };
    });
  }

  const hl = (s) => { const t = esc(s), w = q.trim() && esc(q.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return w ? t.replace(new RegExp(w, "gi"), "<mark>$&</mark>") : t; };
  function row(r, prev) {
    const d = el("div", "row" + (prev?.ini === r.ini ? "" : " first"), `
      <span class="ini">${prev?.ini === r.ini ? "" : r.ini}</span>
      <span class="w" tabindex="0">${hl(r.w)}${r.en ? `<small>${hl(r.en)}</small>` : ""}</span>
      <span class="m">${hl(r.of[0].mean.map((m) => /[.?!]"?$/.test(m) ? m : m + ".").join(" "))}</span>
      <span class="eps">${r.of.map(({ e }) => { const p = EPS[e]; return `<a href="${esc(p.href)}" data-e="${e}" style="--h:var(--${HUE.get(p.cat) || HUE.get("기타")})" aria-label="${esc(p.name)}"${/^https?:/.test(p.href) ? ` target="_blank" rel="noopener"` : ""}><img src="${esc(p.thumb || p.cover)}" alt="" decoding="async" width="64" height="36" loading="lazy"></a>`; }).join("")}</span>`);
    d.data = r;
    window.onWordsRow?.(d, r, EPS); // 미리보기에서만: 검토할 단어 고르기 칸
    return d;
  }

  function fill(s, full) {
    const key = full + "|" + (full ? q : ""); if (s.key === key) return; s.key = key; // 달라진 종이만 다시 그린다
    const L = full && q ? s.L.filter((r) => r.hay.includes(norm(q))) : s.L;
    s.hit = L.length; s.show = L;
    s.rows.replaceChildren(...L.slice(0, full ? STEP : PEEK).map((r, i) => row(r, L[i - 1])));
    if (full) more(s);
  }

  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); more(sheets.find((s) => s.rows === e.target.parentElement), true); } }, { rootMargin: "1500px 0px" });
  function more(s, add) {
    if (!s) return;
    const n = s.rows.childElementCount, L = s.show;
    if (add) s.rows.append(...L.slice(n, n + STEP).map((r, i) => row(r, L[n + i - 1])));
    if (s.rows.childElementCount < L.length) io.observe(s.rows.lastElementChild);
  }

  function draw() {
    let any = 0;
    for (const s of sheets) {
      const on = q ? s.cat === ALL : s.cat === open;
      fill(s, on);
      s.el.hidden = q ? !on || !s.hit : !s.L.length && !s.keep;
      s.el.classList.toggle("open", on && s.hit > 0);
      s.el.classList.toggle("none", !s.L.length);
      s.btn.setAttribute("aria-expanded", on);
      if (!s.el.hidden) any++;
    }
    empty.hidden = any > 0;
    empty.textContent = q ? "검색 결과가 없어요." : "아직 올라온 단어가 없어요.";
    hide();
  }

  function url() {
    const p = new URLSearchParams(); if (q) p.set("q", q); if (open) p.set("cat", open);
    history.replaceState(null, "", location.pathname + (p.size ? "?" + p : ""));
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  function toggle(s) {
    if (q || !s.L.length) return;
    arm(null); block = s.cat === open ? s : null;
    const was = open, old = sheets.find((x) => x.cat === was), y0 = s.el.offsetTop;
    const from = s.rows.offsetHeight;
    open = was === s.cat ? "" : s.cat;
    if (old && old !== s) { const h = old.el.offsetTop < s.el.offsetTop; draw(); if (h) scrollBy({ top: s.el.offsetTop - y0, behavior: "instant" }); } else draw();
    url();
    if (open) {
      if (!still.matches) s.rows.animate([{ height: from + "px" }, { height: Math.min(s.rows.offsetHeight, innerHeight) + "px" }], { duration: 480, easing: "cubic-bezier(.2,.7,.2,1)" });
      scrollTo({ top: s.el.offsetTop, behavior: still.matches ? "auto" : "smooth" });
    } else if (scrollY > s.el.offsetTop) scrollTo({ top: s.el.offsetTop - 80, behavior: "instant" });
  }

  /* 접힌 종이에 마우스를 3초 올려 두면 펼친다. 화면을 넘기는 중이면 다시 센다 */
  let wait = null, timer, block = null; // block: 방금 접은 종이는 마우스가 나갔다 와야 다시 센다
  function arm(s) {
    clearTimeout(timer); wait?.el.classList.remove("wait"); wait = null;
    if (!s || q || s === block || !s.L.length || s.cat === open) return;
    wait = s; void s.el.offsetWidth; s.el.classList.add("wait");
    timer = setTimeout(() => { arm(null); toggle(s); }, 3000);
  }

  /* 뜻 전체 보기: 마우스를 올리거나, 키보드로 옮기거나, 휴대폰에서 누르면 */
  const note = el("div", "note"); note.id = "note"; note.setAttribute("role", "tooltip");
  let cur = null;
  function show(d) {
    if (d === cur) return;
    hide(); cur = d; d.classList.add("on");
    const r = d.data;
    note.innerHTML = `<b>${esc(r.w)}${r.en ? ` ${esc(r.en)}` : ""}</b>` + r.of.map((o) => (r.of.length > 1 ? `<i>${esc(EPS[o.e].name)}</i>` : "") + o.mean.map((m) => `<p>${esc(m)}</p>`).join("")).join("");
    const w = d.querySelector(".w").getBoundingClientRect(), W = note.offsetWidth, H = note.offsetHeight;
    const x = Math.max(16, Math.min(w.left, innerWidth - W - 16)), y = w.bottom + 6 + H > innerHeight - 8 ? w.top - H - 6 : w.bottom + 4;
    note.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(8, y))}px)`;
    note.classList.add("on");
  }
  // 썸네일에 올리면 편 이름과 큰 표지
  function cover(a) {
    if (a === cur) return;
    hide(); cur = a; const p = EPS[a.dataset.e], r = a.getBoundingClientRect();
    note.innerHTML = `<img src="${esc(p.cover)}" alt=""><b>${esc(p.name)}</b>`; note.classList.add("cover", "on");
    const H = note.offsetHeight, y = r.bottom + 6 + H > innerHeight - 8 ? r.top - H - 6 : r.bottom + 6;
    note.style.transform = `translate(${Math.round(Math.max(16, r.right - note.offsetWidth))}px, ${Math.round(Math.max(8, y))}px)`;
  }
  function hide() { cur?.classList.remove("on"); cur = null; note.classList.remove("on", "cover"); }

  const top = el("header", "w-top", `<a class="home" href="${root.dataset.home || "/"}">LEE-YZ</a>
    <div class="q2box" role="search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="7" cy="7" r="5.2"/><path d="M11 11l3.6 3.6" stroke-linecap="round"/></svg><input class="q2" type="search" placeholder="검색" autocomplete="off" aria-label="단어 검색"><button type="button" class="q2x" aria-label="검색어 지우기"><svg viewBox="0 0 8 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M1 1l6 6M7 1L1 7"/></svg></button></div>
    <h1>씰짱백과</h1>`);
  const main = el("main", "sheets"), empty = el("p", "w-empty"); empty.hidden = true;
  root.prepend(top, main, empty, note);

  const input = top.querySelector("input"); input.value = q;
  let t; const run = () => { clearTimeout(t); if (input.value.trim() !== q) { q = input.value.trim(); draw(); url(); } };
  input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(run, 180); });
  top.querySelector(".q2x").onclick = () => { input.value = ""; run(); input.focus(); };

  main.addEventListener("click", (e) => {
    if (e.target.closest("a, label")) return;
    const s = sheets.find((x) => x.el === e.target.closest(".sheet")); if (!s) return;
    if (e.target.closest("h2") || !s.el.classList.contains("open")) return toggle(s);
    const d = e.target.closest(".row"); if (d) d === cur && !matchMedia("(hover: hover)").matches ? hide() : show(d);
  });
  main.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const s = sheets.find((x) => x.el === e.target.closest(".sheet"));
    if (s !== block) block = null;
    if (s !== wait) arm(s);
    const c = e.target.closest(".w, .m"), a = e.target.closest(".eps a"); c ? show(c.parentElement) : a ? cover(a) : hide();
  });
  main.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hide(); arm(null); block = null; } });
  main.addEventListener("focusin", (e) => { if (e.target.matches(".w:focus-visible")) show(e.target.parentElement); });
  main.addEventListener("focusout", hide);
  addEventListener("scroll", () => { hide(); if (wait) arm(wait); }, { passive: true });
  addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });

  fetch(root.dataset.src).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((data) => {
    EPS = data.eps;
    sheets = group(data).map((s) => {
      s.keep = data.all;
      s.el = el("section", "sheet" + (s.dark ? " dark" : "") + (s.cat === ALL ? " total" : ""), `<h2><button type="button">${esc(s.cat)}<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path class="plus" d="M18 9v18M9 18h18"/><circle class="ring" cx="18" cy="18" r="17" pathLength="100"/></svg></button></h2><div class="rows"></div>`);
      s.el.style.setProperty("--c", `var(--${s.color})`); s.el.style.setProperty("--tilt", s.tilt + "deg");
      s.btn = s.el.querySelector("button"); s.rows = s.el.querySelector(".rows");
      return s;
    });
    main.append(...sheets.map((s) => s.el));
    draw();
    const s = !q && sheets.find((x) => x.cat === open && x.L.length); if (s) scrollTo(0, s.el.offsetTop);
  }).catch(() => { empty.hidden = false; empty.textContent = "단어를 불러오지 못했어요."; });
})();
