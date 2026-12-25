// 정보성 글 템플릿: 시작 전 퀴즈 → 씰짱백과(PDF·슬라이드) → 실전 익히기 → 마무리 퀴즈 → 추천 콘텐츠
// 한 화면으로 이어져 스크롤로 넘어간다. 데이터는 _data/posts/<slug>.json. 없는 단계는 탭에서도 빠진다
import { lab, view } from "./labs.js";

const h = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids.filter((k) => k != null)); return el; };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const button = (text, cls, onclick) => h("button", { type: "button", className: cls, textContent: text, onclick });

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

/* ── 퀴즈: 한 문제씩. 고른 뒤에도 다른 선택지를 눌러 결과를 비교할 수 있고, 점수는 처음 고른 답으로 센다 ── */
const pane = (cap, body) => h("figure", { className: "pane" }, body, h("figcaption", { textContent: cap || "" }));

// 문제 그림: img(사진·GIF) | before·after(사진 주소) | demo + before·after(실전 익히기 화면의 값)
function visual({ img, demo, before, after }, src) {
  if (!demo) {
    const pics = img ? [["", img]] : [["Before", before], ["After", after]].filter((x) => x[1]);
    if (!pics.length) return null;
    return { el: h("div", { className: "panes" }, ...pics.map(([c, u]) => pane(c, h("img", { src: src(u), alt: c })))) };
  }
  const stage = (v) => { const s = h("div", { className: "lab-stage" }); view(demo, s, v); return s; };
  const out = stage(after), last = pane(before ? "After" : "", out);
  return {
    el: h("div", { className: "panes" }, before ? pane("Before", stage(before)) : null, last),
    // 오답을 고르면 그 말대로 했을 때의 결과를 보여 준다
    set: (o, ok) => { view(demo, out, ok || !o.values ? after : o.values); last.lastChild.textContent = !ok && o.values ? `'${o.text}' 결과` : before ? "After" : ""; },
  };
}

// 정답을 맞히면 화면 가운데에 체크 표시가 1초 동안 그려졌다가 사라진다
function cheer(root) {
  const el = h("div", { className: "cheer", innerHTML: '<div><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="42"/><path d="M29 50l13 13 26-28"/></svg><b>정답</b></div>' });
  root.closest(".panel").append(el); setTimeout(() => el.remove(), 1000);
}

