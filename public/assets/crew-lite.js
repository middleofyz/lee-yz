// 미니어처를 가볍게 쓰는 곳: 썸네일에 인덱스 꽂기, 퀴즈 팻말, 바닥 산책, 빈 목록·404
// 매 프레임 계산 없이 브라우저 애니메이션(transform·opacity)만 쓴다. 필요한 순간에만 불러온다. 홈 제목 모션은 crew.js
const SHEET = "/assets/crew/crew.webp?v=8";
const CW = 360, CH = 400, FOOT = 394, BODY = 372, HAND = 200, EDGE = 8;
const ROW = { R: 0, B: 1, Y: 2, W: 3 };
const F = { stand: 0, step: 1, pass: 2, push: 3, push2: 4, fixA: 9, fixB: 10, kick: 7, arms: 8, rest: 11 };
const still = matchMedia("(prefers-reduced-motion: reduce)");
const div = (cls, parent) => { const e = document.createElement("div"); e.className = cls; parent?.append(e); return e; };
const at = (who, f) => `${F[f] / 13 * 100}% ${ROW[who] / 3 * 100}%`;
let sheet;
const ready = () => (sheet ||= (() => { const i = new Image(); i.src = SHEET; return i.decode().catch(() => {}); })());

// 키가 tall(px)인 미니어처. 발끝이 상자 아래에서 6/400 위에 온다
export function mini(who, f, tall) {
  const k = tall / BODY, el = div("mini"); el.k = k;
  el.style.cssText = `width:${CW * k}px;height:${CH * k}px;background-position:${at(who, f)}`;
  return el;
}
const flip = (el, who, a, b, ms) => el.animate([{ backgroundPosition: at(who, a), easing: "steps(2, jump-none)" }, { backgroundPosition: at(who, b) }], { duration: ms, iterations: Infinity });
const hop = (el, h, ms = 420) => el.animate([{ translate: "0 0" }, { translate: `0 ${-h}px`, easing: "ease-in" }, { translate: "0 0" }, { translate: `0 ${-h * .4}px`, easing: "ease-in" }, { translate: "0 0" }], { duration: ms, easing: "ease-out" });

/* ── 썸네일: 마우스를 올리면 그림이 자리를 조금 내주고, 미니어처가 오른쪽 가장자리에 인덱스를 꽂는다 ── */
const PAIR = [["R", "yellow"], ["Y", "blue"], ["B", "red"]]; // 옷과 인덱스 색이 겹치지 않게
export function hoverIndex(root, first) {
  let card = null, kit = null, timer;
  const leave = () => {
    clearTimeout(timer); card?.classList.remove("built"); card = null;
    if (kit) { const old = kit; kit = null; old.animate({ opacity: [1, 0] }, 130).finished.finally(() => old.remove()); }
  };
  const enter = (c) => {
    if (c === card) return;
    leave();
    if (!c?.querySelector(".thumb img") || root.classList.contains("list") || still.matches) return;
    card = c; ready();
    timer = setTimeout(async () => { await ready(); if (card === c) build(c); }, 90); // 스치기만 할 때는 시작하지 않는다
  };
  function build(c) {
    const box = c.querySelector(".thumb"), w = box.clientWidth, h = box.clientHeight, room = w * .16;
    const [who, color] = PAIR[[...c.dataset.slug].reduce((n, x) => n + x.charCodeAt(0), 0) % 3];
    const tall = Math.min(76, room * 1.35), k = tall / BODY, tip = room * .4, film = w * .15, end = w - room + tip, high = tall * .27;
    kit = div("kit", c); kit.style.height = `${h}px`;
    const tab = div(`ix ix-${color}`, kit), man = mini(who, "push", tall);
    div("film", tab).style.width = `${film}px`; div("tip", tab).style.borderRadius = `0 ${high * .16}px ${high * .16}px 0`;
    tab.style.cssText = `width:${film + tip}px;height:${high}px;left:${end - film - tip}px;top:${h - (FOOT - HAND) * k - high / 2}px`;
    man.style.left = `${end - EDGE * k}px`; man.style.top = `${h - FOOT * k}px`;
    kit.append(man); c.classList.add("built");
    const far = kit.clientWidth - (end - film - tip) + 8, steps = flip(man, who, "push", "push2", 210), mine = kit;
    const go = { duration: 620, easing: "cubic-bezier(.35,.2,.45,1)" }, slide = { translate: [`${far}px 0`, "0 0"] };
    man.animate(slide, go);
    tab.animate(slide, go).finished.then(() => {
      if (kit !== mine) return;
      steps.cancel();
      tab.animate({ transform: ["rotate(0)", "rotate(1.6deg) translateX(-4px)", "rotate(-1.1deg)", "rotate(.5deg)", "rotate(0)"] }, 460);
      return man.animate({ translate: ["0 0", "-4px 0", "0 0"] }, 200).finished.then(() => {
        if (kit !== mine) return;
        man.style.backgroundPosition = at(who, who === "Y" ? "rest" : "stand"); man.style.left = `${end + (105 - CW / 2) * k}px`;
        hop(man, tall * .16);
      });
    }).catch(() => {});
  }
  root.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") enter(e.target.closest(".card")); });
  root.addEventListener("pointerleave", leave);
  if (first) enter(first.closest(".card"));
}

