// 실전 익히기: 값을 움직이면 화면과 AI 지시문이 함께 바뀐다.
// 새 종류는 LABS에 { title, controls, view(화면, 값), say(값) } 하나를 더하면 된다
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const lines = (head, rows) => `${head}\n\n${rows.map(([k, v]) => `· ${k} : ${v}`).join("\n")}`;
const range = (key, label, min, max, value, unit = "", step = 1) => ({ key, label, min, max, value, unit, step });
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const loop = (node, frames, opt) => node.animate(frames, { ...opt, iterations: calm ? 1 : Infinity, fill: "both" });

const EASE = { "리니어": [0, 0, 1, 1], "이즈 인": [.55, 0, 1, .45], "이즈 아웃": [0, .55, .45, 1], "이즈 인 아웃": [.75, 0, .25, 1], "오버슈트": [.34, 1.7, .64, 1] };
const bezier = ([a, b, c, d]) => (t) => { // 시간 t(0~1)일 때의 위치
  const f = (p, q, s) => 3 * p * s * (1 - s) ** 2 + 3 * q * s * s * (1 - s) + s ** 3;
  let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; f(a, c, m) < t ? (lo = m) : (hi = m); }
  return f(b, d, lo);
};
const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
const PAY = [["커피", "5,600원"], ["지하철", "1,550원"], ["점심", "9,000원"]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join("");

const LABS = {
  letter: {
    title: "자간과 행간",
    controls: [range("track", "자간", -12, 20, 0, "%"), range("lead", "행간", 100, 220, 120, "%", 5), range("weight", "굵기", 300, 900, 400, "", 100)],
    view(s, v) {
      s.innerHTML ||= `<div class="lab-letter"><p>이번 달은 지난달보다<br>12만 원 덜 썼어요</p><p>카페와 배달에서 가장 많이 줄었어요. 이대로라면 연말까지 70만 원을 더 모을 수 있어요.</p></div>`;
      Object.assign(s.firstChild.style, { letterSpacing: v.track / 100 + "em", lineHeight: v.lead / 100, fontWeight: v.weight });
    },
    say: (v) => lines("글자를 아래 값으로 맞춰 줘", [["자간", v.track + "%"], ["행간", v.lead + "%"], ["굵기", v.weight]]),
  },
  motion: {
    title: "움직임의 속도 변화",
    controls: [{ key: "ease", label: "종류", options: Object.keys(EASE), value: "리니어" }, range("sec", "시간", .2, 2, 1, "초", .1)],
    view(s, v) {
      const f = bezier(EASE[v.ease]), N = 12, pts = Array.from({ length: N + 1 }, (_, i) => [i / N, f(i / N)]);
      s.innerHTML = `<div class="lab-motion"><svg viewBox="-6 -40 112 152" aria-hidden="true"><path d="M0 0V100H100" class="ax"/><path d="M${Array.from({ length: 61 }, (_, i) => `${i / .6} ${100 - f(i / 60) * 100}`).join("L")}" class="cv"/><rect x="-4" y="-4" width="8" height="8"/></svg><div class="track">${pts.map(([, y]) => `<i style="left:${y * 100}%"></i>`).join("")}<b></b></div></div>`;
      // 움직인 뒤 0.7초 멈췄다가 다시 시작
      const total = v.sec + .7, end = v.sec / total, easing = `cubic-bezier(${EASE[v.ease]})`, opt = { duration: total * 1000 };
      loop(s.querySelector("b"), [{ left: "0%", easing }, { left: "100%", offset: end }, { left: "100%" }], opt);
      const dot = s.querySelector("rect");
      loop(dot, pts.map(([x, y]) => ({ transform: `translate(${x * 100}px,${100 - y * 100}px)`, offset: x * end })).concat({ transform: "translate(100px,0px)", offset: 1 }), opt);
    },
    say: (v) => lines("카드가 나타나는 움직임을 아래처럼 만들어 줘", [["속도 변화", v.ease], ["시간", v.sec + "초"]]),
  },
  spacing: {
    title: "안쪽 여백과 간격",
    controls: [range("pad", "안쪽 여백", 0, 40, 6, "px", 2), range("gap", "항목 간격", 0, 32, 2, "px", 2), range("round", "모서리 둥글기", 0, 32, 0, "px", 2)],
    view(s, v) {
      s.innerHTML ||= `<div class="lab-card"><p>오늘 쓴 돈</p><ul>${PAY}</ul></div>`;
      const c = s.firstChild; c.style.padding = v.pad + "px"; c.style.borderRadius = v.round + "px"; c.style.gap = c.lastChild.style.gap = v.gap + "px";
    },
    say: (v) => lines("카드 간격을 아래 값으로 맞춰 줘", [["안쪽 여백", v.pad + "px"], ["항목 간격", v.gap + "px"], ["모서리 둥글기", v.round + "px"]]),
  },
  responsive: {
    title: "화면 너비에 따른 배치",
    controls: [range("w", "화면 너비", 320, 1280, 1280, "px", 20)],
    view(s, v) {
      s.innerHTML ||= `<div class="lab-resp"><div class="scr"><header></header><main>${"<i></i>".repeat(6)}</main></div></div>`;
      const n = v.w < 600 ? 1 : v.w < 960 ? 2 : 3;
      s.querySelector(".scr").style.width = v.w / 12.8 + "%"; s.querySelector("main").style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    },
    say: () => lines("화면 너비에 따라 카드 배치를 바꿔 줘", [["600px 미만", "1열"], ["600px 이상", "2열"], ["960px 이상", "3열"]]),
  },
  light: {
    title: "빛의 방향과 부드러움",
    controls: [range("dir", "방향", -80, 80, 0, "°", 5), range("soft", "부드러움", 0, 100, 10, "%", 5), range("power", "세기", 20, 100, 70, "%", 5)],
    view(s, v) {
      const r = v.dir * Math.PI / 180, x = 50 + Math.sin(r) * 34, y = 50 - Math.cos(r) * 34, p = v.power / 100, e = v.soft / 100;
      s.innerHTML ||= `<div class="lab-light"><i></i><b></b></div>`;
      const [sh, ball] = s.firstChild.children;
      s.firstChild.style.background = `hsl(35 12% ${30 + p * 55}%)`;
      ball.style.background = `radial-gradient(circle at ${x}% ${y}%, hsl(30 40% ${55 + p * 43}%), hsl(24 38% ${26 + p * 30}%) ${34 + e * 22}%, hsl(20 32% ${6 + e * 22}%) ${62 + e * 48}%)`;
      sh.style.transform = `translateX(${-Math.sin(r) * 46}%) scaleX(${1 + Math.abs(Math.sin(r)) * .7})`;
      sh.style.filter = `blur(${2 + e * 20}px)`; sh.style.opacity = .85 - e * .5;
    },
    say: (v) => lines("조명을 아래처럼 바꿔 줘", [["방향", v.dir ? `${v.dir < 0 ? "왼쪽" : "오른쪽"}으로 ${Math.abs(v.dir)}도` : "바로 위"], ["빛의 성질", v.soft < 40 ? "그림자 경계가 또렷한 하드 라이트" : v.soft > 60 ? "그림자 경계가 흐린 소프트 라이트" : "하드와 소프트의 중간"], ["세기", v.power + "%"]]),
  },
  camera: {
    title: "카메라 움직임",
    controls: [{ key: "move", label: "종류", options: ["줌 인", "돌리 인", "팬", "트래킹", "틸트"], value: "줌 인" }, range("sec", "시간", 1, 6, 3, "초", .5)],
    view(s, v) {
      s.innerHTML = `<div class="lab-cam"><svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="#cfe0ea"/><g><circle cx="232" cy="46" r="15" fill="#fff"/><path d="M-160 124L-70 62L-10 104L60 48L132 108L200 66L270 112L350 58L480 124V300H-160Z" fill="#8fa9b8"/></g><g><path d="M-160 124H480V400H-160Z" fill="#7d9a72"/><path d="M132 92L160 70L188 92V130H132Z" fill="#f3ede2"/><path d="M126 94L160 66L194 94Z" fill="#a4543f"/><path d="M153 108H167V130H153Z" fill="#5b4a3e"/></g><g fill="#2f4a38"><path d="M22 176L48 84L74 176Z"/><path d="M252 180L282 70L312 180Z"/><path d="M-120 176L-94 90L-68 176Z"/><path d="M386 180L412 80L438 180Z"/></g></svg></div>`;
      // 줌·팬·틸트는 모든 층이 똑같이, 돌리·트래킹은 가까운 층일수록 크게 움직인다
      const M = { "줌 인": ["scale(1.5)", "scale(1.5)", "scale(1.5)"], "돌리 인": ["scale(1.04)", "scale(1.5)", "scale(2.3)"], "팬": Array(3).fill("translateX(-70px)"), "트래킹": ["translateX(-10px)", "translateX(-45px)", "translateX(-120px)"], "틸트": Array(3).fill("translateY(40px)") }[v.move];
      s.querySelectorAll("g").forEach((g, i) => loop(g, [{ transform: "none", easing: "ease-in-out" }, { transform: M[i], offset: .82 }, { transform: M[i] }], { duration: v.sec / .82 * 1000 }));
    },
    say: (v) => lines("카메라를 아래처럼 움직여 줘", [["움직임", { "줌 인": "제자리에서 렌즈만 당기는 줌 인", "돌리 인": "카메라가 앞으로 다가가는 돌리 인", "팬": "제자리에서 오른쪽으로 고개를 돌리는 팬", "트래킹": "카메라가 오른쪽으로 이동하는 트래킹", "틸트": "제자리에서 위로 고개를 드는 틸트" }[v.move]], ["시간", v.sec + "초"]]),
  },
  metrics: {
    title: "광고 숫자 읽기",
    controls: [range("cost", "광고비", 10, 300, 100, "만 원", 10), range("view", "노출", 1, 50, 20, "만 회"), range("ctr", "클릭률", .2, 5, 1, "%", .1), range("cvr", "구매 전환율", .5, 10, 2, "%", .5), range("price", "주문당 금액", 1, 10, 3, "만 원")],
    calc(v) { const click = v.view * 1e4 * v.ctr / 100, buy = click * v.cvr / 100, cost = v.cost * 1e4; return { cpc: cost / click, cpa: cost / buy, roas: buy * v.price * 1e4 / cost * 100 }; },
    view(s, v) {
      const r = this.calc(v);
      s.innerHTML = `<dl class="lab-num"><div><dt>ROAS</dt><dd>${Math.round(r.roas).toLocaleString("ko-KR")}%</dd></div><div><dt>CPC</dt><dd>${won(r.cpc)}</dd></div><div><dt>CPA</dt><dd>${won(r.cpa)}</dd></div></dl>`;
    },
    say(v) { const r = this.calc(v); return lines("아래 광고 성과에서 먼저 고칠 숫자를 골라 줘", [["광고비", v.cost + "만 원"], ["클릭률", v.ctr + "%"], ["구매 전환율", v.cvr + "%"], ["CPA", won(r.cpa)], ["ROAS", Math.round(r.roas) + "%"]]); },
  },
};
let count = 0;

// 퀴즈 그림처럼 조정 막대 없이 화면만 그린다
export function view(type, stage, values) {
  LABS[type].view(stage, { ...Object.fromEntries(LABS[type].controls.map((c) => [c.key, c.value])), ...values });
}

// 글마다 제목·처음 값을 바꿀 수 있다: { "type": "letter", "title": "…", "values": { "track": 10 } }
export function lab({ type, title, values = {} }) {
  const L = LABS[type], v = {}, id = ++count;
  const root = el(`<section class="lab"><h3></h3><div class="lab-stage"></div><div class="ctrls"></div><div class="prompt short"><pre></pre><button type="button" class="copy">복사</button></div></section>`);
  root.querySelector("h3").textContent = title || L.title;
  const stage = root.querySelector(".lab-stage"), ctrls = root.querySelector(".ctrls"), pre = root.querySelector("pre"), copy = root.querySelector(".copy");
  const draw = () => { L.view(stage, v); pre.textContent = L.say(v); };
  for (const c of L.controls) {
    v[c.key] = values[c.key] ?? c.value;
    if (c.options) {
      const g = el(`<div class="pick" role="radiogroup" aria-label="${c.label}"></div>`);
      for (const o of c.options) {
        const b = el(`<label><input type="radio"><span>${o}</span></label>`), i = b.firstChild;
        i.name = `lab${id}-${c.key}`; i.checked = o === v[c.key]; i.onchange = () => { v[c.key] = o; draw(); };
        g.append(b);
      }
      ctrls.append(g);
    } else {
      const r = el(`<label class="slide"><span>${c.label}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}"><output></output></label>`), i = r.children[1], out = r.lastChild;
      const put = () => { v[c.key] = +i.value; out.textContent = i.value + c.unit; i.style.setProperty("--at", (i.value - c.min) / (c.max - c.min) * 100 + "%"); };
      i.value = v[c.key]; put(); i.oninput = () => { put(); draw(); };
      ctrls.append(r);
    }
  }
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(pre.textContent); copy.textContent = "복사됨"; } catch { copy.textContent = "길게 눌러 복사"; }
    setTimeout(() => { copy.textContent = "복사"; }, 1600);
  };
  draw();
  return root;
}