function quiz(list, { result, onResult, onPick, src, openPage }) {
  const root = h("div", { className: "quiz" });
  let right = 0, timer, cards = [];
  const make = (at) => {
    const q = list[at], end = at === list.length - 1, options = q.options.map((o) => (typeof o === "string" ? { text: o } : o));
    const title = h("h3", { innerHTML: rich(q.q), tabIndex: -1 }), pic = visual(q, src);
    const blank = h("span", { className: "blank" }), [head, tail] = (q.prompt || "").split("{}");
    const note = h("div", { className: "why" }); note.setAttribute("aria-live", "polite");
    let first = true, solved = false, more;
    const opts = options.map((o, n) => h("button", { type: "button", className: "opt", onclick: () => pick(n) }, h("span", { innerHTML: rich(o.text) }), h("span", { className: "mark" })));
    const pick = (n) => {
      const ok = n === q.answer, o = options[n];
      clearTimeout(timer);
      opts.forEach((b, k) => { b.classList.toggle("now", k === n); b.setAttribute("aria-pressed", k === n); });
      opts[n].classList.add(ok ? "right" : "wrong"); opts[n].lastChild.textContent = ok ? "정답" : "오답";
      blank.textContent = o.text; blank.className = `blank ${ok ? "right" : "wrong"}`;
      pic?.set?.(o, ok);
      const text = ok ? q.why : o.note;
      note.className = `why ${ok ? "right" : "wrong"}`;
      note.replaceChildren(...(text ? [h("strong", { textContent: ok ? "정답 해설" : "오답 해설" }), h("p", { innerHTML: rich(text) })] : []));
      if (ok && q.page) note.append(h("button", { type: "button", className: "page", onclick: () => { clearTimeout(timer); openPage(q.page); } }, h("span", { textContent: `씰짱백과 PDF 파일의 ${q.page}페이지에서` }), h("span", { textContent: "→" })));
      onPick?.(ok);
      if (first && ok) right++;
      first = false;
      if (!more && (!end || result)) card.append(more = button(end ? "결과 보기" : "다음 문제", "primary", end ? score : () => ask(at + 1)));
      // 처음 맞힌 순간에만 표시하고 넘어간다. 해설은 ‹ 로 돌아와서 다시 볼 수 있다
      if (ok && !solved) { solved = true; cheer(root); if (!end) { timer = setTimeout(() => ask(at + 1), 1000); return; } }
      card.lastChild.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const arrow = (t, name, n) => h("button", { type: "button", textContent: t, ariaLabel: name, disabled: n < 0 || n >= list.length, onclick: () => ask(n) });
    const card = h("div", {}, ...[h("div", { className: "step-of" }, arrow("‹", "이전 문제", at - 1), h("span", { textContent: `${at + 1}/${list.length}` }), arrow("›", "다음 문제", at + 1)), title, pic?.el,
      q.prompt ? h("p", { className: "ask" }, head, blank, tail ?? "") : null, h("div", { className: "opts" }, ...opts), note].filter(Boolean));
    return { card, title };
  };
  const ask = (n, focus = true) => {
    clearTimeout(timer);
    const { card, title } = (cards[n] ||= make(n));
    root.replaceChildren(card);
    if (focus) title.focus({ preventScroll: true });
  };
  const score = () => {
    const t = h("h3", { textContent: `${list.length}문제 중 ${right}개를 한 번에 맞혔어요`, tabIndex: -1 });
    root.replaceChildren(t, button("마무리 퀴즈 다시 풀기", "line", () => { right = 0; cards = []; onResult?.(false); ask(0); }));
    t.focus({ preventScroll: true }); onResult?.(true);
  };
  ask(0, false);
  return root;
}

/* ── 슬라이드 크게 보기: 인터넷 창 안을 채운다. 가로 화면은 한 장씩, 세로 화면은 여러 장을 아래로 스크롤 ── */
const portrait = matchMedia("(orientation: portrait)");
function openSlides(slides, title, start = 0) {
  let i = 0, x0 = null;
  const img = h("img", { alt: "" }), num = h("span", { className: "num-of" });
  const prev = h("button", { type: "button", className: "side prev", ariaLabel: "이전 슬라이드", onclick: () => go(i - 1) });
  const next = h("button", { type: "button", className: "side next", ariaLabel: "다음 슬라이드", onclick: () => go(i + 1) });
  const close = button("닫기 ✕", "x", () => dlg.close());
  // 세로 화면에서만 보인다. 누르면 보던 장을 90도 돌려 한 장씩, 다시 누르면 목록으로
  const turn = h("button", { type: "button", className: "turn", title: "슬라이드 회전", ariaLabel: "슬라이드 회전", innerHTML: icon("M20 5v5h-5M19.4 10A8 8 0 1 0 20 14"), onclick: () => { const n = i; turn.setAttribute("aria-pressed", dlg.classList.toggle("turned")); go(n); } });
  const list = h("div", { className: "list" }, ...slides.map((u, n) => h("img", { loading: "lazy", src: u, alt: `${title} ${n + 1}쪽` })));
  const dlg = h("dialog", { className: "slides", ariaLabel: title }, list, h("div", { className: "stage" }, img, prev, next, num, turn, close));
  const listed = () => portrait.matches && !dlg.classList.contains("turned");
  const mark = (n) => { i = n; num.textContent = `${n + 1} / ${slides.length}`; };
  const go = (n, smooth) => {
    if (n < 0 || n >= slides.length) return;
    mark(n);
    if (listed()) { list.children[n].scrollIntoView({ block: "center", behavior: smooth && !calm ? "smooth" : "instant" }); return; }
    img.src = slides[n]; img.alt = `${title} ${n + 1}쪽`;
    prev.disabled = !n; next.disabled = n === slides.length - 1;
    for (const k of [n + 1, n - 1]) if (slides[k]) new Image().src = slides[k];
  };
  list.addEventListener("scroll", () => {
    if (!listed()) return;
    // 화면 가운데에 가장 가까운 장. 맨 위·맨 아래에서는 첫 장·끝 장
    const mid = list.clientHeight / 2, gap = [...list.children].map((c) => { const r = c.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid); });
    mark(list.scrollTop < 2 ? 0 : list.scrollTop + list.clientHeight > list.scrollHeight - 2 ? slides.length - 1 : gap.indexOf(Math.min(...gap)));
  }, { passive: true });
  dlg.addEventListener("keydown", (e) => {
    e.stopPropagation(); // 뒤의 글 패널까지 닫히지 않게
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, PageDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, PageUp: i - 1, Home: 0, End: slides.length - 1 }[e.key];
    if (n != null) { e.preventDefault(); go(n, true); }
  });
  // 돌려서 볼 때는 미는 방향도 함께 돌아간다
  const zoomed = () => visualViewport?.scale > 1;
  const at = (e) => (portrait.matches ? e.changedTouches[0].clientY : e.changedTouches[0].clientX);
  dlg.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 && !zoomed() && !listed() ? at(e) : null; }, { passive: true });
  // 한 손가락 밀기가 뒤 화면을 움직이면 바로 다음 누르기가 무시되므로 막는다. 두 손가락 확대는 그대로
  dlg.addEventListener("touchmove", (e) => { if (e.touches.length === 1 && e.cancelable && !zoomed() && !listed()) e.preventDefault(); }, { passive: false });
  dlg.addEventListener("touchend", (e) => { if (x0 == null) return; const d = at(e) - x0; x0 = null; if (Math.abs(d) > 50) { if (e.cancelable) e.preventDefault(); go(i + (d < 0 ? 1 : -1)); } });
  const flip = () => { const n = i; requestAnimationFrame(() => go(n)); };
  portrait.addEventListener("change", flip);
  dlg.addEventListener("close", () => { portrait.removeEventListener("change", flip); dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); go(start);
}