/* ── 공사장 팻말: 걸어 들어와서 팻말을 들고 서 있는다. cheer = 정답에 폴짝, gasp = 오답에 깜짝 ── */
export function sign(lines, onclick) {
  const who = "R", el = document.createElement("button"), man = mini(who, "stand", 128);
  el.type = "button"; el.className = "sign"; el.onclick = onclick;
  const body = div("carry", el), board = div("board", body);
  body.prepend(man); board.append(...lines.map((t) => Object.assign(document.createElement("span"), { textContent: t })));
  const face = (f) => { man.style.backgroundPosition = at(who, f); };
  let timer;
  if (!still.matches) {
    el.style.visibility = "hidden";
    const see = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      see.disconnect(); await ready(); el.style.visibility = "";
      const legs = flip(man, who, "step", "pass", 300);
      body.animate({ translate: ["110% 0", "0 0"] }, { duration: 1300, easing: "cubic-bezier(.3,.5,.5,1)" }).finished.then(() => { legs.cancel(); hop(body, 5, 260); el.classList.add("on"); }).catch(() => {});
      body.animate({ rotate: ["-1.5deg", "1.5deg"] }, { duration: 300, iterations: 4, direction: "alternate" });
    }, { threshold: .3 });
    see.observe(el);
  }
  const react = (f, h) => { if (still.matches) return; clearTimeout(timer); face(f); hop(body, h); timer = setTimeout(face, 1000, "stand"); };
  return { el, cheer: () => react("stand", 16), gasp: () => react("arms", 4) };
}

/* ── 바닥 산책: 가만히 두면 가끔 한 명이 화면 아래를 지나간다. 보이지 않는 탭에서는 쉰다 ── */
export function stroll(crew = "WBR", first = 5000, every = 28000) {
  if (still.matches) return;
  let n = 0;
  const pass = async () => {
    if (!document.hidden && !document.querySelector("dialog[open]")) {
      await ready();
      const who = crew[n % crew.length], tall = innerWidth < 640 ? 58 : 76, man = mini(who, "step", tall), left = n++ % 2, W = innerWidth + 120;
      man.classList.add("stroll"); if (!left) man.style.transform = "scaleX(-1)";
      document.body.append(man); flip(man, who, "step", "pass", 420);
      await man.animate({ translate: left ? [`${W}px 0`, "-120px 0"] : ["-120px 0", `${W}px 0`] }, { duration: W * 11, fill: "both" }).finished.catch(() => {});
      man.remove();
    }
    setTimeout(pass, every);
  };
  setTimeout(pass, first);
}

/* ── 404: 글자의 볼트를 조인다 ── */
export async function fixing(host) {
  await ready();
  const man = mini("B", "fixA", 112); host.append(man);
  if (!still.matches) flip(man, "B", "fixA", "fixB", 620);
}

/* ── 다음 단계 유도: 사다리가 올라오고 미니어처가 타고 내려가면, 화면이 아래로 한 번 튕기며 다음 단계가 살짝 보인다 ── */
export function descend(panel, [here, next], ok) {
  if (still.matches) return () => {};
  let timer, n = 0, live = [], box;
  const clear = () => { live.forEach((a) => a.cancel()); live = []; box?.remove(); box = null; next.classList.remove("peek"); };
  const play = async () => {
    await ready(); if (n > 8 || !ok()) return;
    box = div("ladder", panel); const man = mini("B", "arms", 64); box.append(man);
    const bounce = { transform: ["translateY(0)", "translateY(-120px)", "translateY(0)", "translateY(-26px)", "translateY(0)"], offset: [0, .38, .72, .86, 1] }, when = { duration: 1100, delay: 1100, easing: "cubic-bezier(.3,.6,.3,1)" };
    next.classList.add("peek");
    live = [flip(man, "B", "kick", "arms", 260),
      box.animate({ translate: ["0 100%", "0 0", "0 0", "0 100%"], offset: [0, .14, .86, 1] }, { duration: 2600, easing: "ease-out" }),
      man.animate({ translate: ["0 0", `0 ${box.clientHeight}px`] }, { duration: 1500, delay: 400, fill: "both", easing: "steps(9)" }),
      here.animate(bounce, when), next.animate(bounce, when)];
    await live[1].finished.catch(() => {});
    clear();
    if (++n < 3) timer = setTimeout(play, 9000);
  };
  timer = setTimeout(play, 2600);
  return () => { clearTimeout(timer); n = 9; clear(); };
}
