// 정보성 글 템플릿: 시작 전 퀴즈 → 단어 사전(PDF·슬라이드) → 실전 익히기 → 마무리 퀴즈
// 데이터는 _data/posts/<slug>.json. 없는 단계는 탭에서도 빠진다
import { lab } from "./labs.js";

const h = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids.filter((k) => k != null)); return el; };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const button = (text, cls, onclick) => h("button", { type: "button", className: cls, textContent: text, onclick });

/* ── 퀴즈: 한 문제씩, 고르면 바로 정답과 이유 ── */
function quiz(list, { last, onDone, result }) {
  const root = h("div", { className: "quiz" });
  let i = 0, right = 0;
  const ask = (focus) => {
    const { q, img, options, answer, why } = list[i];
    const note = h("div", { className: "why" }); note.setAttribute("aria-live", "polite");
    const title = h("h2", { innerHTML: rich(q), tabIndex: -1 });
    const opts = options.map((o, n) => h("button", { type: "button", className: "opt", onclick: () => pick(n) }, h("span", { innerHTML: rich(o) }), h("span", { className: "mark" })));
    const pick = (n) => {
      if (n === answer) right++;
      opts.forEach((b, k) => {
        b.disabled = true;
        if (k === answer) { b.classList.add("right"); b.lastChild.textContent = "정답"; }
        else if (k === n) { b.classList.add("wrong"); b.lastChild.textContent = "내 선택"; }
      });
      note.innerHTML = `<p>${rich(why)}</p>`;
      const end = i === list.length - 1;
      const next = button(end ? last : "다음 문제", "primary", () => { if (!end) { i++; ask(true); } else if (result) score(); else onDone(); });
      root.append(next); next.focus({ preventScroll: true }); next.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    root.replaceChildren(h("p", { className: "step-of", textContent: `${list.length}문제 중 ${i + 1}번째` }), title, img ? h("img", { src: img, alt: "" }) : "", h("div", { className: "opts" }, ...opts), note);
    if (focus) title.focus({ preventScroll: true });
  };
  const score = () => {
    const t = h("h2", { textContent: `${list.length}문제 중 ${right}개 맞았어요`, tabIndex: -1 });
    root.replaceChildren(t, button("마무리 퀴즈 다시 풀기", "line", () => { i = right = 0; ask(true); }));
    t.focus({ preventScroll: true });
  };
  ask();
  return root;
}

/* ── 슬라이드 전체 화면 ── */
function openSlides(slides, title) {
  let i = 0, x0 = null;
  const img = h("img", { alt: "" }), num = h("span", { className: "num-of" });
  const prev = h("button", { type: "button", className: "side prev", ariaLabel: "이전 슬라이드", onclick: () => go(i - 1) });
  const next = h("button", { type: "button", className: "side next", ariaLabel: "다음 슬라이드", onclick: () => go(i + 1) });
  const close = button("닫기 ✕", "x", () => dlg.close());
  const dlg = h("dialog", { className: "slides", ariaLabel: title }, h("div", { className: "stage" }, img, prev, next, num, close));
  const go = (n) => {
    if (n < 0 || n >= slides.length) return;
    i = n; img.src = slides[i]; img.alt = `${title} ${i + 1}쪽`; num.textContent = `${i + 1} / ${slides.length}`;
    prev.disabled = !i; next.disabled = i === slides.length - 1;
    for (const k of [i + 1, i - 1]) if (slides[k]) new Image().src = slides[k];
  };
  dlg.addEventListener("keydown", (e) => {
    e.stopPropagation(); // 뒤의 글 패널까지 닫히지 않게
    const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); go(i + d); }
    if (e.key === "Home") go(0); if (e.key === "End") go(slides.length - 1);
  });
  // 휴대폰을 세로로 들면 화면을 돌려 채우므로 미는 방향도 세로가 된다
  const at = (e) => (getComputedStyle(dlg).getPropertyValue("--turn").trim() === "1" ? e.changedTouches[0].clientY : e.changedTouches[0].clientX);
  dlg.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 ? at(e) : null; }, { passive: true });
  dlg.addEventListener("touchend", (e) => { if (x0 == null) return; const d = at(e) - x0; x0 = null; if (Math.abs(d) > 50) { e.preventDefault(); go(i + (d < 0 ? 1 : -1)); } });
  const root = document.documentElement, onFull = () => { if (!document.fullscreenElement) dlg.close(); };
  dlg.addEventListener("close", () => { document.removeEventListener("fullscreenchange", onFull); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); dlg.remove(); });
  go(0); document.body.append(dlg);
  // 전체 화면을 먼저 켜야 창이 그 위에 뜬다. 지원하지 않으면 창만 화면을 채운다
  Promise.resolve(root.requestFullscreen?.()).then(() => { if (document.fullscreenElement) document.addEventListener("fullscreenchange", onFull); }, () => {}).finally(() => dlg.showModal());
}