/* ── 씰짱백과 미리보기: 보이면 1초에 한 장씩 세 번 넘긴 뒤, 손가락이 미는 모션을 반복한다.
      직접 넘기면 둘 다 멈춘다. 오른쪽 위 아이콘은 마우스를 올리거나 2초 동안 조작이 없으면 강조 ── */
function dictionary({ pdf, slides, fans }, title) {
  const down = pdf && h("a", { href: pdf, download: `${title}.pdf`, title: "PDF 다운로드", ariaLabel: "PDF 다운로드", innerHTML: icon("M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14") });
  if (!slides.length) return h("div", { className: "dict" }, h("a", { className: "line", href: pdf, download: `${title}.pdf`, textContent: "PDF 다운로드" }));
  let i = 0, drag = null, dragged = false, touched = false, auto, wheelAt = 0;
  const open = () => { stopHint(); openSlides(slides, title, i); };
  const strip = h("span", { className: "strip" }, ...slides.map(() => h("img", { alt: "", draggable: false })));
  const hand = h("span", { className: "hand", innerHTML: `<svg viewBox="4 3 18 21" aria-hidden="true"><path d="M14.29 11.71c-.28-.14-.58-.21-.89-.21h-.61v-6c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v10.74l-3.44-.72c-.37-.08-.76.04-1.03.31-.43.44-.43 1.14 0 1.58l4.01 4.01c.38.37.89.58 1.42.58h6.1c1 0 1.84-.73 1.98-1.72l.63-4.47c.12-.85-.32-1.69-1.09-2.07l-4.08-2.03z"/></svg>` });
  const cover = h("button", { type: "button", className: "cover", ariaLabel: "슬라이드 크게 보기", onclick: () => { if (!dragged) open(); } }, strip, hand);
  const root = h("div", { className: "dict" }, cover,
    h("div", { className: "acts" }, down || null, h("button", { type: "button", title: "슬라이드 크게 보기", ariaLabel: "슬라이드 크게 보기", onclick: open, innerHTML: icon("M14.5 4H20v5.5M20 4l-6.5 6.5M9.5 20H4v-5.5M4 20l6.5-6.5") })));

  const place = (dx = 0) => { strip.style.transform = `translateX(calc(${-100 * i}% + ${dx}px))`; };
  const show = (n) => {
    i = Math.max(0, Math.min(slides.length - 1, n)); place();
    for (let k = i - 1; k <= i + 2; k++) if (slides[k] && !strip.children[k].src) strip.children[k].src = slides[k];
  };
  const stopHint = () => { touched = true; clearTimeout(auto); root.classList.remove("playing", "hint"); };
  show(0);

  const turns = calm ? 0 : Math.min(3, slides.length - 1);
  const play = () => { auto = setTimeout(() => { show(i + 1); if (i < turns) play(); else auto = setTimeout(() => { root.classList.remove("playing"); root.classList.add("hint"); }, 900); }, 1000); };
  const seen = new IntersectionObserver(([e]) => {
    if (touched || slides.length < 2) { seen.disconnect(); return; }
    clearTimeout(auto);
    if (!e.isIntersecting) return;
    if (i < turns) { root.classList.add("playing"); play(); } else { root.classList.remove("playing"); root.classList.add("hint"); }
  }, { threshold: .7 });
  seen.observe(cover);

  cover.addEventListener("pointerdown", (e) => { if (e.button) return; dragged = false; drag = { x: e.clientX, id: e.pointerId, w: cover.clientWidth }; });
  cover.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = e.clientX - drag.x;
    if (!dragged) { if (Math.abs(d) < 6) return; dragged = true; stopHint(); cover.setPointerCapture(drag.id); strip.classList.add("drag"); }
    place((!i && d > 0) || (i === slides.length - 1 && d < 0) ? d * .25 : d); // 양 끝에서는 뻑뻑하게
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = e.clientX - drag.x, w = drag.w; drag = null; strip.classList.remove("drag");
    if (dragged) show(e.type === "pointerup" && Math.abs(d) > Math.min(60, w * .15) ? i - Math.sign(d) : i);
  };
  cover.addEventListener("pointerup", drop); cover.addEventListener("pointercancel", drop);
  cover.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const fresh = e.timeStamp - wheelAt > 150; wheelAt = e.timeStamp;
    if (fresh) { stopHint(); show(i + Math.sign(e.deltaX)); }
  }, { passive: false });
  cover.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); dragged = false; stopHint(); show(i + d); } if (e.key === "Enter" || e.key === " ") dragged = false; });

  let timer; const stop = new AbortController();
  const wait = () => {
    clearTimeout(timer); root.classList.remove("idle");
    if (root.isConnected === false && wait.on) { clearTimeout(auto); seen.disconnect(); stop.abort(); return; }
    wait.on = root.isConnected; timer = setTimeout(() => root.classList.add("idle"), 2000);
  };
  for (const ev of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "touchmove", "scroll"]) document.addEventListener(ev, wait, { passive: true, capture: true, signal: stop.signal });
  wait();
  return h("div", { className: "book" }, root, fans?.length ? h("div", { className: "fans" }, h("h3", { textContent: "이런 분들께 추천해요" }), h("ul", {}, ...fans.map((t) => h("li", { textContent: t })))) : null);
}

export function renderGuide(root, data, { slug, title, step, onStep, related = [], onOpen }) {
  const base = `assets/posts/${slug}/`, src = (u) => (/^(https?:)?\//.test(u) ? u : base + u);
  const slides = Array.from({ length: data.slides || 0 }, (_, n) => `${base}slides/${n + 1}.jpg`);
  const openPage = (n) => openSlides(slides, title, n - 1);
  const steps = []; let board;
  const add = (id, name, el) => steps.push({ id, name, el: h("section", { className: `step ${id}`, ariaLabel: name }, el) });
  if (data.start?.length) add("start", "시작 전 퀴즈", quiz(data.start, { src, openPage, onPick: (ok) => board?.[ok ? "cheer" : "gasp"]() }));
  if (data.pdf || slides.length) add("dict", "씰짱백과", dictionary({ pdf: data.pdf && base + data.pdf, slides, fans: data.for }, title));
  if (data.try?.length) add("try", "실전 익히기", h("div", { className: "labs" }, ...data.try.map((t) => lab(t))));
  if (data.end?.length) add("end", "마무리 퀴즈", quiz(data.end, { result: true, onResult: (done) => finish(done), src, openPage }));
  const tabbed = steps.length; // 추천은 탭 없이 마지막 쪽으로 붙는다
  if (related.length) add("more", "이런 콘텐츠도 추천해요", h("div", {}, h("h3", { textContent: "이런 콘텐츠도 추천해요" }), h("div", { className: "recs" }, ...related.map((p) =>
    h("a", { href: `/p/${encodeURIComponent(p.slug)}`, onclick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onOpen(p.slug); } },
      h("span", { className: "pic" }, p.cover ? h("img", { src: /^(https?:)?\//.test(p.cover) ? p.cover : `/${p.cover}`, alt: "", loading: "lazy" }) : ""), h("span", { textContent: p.title }))))));
  // 마무리 퀴즈를 끝내면 결과 바로 아래로 추천을 끌어올린다
  const finish = (done) => { const n = steps.findIndex((s) => s.id === "end"); if (related.length) steps[n].el.classList.toggle("done", done); go(n); spy(); };

  const scroller = root.closest(".panel-body");
  const tabs = h("nav", { className: "steps", ariaLabel: "단계" });
  let at = -1, lock = 0, fitted = true;
  // 탭 아래, 단계 한 쪽이 보이는 영역
  const area = () => { const r = scroller.getBoundingClientRect(); return { top: r.top + tabs.offsetHeight, bottom: r.bottom }; };
  const move = (top, smooth) => { lock = performance.now() + (smooth ? 750 : 0); scroller.scrollTo({ top, behavior: smooth ? "smooth" : "instant" }); };
  const go = (n, smooth = !calm) => move(n ? scroller.scrollTop + steps[n].el.getBoundingClientRect().top - area().top : 0, smooth);
  steps.slice(0, tabbed).forEach((s, n) => { s.tab = button(s.name, "", () => go(n)); tabs.append(s.tab); });

  // 지금 단계 표시(화면 위쪽 40% 선 기준)와, 지나가는 단계는 사라지고 다음 단계는 떠오르는 효과
  const spy = () => {
    const { top, bottom } = area(), size = bottom - top, box = steps.map((s) => s.el.getBoundingClientRect());
    steps.forEach((s, k) => { s.el.classList.toggle("below", box[k].top > bottom - size * .25); s.el.classList.toggle("above", box[k].bottom < top + Math.min(size * .25, box[k].height * .4)); });
    const n = Math.max(0, box.findLastIndex((b) => b.top <= top + size * .4));
    fitted = Math.abs(box[n].top - top) < 3; // 창 크기가 바뀌어도 쪽 맞춤을 유지하려고 기억
    if (n === at) return;
    const init = at < 0; at = n;
    const tab = Math.min(n, tabbed - 1);
    steps.slice(0, tabbed).forEach((s, k) => (k === tab ? s.tab.setAttribute("aria-current", "step") : s.tab.removeAttribute("aria-current")));
    if (!init) onStep(tab ? steps[tab].id : "");
  };

  // 마우스·트랙패드: 단계 끝에서 한 번 더 굴리면 다음 쪽으로 넘어간다. 터치는 CSS scroll-snap이 맡는다
  let last = 0, edge = 0;
  const wheel = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now(), dir = Math.sign(e.deltaY), fresh = now - last > 150; last = now;
    if (now < lock) { e.preventDefault(); return; }
    const { top, bottom } = area(), b = steps[at].el.getBoundingClientRect(), to = steps[at + dir];
    const here = to && (dir > 0 ? b.bottom <= bottom + 2 : b.top >= top - 2) ? dir : 0;
    if (fresh) edge = here;
    if (!here) return;
    e.preventDefault();
    if (edge !== dir) return; // 긴 단계를 읽다가 관성으로 넘어가지 않게, 끝에 닿은 뒤 새로 굴릴 때만
    edge = 0;
    if (dir > 0) go(at + 1); else move(scroller.scrollTop + to.el.getBoundingClientRect().bottom - bottom, !calm);
  };

  root.append(tabs, ...steps.map((s) => s.el));
  // 시작 전 퀴즈 아래 공사장 팻말. 누르면 PDF가 있는 단계로 간다
  if (data.start?.length && data.pdf) import("./crew-lite.js").then(({ sign }) => {
    if (!root.isConnected) return;
    board = sign(["퀴즈를 풀지 않아도 다음 페이지에서", "바로 PDF를 다운받을 수 있어요"], () => go(1)); steps[0].el.append(board.el);
  }).catch(() => {});
  const fit = () => {
    if (!root.isConnected) return;
    const { top, bottom } = area();
    scroller.style.setProperty("--tabs", tabs.offsetHeight + "px");
    root.style.setProperty("--page", bottom - top + "px"); root.style.setProperty("--head", root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + "px");
  };
  fit();
  const from = steps.findIndex((s) => s.id === step);
  if (from > 0) go(from, false);
  spy(); scroller.classList.add("paged");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("live")));
  const size = new ResizeObserver(() => { const n = at, stay = fitted; fit(); if (n && stay) go(n, false); spy(); });
  size.observe(scroller);
  scroller.addEventListener("scroll", spy, { passive: true });
  scroller.addEventListener("wheel", wheel, { passive: false });
  // 다른 글을 열거나 닫을 때 정리
  return () => { size.disconnect(); scroller.removeEventListener("scroll", spy); scroller.removeEventListener("wheel", wheel); scroller.classList.remove("paged"); };
}