function dictionary({ pdf, slides }, title) {
  const open = () => openSlides(slides, title);
  return h("div", { className: "dict" },
    slides.length ? h("button", { type: "button", className: "cover", ariaLabel: "슬라이드 크게 보기", onclick: open }, h("img", { src: slides[0], alt: "" })) : null,
    h("div", { className: "acts" },
      pdf ? h("a", { className: "line", href: pdf, download: `${title}.pdf`, textContent: "PDF 다운로드" }) : null,
      slides.length ? button("슬라이드 크게 보기", "line", open) : null));
}

export function renderGuide(root, data, { slug, title, step, onStep, footer }) {
  const base = `assets/posts/${slug}/`;
  const slides = Array.from({ length: data.slides || 0 }, (_, n) => `${base}slides/${n + 1}.jpg`);
  const steps = [];
  const add = (id, name, make) => steps.push({ id, name, make });
  const goNext = (id) => show(steps[steps.findIndex((s) => s.id === id) + 1].id, true);
  const nextName = (id) => { const s = steps[steps.findIndex((x) => x.id === id) + 1]; return s && `${s.name} ${s.id === "end" ? "풀기" : s.id === "try" ? "시작하기" : "보기"}`; };
  const withNext = (id, el) => { const n = nextName(id); if (n) el.append(button(n, "primary", () => goNext(id))); return el; };
  if (data.start?.length) add("start", "시작 전 퀴즈", () => quiz(data.start, { last: nextName("start"), onDone: () => goNext("start") }));
  if (data.pdf || slides.length) add("dict", "단어 사전", () => withNext("dict", dictionary({ pdf: data.pdf && base + data.pdf, slides }, title)));
  if (data.try?.length) add("try", "실전 익히기", () => withNext("try", h("div", { className: "labs" }, ...data.try.map((t) => lab(t)))));
  if (data.end?.length) add("end", "마무리 퀴즈", () => quiz(data.end, { last: "결과 보기", result: true }));

  const tabs = h("div", { className: "steps" }); tabs.setAttribute("role", "tablist");
  const box = h("div", { className: "step-body" });
  steps.forEach((s) => {
    s.tab = button(s.name, "", () => show(s.id, true)); s.tab.setAttribute("role", "tab");
    s.tab.id = "tab-" + s.id; tabs.append(s.tab);
  });
  tabs.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const n = steps[(steps.findIndex((s) => s.tab === document.activeElement) + d + steps.length) % steps.length]; show(n.id, true); n.tab.focus();
  });
  function show(id, user) {
    const now = steps.find((s) => s.id === id) || steps[0];
    if (!now.el) { now.el = now.make(); now.el.setAttribute("role", "tabpanel"); now.el.setAttribute("aria-labelledby", now.tab.id); box.append(now.el); }
    for (const s of steps) {
      const on = s === now; s.tab.setAttribute("aria-selected", on); s.tab.tabIndex = on ? 0 : -1;
      if (s.el) s.el.hidden = !on;
    }
    footer.hidden = now !== steps.at(-1);
    if (user) { onStep(now.id); root.closest(".panel-body").scrollTop = 0; }
  }
  root.append(tabs, box);
  show(step);
}
