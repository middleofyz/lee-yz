// 홈 제목 모션: 3초 뒤 미니어처들이 나타나 글자를 밀고 인덱스 3장을 꽂고 글자를 칠한다. 아래쪽 바닥에서는 계속 돌아다닌다
// 위치 단위 u = 제목 영역 너비 / 1440. 화면 크기가 바뀌어도 비율이 유지된다
(() => {
  const START = 3000;                       // 등장까지 기다리는 시간(ms)
  // 필름 인덱스 3장, 아래부터. gap = Z와의 간격(u), tip = Info 선에서 색이 시작하는 자리(u), end = 끝(u), small = 좁은 화면의 끝(화면 너비 비율), tilt = 기울기(도)
  const TABS = [
    { color: "yellow", text: "이유진", gap: 31, tip: 38, end: 1128, small: .67, tilt: -.45 },
    { color: "blue", text: "BX 디자이너", gap: 35, tip: 24, end: 1172, small: .775, tilt: .5 },
    { color: "red", text: "브랜드에 인덱스를 꽂는", gap: 28, tip: 30, end: 1262, small: .885, tilt: -.6 },
  ];
  const CW = 360, CH = 400, STAND = 372, EDGE = 8, FOOT = 6, SHEET = "assets/crew/crew.webp?v=8";
  const ROW = { R: 0, B: 1, Y: 2, W: 3 };
  const COLS = 14, F = { stand: 0, step: 1, pass: 2, push: 3, push2: 4, up: 5, hit: 6, point: 3, wave: 5, kick: 7, arms: 8, fixA: 9, fixB: 10, rest: 11, rollA: 12, rollB: 13 };
  const SIZE = .8;                          // 미니어처 크기
  const TOUCH = new Set(["push", "push2", "hit", "fixA", "fixB", "rollA", "rollB"]);                       // 왼쪽 끝이 닿는 그림
  const HEAD = { push: 90, push2: 90, hit: 206, fixA: 145, fixB: 135, rollA: 140, rollB: 126 };                  // 닿는 그림의 머리 위치(칸 px)

  const hero = document.getElementById("hero"), h1 = hero?.querySelector(".wordmark");
  if (!h1) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const div = (cls, parent) => { const e = document.createElement("div"); e.className = cls; parent.append(e); return e; };
  const clamp = (a, v, b) => Math.max(a, Math.min(v, b));
  const ease = (t) => t * t * (3 - 2 * t);
  const rand = (a, b) => a + Math.random() * (b - a);

  let letters = [], ink, base, stage, floor, air, rig, tabs = [], M, showing = false, held = null;
  let p = 0, v = 0, hop = 0;                // 제목: 밀린 정도, 힘, 튐
  let rigX = 400;
  const actors = [], jobs = new Set();

  /* ── 준비 ── */
  // 글자를 하나씩 나누되 원래 자간·커닝 위치를 그대로 지킨다
  function splitTitle() {
    const text = h1.textContent, node = h1.firstChild, r = document.createRange();
    const em = parseFloat(getComputedStyle(h1).fontSize);
    const left = [...text].map((_, i) => (r.setStart(node, i), r.setEnd(node, i + 1), r.getBoundingClientRect().left - h1.getBoundingClientRect().left));
    const wide = h1.getBoundingClientRect().width;
    const cs = getComputedStyle(h1), g = document.createElement("canvas").getContext("2d");
    g.font = `${cs.fontWeight} 200px ${cs.fontFamily}`;
    const a = g.measureText(text[0]), z = g.measureText(text.at(-1));
    ink = { l: -a.actualBoundingBoxLeft / 200, r: z.actualBoundingBoxRight / 200, h: a.actualBoundingBoxAscent / 200 };
    h1.setAttribute("aria-label", text);
    h1.textContent = "";
    letters = [...text].map((c) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; s.setAttribute("aria-hidden", "true"); h1.append(s); return s; });
    base = document.createElement("i"); base.className = "base"; h1.append(base);
    letters.forEach((s, i) => { const d = left[i] - (s.getBoundingClientRect().left - h1.getBoundingClientRect().left); s.style.marginLeft = `${d / em}em`; });
    letters.at(-1).style.marginRight = `${(wide - h1.getBoundingClientRect().width) / em}em`; // 가운데 정렬 유지
  }

  function measure() {
    const W = hero.clientWidth, H = hero.clientHeight, s = W / 1440, box = hero.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(h1).fontSize);
    const pad = parseFloat(getComputedStyle(document.querySelector(".feed-head")).paddingLeft);
    const info = document.querySelector(".lane.info").getBoundingClientRect().left - box.left;
    const y = h1.offsetTop + base.offsetTop + base.offsetHeight;
    // 인덱스 3장 묶음의 세로 가운데 = 글자의 세로 가운데
    // 좁은 화면(640px 이하)에서는 밀리면서 제목이 작아지고, 남는 자리를 인덱스가 써서 글자가 읽히게 한다
    const slim = W <= 640, q = slim ? .62 : 1, font = W * .047;
    const mid = y - ink.h * em * q / 2, pitch = Math.min(slim ? font / .5 / .84 : 105 * s, (Math.min(mid, H - mid) - 12 * s) / 1.5), h = pitch * .84, yt = mid + pitch * 1.5 - (pitch - h) / 2;
    const l = h1.offsetLeft + letters[0].offsetLeft + ink.l * em, z = h1.offsetLeft + letters.at(-1).offsetLeft + ink.r * em;
    const zr = pad + (z - l) * q, from = TABS.map((t) => zr + (slim ? 9 + t.tip * .1 : t.gap * s)), tips = TABS.map((t, i) => slim ? from[i] + 20 + t.tip * .1 : info + t.tip * s), ends = TABS.map((t) => slim ? t.small * W : t.end * s);
    M = { W, H, s, y, yt, pitch, h, from, ends, l, z, q, go: pad - l, at: letters.map((c) => h1.offsetLeft + c.offsetLeft - l), k: Math.max(97 * Math.min(s, H / 325), 44) * SIZE / STAND };
    letters.forEach((c) => { c.style.transformOrigin = `0 ${y - h1.offsetTop - c.offsetTop}px`; });
    tabs.forEach((t, i) => { t.el.style.cssText = `width:${ends[i] - from[i]}px;height:${h}px;top:${yt - pitch * i - h}px;font-size:${slim ? font : h * .46}px;line-height:${h}px`; t.el.was = null; t.film.style.width = `${tips[i] - from[i]}px`; t.tip.style.cssText = `border-radius:0 ${h * .16}px ${h * .16}px 0;padding-left:${h * .3}px`; });
    if (rig) {
      const g = 6 * s, R = W + 60 * s, d1 = yt - pitch, d2 = yt - pitch * 2, a = ends[1] + g, b = ends[2] + g, w = Math.max(1.4, 3 * s);
      const col = (x0, x1, t, u) => `M${x0} ${u}V${t}M${x1} ${u}V${t}`, x = (x0, x1, t, u) => `M${x0} ${u}L${x1} ${t}M${x0} ${t}L${x1} ${u}`;
      const i = 8 * s, m = b - 4 * s;
      rig.innerHTML = `<svg width="${R}" height="${H}" fill="none" stroke="currentColor"><path stroke-width="${w * 1.4}" d="M${a} ${d1}H${R}M${b} ${d2}H${R}"/><path stroke-width="${w}" d="${col(a + i, m, d1, yt)}${col(b + i, W - i, d2, yt)}"/><path stroke-width="${w / 2}" d="${x(a + i, m, d1, yt)}${x(b + i, W - i, d1, yt)}${x(b + i, W - i, d2, d1)}"/></svg>`;
    }
    if (floor) M.fk = clamp(76, W * .092, 132) * SIZE / STAND;
  }

  /* ── 미니어처 ── */
  function actor(who, x, onFloor) {
    const a = { who, x, lv: 0, low: false, f: "stand", right: false, dist: 0, up: 0, sq: 0, floor: onFloor, onK: 0, el: div("mini", onFloor ? floor : stage) };
    a.grip = div("grip", a.el);
    a.grip.addEventListener("pointerdown", (e) => grab(a, e));
    actors.push(a); return a;
  }
  const kOf = (a) => a.floor ? M.fk : M.k;
  const off = (a, cells) => cells * kOf(a) / M.s;   // 그림 칸 px → u
  // 바뀐 값만 화면에 쓴다
  const put = (el, v) => { if (el.was !== v) { el.was = v; el.style.transform = v; } };
  const keys = new WeakMap();
  const cell = (st, f, who, k) => {
    const key = f + who + k; if (keys.get(st) === key) return; keys.set(st, key);
    st.width = `${CW * k}px`; st.height = `${CH * k}px`;
    st.backgroundPosition = `${F[f] / (COLS - 1) * 100}% ${ROW[who] / 3 * 100}%`;
  };
  function draw(a) {
    const k = kOf(a), touch = TOUCH.has(a.f), head = touch ? HEAD[a.f] : CW / 2;
    const edge = touch ? EDGE : a.f === "up" && a.who === "Y" ? -18 : CW / 2;
    const left = a.x * M.s - (a.right ? CW - edge : edge) * k;
    const top = (a.floor ? 0 : (a.low ? M.yt : M.y) - a.lv * M.pitch - CH * k) + FOOT * k;
    const y = top - (a.f === "pass" ? 5 * k : 0) - a.up * k + lift(a);
    cell(a.el.style, a.f, a.who, k);
    put(a.el, `translate(${left}px,${y}px)${a.tilt ? ` rotate(${a.tilt}deg)` : ""}${a.right ? " scaleX(-1)" : ""}${a.sq ? ` scale(${1 + a.sq * .5},${1 - a.sq})` : ""}`);
    if (a.head !== head) { a.head = head; a.grip.style.left = `${(head - 85 + (touch ? 20 : 0)) / CW * 100}%`; }
  }

  /* ── 잡아서 끌기 ── */
  function grab(a, e) {
    if (held || e.button > 0) return;
    e.preventDefault();
    const k = kOf(a), el = div("mini", air), sx = e.clientX, sy = e.clientY;
    const box = a.el.getBoundingClientRect(), hx = box.left + (a.right ? CW - a.head : a.head) * k;
    const h = held = { a, x: hx, y: box.top + 28 * k, tx: sx, ty: sy, t: 0, ang: 0, spin: 0, free: false };
    let moved = false;
    a.el.style.opacity = 0; document.documentElement.classList.add("holding");
    try { a.grip.setPointerCapture(e.pointerId); } catch {}
    el.style.transformOrigin = `50% ${28 / CH * 100}%`;
    h.el = el; h.k = k;
    h.show = (f, flip, ang) => { cell(el.style, f, a.who, k); put(el, `translate(${h.x - CW / 2 * k}px,${h.y - 28 * k}px) rotate(${ang}deg)${flip ? " scaleX(-1)" : ""}`); };
    h.home = () => { const b = a.el.getBoundingClientRect(); return { x: b.left + (a.right ? CW - a.head : a.head) * k, y: b.top + 28 * k }; };
    const paintHeld = h.flail = () => { const n = Math.floor(h.t * 9) % 4; h.show(n % 2 ? "arms" : "kick", n > 1, h.ang + 5 * Math.sin(h.t * 21)); };
    const swing = (dt) => {
      const px = h.x, q = 1 - Math.exp(-dt * 26);
      h.t += dt; h.x += (h.tx - h.x) * q; h.y += (h.ty - h.y) * q;
      const vx = dt ? (h.x - px) / dt : 0;       // 끄는 방향 반대로 몸이 흔들린다
      h.spin += ((clamp(-55, vx * .06, 55) - h.ang) * 130 - h.spin * 7) * dt; h.ang += h.spin * dt;
      paintHeld();
    };
    swing.who = "air"; jobs.add(swing); paintHeld(); wake();
    const move = (ev) => { if (ev.pointerId !== e.pointerId) return; h.tx = ev.clientX; h.ty = ev.clientY; if (Math.hypot(h.tx - sx, h.ty - sy) > 5) moved = true; };
    const drop = async (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      for (const [t, f] of [["pointermove", move], ["pointerup", drop], ["pointercancel", drop]]) removeEventListener(t, f);
      document.documentElement.classList.remove("holding");
      jobs.delete(swing);
      await BACK[way(h, a)](h, a);
      el.remove(); a.el.style.opacity = "";
      await run(.45, (q) => { a.sq = .22 * Math.cos(q * 14) * (1 - q) ** 2; }, "air");
      a.sq = 0;
      const under = !moved && ev.type === "pointerup" && (a.grip.style.pointerEvents = "none", document.elementFromPoint(sx, sy)?.closest(".card, button, a"));
      a.grip.style.pointerEvents = "";
      if (!moved && !under) { const u = a.up; await run(.5, (q) => { a.up = u + 90 * Math.sin(Math.PI * q); }, "air"); a.up = u; } // 콕 누르면 폴짝
      held = null;
      // 끌지 않고 누르기만 했으면 뒤에 가려진 것이 눌린다
      under?.click?.();
    };
    for (const [t, f] of [["pointermove", move], ["pointerup", drop], ["pointercancel", drop]]) addEventListener(t, f);
  }

  /* ── 놓았을 때 자리로 돌아가는 방법 ── */
  let lastWay = "";
  function way(h, a) {
    const to = h.home(), far = Math.hypot(h.x - to.x, h.y - to.y);
    if (far < 30) return "arc";
    const list = ["arc", "roll"];
    if (far > 160) list.push("crane");
    if (to.y - h.y > 150) list.push("glide", "glide");
    if (a.floor && !a.up && to.y - h.y > 60) list.push("fall", "fall");
    const pick = list.filter((w) => w !== lastWay);
    return lastWay = pick[Math.floor(Math.random() * pick.length)];
  }
  const toss = (h, sec, high, spin = 0) => {
    const x0 = h.x, y0 = h.y, a0 = h.ang;
    return run(sec, (q, dt) => {
      const b = h.home(), w = ease(q);
      h.t += dt; h.x = x0 + (b.x - x0) * w; h.y = y0 + (b.y - y0) * w - Math.sin(Math.PI * q) * high;
      if (spin) h.show("arms", false, a0 * (1 - w) + spin * w); else { h.ang = a0 * (1 - w); h.flail(); }
    }, "air");
  };
  const gap = (h) => { const b = h.home(); return Math.hypot(h.x - b.x, h.y - b.y); };
  const BACK = {
    arc: (h) => toss(h, clamp(.3, gap(h) / 1300, .75), Math.min(120, gap(h) * .25)),
    // 공중제비
    roll: (h) => toss(h, clamp(.55, gap(h) / 900, 1), 130, h.home().x < h.x ? -720 : 720),
    // 필름 인덱스를 낙하산처럼 잡고 살랑살랑 내려온다
    async glide(h, a) {
      const x0 = h.x, y0 = h.y, a0 = h.ang, top = canopy(h.el, a);
      await run(clamp(1.3, gap(h) / 330, 2.6), (q) => {
        const b = h.home(), w = ease(q), s = Math.sin(q * Math.PI * 4) * (1 - q);
        h.x = x0 + (b.x - x0) * w + s * 34; h.y = y0 + (b.y - y0) * (q * .6 + w * .4);
        h.show(a.who === "Y" ? "rest" : "arms", false, a0 * Math.max(0, 1 - q * 5) + s * 13);
      }, "air");
      top.remove();
    },
    // 바닥으로 떨어져 한 번 튀고, 뛰어서 돌아간다
    async fall(h) {
      const y0 = h.y, a0 = h.ang, y1 = h.home().y, sec = Math.sqrt(2 * (y1 - y0) / 2600);
      await run(sec, (q, dt) => { h.t += dt; h.y = y0 + (y1 - y0) * q * q; h.ang = a0 * (1 - q); h.flail(); }, "air");
      await run(.32, (q) => { h.y = y1 - 34 * Math.sin(Math.PI * q); h.show("arms", false, 0); }, "air");
      await run(.35, () => h.show("stand", false, 0), "air");
      const x0 = h.x, d = h.home().x - x0;
      await run(Math.max(.05, Math.abs(d) / 420), (q) => { h.x = x0 + (h.home().x - x0) * q; h.show(Math.floor(Math.abs(d) * q / 26) % 2 ? "pass" : "step", d > 0, 0); }, "air");
    },
    // 크레인 고리가 내려와 들어 옮긴다
    async crane(h) {
      const rope = div("hook", air), a0 = h.ang, x0 = h.x, y0 = h.y, up = Math.min(y0, Math.max(70, Math.min(y0, h.home().y) - 70));
      const line = (y) => { rope.style.transform = `translate(${h.x}px,${y}px)`; };
      await run(.4, (q, dt) => { h.t += dt; h.ang = a0 * (1 - q); h.flail(); line(y0 * ease(q)); }, "air");
      await run(.35, (q) => { h.y = y0 + (up - y0) * ease(q); h.show("arms", false, 0); line(h.y); }, "air");
      let px = h.x;
      await run(clamp(.4, Math.abs(h.home().x - x0) / 620, 1.5), (q, dt) => {
        h.x = x0 + (h.home().x - x0) * ease(q);
        const to = clamp(-24, dt ? (h.x - px) / dt * .035 : 0, 24); px = h.x; h.ang += (to - h.ang) * Math.min(1, dt * 7);
        h.show("arms", false, h.ang); line(h.y);
      }, "air");
      const y2 = h.y, a2 = h.ang;
      await run(.45, (q) => { const b = h.home(); h.x = b.x; h.y = y2 + (b.y - y2) * ease(q); h.show("arms", false, a2 * (1 - q)); line(h.y); }, "air");
      const y3 = h.y; run(.45, (q) => line(y3 * (1 - q * q) - 20 * q), "air").then(() => rope.remove());
    },
  };
  // 머리 위로 든 필름 인덱스
  const canopy = (el, a) => div(`canopy ix-${{ R: "yellow", B: "red", Y: "blue", W: "yellow" }[a.who]}`, el);

  /* ── 시간 ── */
  // who: 이 동작의 주인. 잡혀 있는 동안 주인의 동작이 멈춘다. 꽂는 순서 중에는 제목 쪽 전체가 함께 멈춘다
  const run = (sec, fn, who) => new Promise((done) => {
    let t = 0; const job = (dt) => { t += dt; const q = Math.min(1, t / sec); fn?.(q, dt); if (q === 1) { jobs.delete(job); done(); } };
    job.who = who; jobs.add(job);
  });
  const paused = (j) => held && j.who !== "air" && (j.who === held.a || (showing && !held.a.floor && !j.who?.floor));
  function walk(a, x, speed = 170) {
    a.right = x > a.x;
    return new Promise((done) => {
      const job = (dt) => {
        const d = Math.min(speed * dt, Math.abs(x - a.x));
        a.x += a.right ? d : -d; stride(a, d, "step", "pass");
        if (Math.abs(x - a.x) < .01) { a.f = "stand"; a.right = false; jobs.delete(job); done(); }
      };
      job.who = a; jobs.add(job);
    });
  }
  function stride(a, d, one, two) { a.dist += d; a.f = Math.floor(a.dist / off(a, 78)) % 2 ? two : one; }
  async function pose(a, f, sec) { a.f = f; await run(sec, null, a); a.f = "stand"; }
  async function cheer(a) { a.f = "rest"; await run(1.2, (q) => { a.up = 45 * Math.abs(Math.sin(q * Math.PI * 3)); }, a); a.up = 0; a.f = "stand"; }

  let last = 0, seen = true, raf = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    for (const j of [...jobs]) if (!paused(j)) j(dt);
    paint();
    wake();
  }
  // 글 화면이 전체를 덮는 휴대폰에서는 뒤에서 움직이지 않는다
  const covered = () => innerWidth <= 800 && document.body.classList.contains("split");
  function wake() { if (!raf && (seen || held) && jobs.size && !covered()) raf = requestAnimationFrame(tick); }
  const shrink = () => 1 + (M.q - 1) * p;
  function titleX(i) { return p * M.go - v * 14 * M.s * i / 5; }
  function paint() {
    letters.forEach((c, i) => { put(c, `translate(${titleX(i) + M.at[i] * (shrink() - 1)}px,${-hop * 5 * M.s * (1 + i % 2)}px) rotate(${-v * (1 + i * 1.2)}deg) scale(${shrink()})`); });
    tabs.forEach((t, i) => { put(t.el, `translateX(${M.from[i] + (t.x - t.hit) * M.s}px) rotate(${t.ang.toFixed(2)}deg)`); });
    if (rig) rig.style.transform = `translateX(${rigX * M.s}px)`;
    actors.forEach(draw);
  }

  /* ── 순서 ── */
  // 붙은 쪽을 축으로 끝만 살랑거린다. 맞거나 꽂히면 잠깐 더 떨린다(shake)
  let clock = 0;
  function sway(dt) {
    clock += dt;
    tabs.forEach((t, i) => {
      t.shake *= Math.exp(-dt * 3.2); t.air += ((t.free ? 1 : 0) - t.air) * Math.min(1, dt * 2);
      t.ang = TABS[i].tilt * t.set + t.air * (.28 * Math.sin(clock * 1.7 + i * 2.1) + .12 * Math.sin(clock * 2.9 + i)) + t.shake * .7 * Math.sin(clock * 24);
    });
  }
  // 기울어진 인덱스 위에 선 캐릭터의 발 높이
  const lift = (a) => a.on === undefined ? 0 : Math.tan(tabs[a.on].ang * Math.PI / 180) * (a.x * M.s - M.from[a.on]) * a.onK;

  const zEnd = () => (M.l + (M.z - M.l) * shrink() + titleX(5)) / M.s, end = (i) => M.ends[i] / M.s;

  async function pushTitle([a, b, c], boss) {
    const team = [a, b, c], at = (i) => zEnd() + off(a, 215) * i;
    await Promise.all(team.map((m, i) => walk(m, at(i) + off(m, 82), 230)));
    let prev = zEnd();
    const hold = () => { const now = zEnd(), d = Math.abs(now - prev); prev = now; team.forEach((m, i) => { m.x = at(i); stride(m, d, "push", "push2"); }); };
    boss.f = "point";
    await run(.7, (q) => { v = .6 * Math.sin(Math.PI * q); hold(); });
    const n = 4;
    await run(3, (q) => {
      const h = q * n, i = Math.min(n - 1, Math.floor(h)), f = h - i;
      p = (i + ease(f)) / n;
      v = (.35 + .65 * Math.sin(Math.PI * f)) * Math.min(1, q * 10, (1 - q) * 10);
      hold();
    });
    team.forEach((m) => { m.x += off(m, 82); m.f = "stand"; });
    boss.f = "stand";
    run(.5, (q) => { v = -.3 * Math.sin(Math.PI * q) * (1 - q); });
    await run(.35);
  }

  async function insert(i, who) {
    const t = tabs[i], from = 1440 - M.from[i] / M.s + 20;
    who.lv = i; who.right = false;
    let prev = from;
    await run(.85, (q) => {
      t.x = from * (1 - q) ** 1.5;
      who.x = end(i) + t.x; stride(who, prev - t.x, "push", "push2"); prev = t.x;
    });
    who.f = "push"; t.shake = 1; run(.4, (q) => { t.set = ease(q); });
    run(.32, (q) => { const b = Math.sin(Math.PI * q) * (1 - q); t.hit = 14 * b; hop = b; who.x = end(i) - t.hit; });
  }

  // 노란 인덱스 끝 또는 화면 끝을 망치로 두드린다
  async function hammer(who, times = 2, onHit = (q) => tap(0, q)) {
    for (let n = 0; n < times; n++) {
      who.f = "up"; await run(.26, null, who);
      who.f = "hit"; run(.2, onHit, who); if (who.floor) chips(who);
      await run(.22, null, who);
    }
  }
  function tap(i, q) { tabs[i].hit = 7 * Math.sin(Math.PI * q); if (q < .5) tabs[i].shake = Math.max(tabs[i].shake, .7); }
  function chips(a) {                       // 망치질할 때 튀는 조각
    const k = M.fk, right = a.right, x0 = right ? M.W : 0;
    for (let i = 0; i < 4; i++) {
      const c = div(`chip ix-${["red", "blue", "yellow"][i % 3]}`, floor), vx = rand(60, 190) * (right ? -1 : 1), vy = rand(120, 260), z = rand(9, 16) * k * 2;
      c.style.width = c.style.height = `${z}px`;
      run(.6, (q) => { const t = q * .6; c.style.transform = `translate(${x0 + vx * t - (right ? z : 0)}px,${-(150 * k + vy * t - 620 * t * t)}px) rotate(${q * 400}deg)`; c.style.opacity = q > .7 ? (1 - q) / .3 : 1; }, a).then(() => c.remove());
    }
  }

  async function jump(a, x, lv) {
    const x0 = a.x, l0 = a.lv; a.right = x > x0; a.f = "step";
    await run(.42, (q) => { a.x = x0 + (x - x0) * q; a.lv = l0 + (lv - l0) * q; a.up = 95 * Math.sin(Math.PI * q); }, a);
    a.up = 0; a.right = false; a.f = "stand";
  }

  // 롤러를 위아래로 굴리며 왼쪽부터 글자를 칠한다. 롤러가 지나간 칸만 보인다
  async function paintWord(a, i) {
    const { word } = tabs[i], left = () => (M.from[i] + word.offsetLeft) / M.s, wide = () => word.offsetWidth / M.s;
    await walk(a, left() + off(a, 132), 340);
    const n = Math.max(6, Math.ceil(wide() / 22));
    await run(n * .16, (q) => {
      const c = Math.min(n - 1, Math.floor(q * n)), f = q * n - c, down = c % 2 === 0;
      const x = c / n * 100, z = (c + 1) / n * 100, y = (down ? f : 1 - f) * 100;
      a.x = left() + wide() * (c + f * .5) / n;
      a.f = (f < .5) === down ? "rollA" : "rollB";
      word.style.clipPath = down ? `polygon(0 0,${z}% 0,${z}% ${y}%,${x}% ${y}%,${x}% 100%,0 100%)` : `polygon(0 0,${x}% 0,${x}% ${y}%,${z}% ${y}%,${z}% 100%,0 100%)`;
    }, a);
    word.style.clipPath = "";
    a.x += off(a, 132); a.f = "stand";
    await run(.3, null, a);
  }

  async function show() {
    showing = true;
    const R = actor("R", 1500), B = actor("B", -70), Y = actor("Y", 1600), W = actor("W", 1720);
    wander();
    await Promise.all([
      walk(B, 1105, 260),
      (async () => { await walk(R, 1140); await run(.4, null, R); await walk(R, 1190); })(),
      (async () => { await walk(Y, 1280); await pose(Y, "up", .5); await run(.3); await pose(Y, "up", .4); })(),
      (async () => { await walk(W, 1385); await pose(W, "wave", .9); })(),
    ]);
    await pushTitle([B, R, Y], W);
    run(.9, (q) => { rigX = 400 * (1 - ease(q)); });
    await Promise.all([B, R, Y, W].map((a, i) => walk(a, 1540 + i * 10, 520)));
    for (const a of [B, R, Y, W]) a.low = true;   // 이제부터 인덱스 아랫변이 바닥
    // 글자를 칠할 때 옷과 인덱스 색이 겹치지 않게 빨강→노란 인덱스, 노랑→파란 인덱스, 파랑→빨간 인덱스
    const step = async (a) => { await run(.35, null); a.x += off(a, 82); a.f = "stand"; };
    const one = insert(0, R).then(() => step(R));
    await run(.55);
    const two = insert(1, Y).then(() => run(.35)).then(() => hammer(Y, 2, (q) => tap(1, q))).then(() => { Y.x += off(Y, 198); Y.f = "stand"; });
    await run(.55); await insert(2, B); await step(B); await two; await one;
    // 한 칸 아래 인덱스 위에 올라서서 칠한다
    // 발판이 빠지면 칠하기 시작하고, 다 칠하면 끝까지 걸어가 바닥으로 뛰어내린다
    const climb = (a, i) => { a.on = i - 1; run(.42, (q) => { a.onK = q; }, a); return jump(a, end(i - 1) - off(a, 110), i - 1 + M.h / M.pitch); };
    const down = async (a, i) => {
      await walk(a, end(i - 1) - off(a, 70), 420);
      run(.42, (q) => { a.onK = 1 - q; }, a); await jump(a, end(i - 1) + off(a, 170), 0); a.on = undefined;
    };
    await Promise.all([climb(B, 2), climb(Y, 1)]);
    await run(1, (q) => { rigX = 400 * q * q; });
    rig.remove(); rig = null;
    await Promise.all([
      paintWord(B, 2).then(() => down(B, 2)).then(() => walk(B, 1540, 330)),
      run(.35).then(() => paintWord(Y, 1)).then(() => down(Y, 1)).then(() => walk(Y, 1262, 200)),
      run(.7).then(() => paintWord(R, 0)).then(() => walk(R, 1540, 330)),
    ]);
    tabs.forEach((t) => { t.free = true; });       // 다 칠하고 나면 살랑거리기 시작
    for (const a of [B, R]) { a.el.remove(); actors.splice(actors.indexOf(a), 1); }
    showing = false;
    cheer(Y).then(() => idleY(Y));
    await walk(W, 1376); await pose(W, "wave", 1.2);
    idleW(W);
  }

  async function idleY(a) {
    for (;;) {
      await run(rand(2, 5), null, a);
      const r = Math.random();
      if (r < .3) { await walk(a, end(0) + off(a, 198), 90); a.x = end(0); await hammer(a, 3); a.x += off(a, 198); a.f = "stand"; }
      else if (r < .5) await cheer(a);
      else await walk(a, rand(1190, 1290), 80);
    }
  }
  async function idleW(a) {
    for (;;) {
      await run(rand(2, 5), null, a);
      const r = Math.random();
      if (r < .3) await pose(a, "wave", 1); else if (r < .6) await pose(a, "rest", 2.6); else await walk(a, rand(1345, 1410), 80);
    }
  }

  // 화면 끝 수리: 빨강은 페인트칠, 파랑은 볼트 조이기, 노랑은 망치질
  async function fixEdge(a, right, speed) {
    const gap = off(a, a.who === "Y" ? 198 : 137);
    await walk(a, right ? 1440 - gap : gap, speed);
    a.right = right; a.x = right ? 1440 : 0;
    await fix(a, right);
    a.f = "stand"; a.right = false; a.x = right ? 1440 - gap : gap;
    await run(.4, null, a);
    if (Math.random() < .6) await rest(a);
  }
  async function fix(a, right) {
    if (a.who === "Y") await hammer(a, 4, null);
    else if (a.who === "B") for (let n = 0; n < 6; n++) { a.f = n % 2 ? "fixB" : "fixA"; await run(n % 2 ? .3 : .22, null, a); }
    else {
      const bar = div("paint ix-red", floor);
      if (right) bar.style.left = "auto", bar.style.right = 0;
      bar.style.bottom = `${a.up * M.fk}px`;
      for (let n = 0; n < 5; n++) {
        a.f = n % 2 ? "fixB" : "fixA";
        await run(.42, (q) => { bar.style.transform = `scaleY(${Math.min(1, (n + q) / 3)})`; }, a);
      }
      run(2.5, (q) => { bar.style.opacity = q < .6 ? 1 : (1 - q) / .4; }, a).then(() => bar.remove());
    }
  }
  // 벽을 짚고 올라가 높은 곳을 고친 뒤, 미끄러지거나 뛰어내리거나 필름을 타고 내려온다
  async function climb(a, right, speed) {
    const k = M.fk, edge = right ? 1440 : 0, side = right ? -1 : 1, high = clamp(150, innerHeight * rand(.3, .62), 620);
    await walk(a, edge + side * off(a, 82), speed);
    a.right = right; a.x = edge;
    await run(high / 105, (q) => { a.up = high * q / k; a.f = Math.floor(high * q / 22) % 2 ? "push2" : "push"; }, a);
    await fix(a, right);
    const up = a.up, r = Math.random();
    if (r < .3) { a.f = "push"; await run(high / 620 + .25, (q) => { a.up = up * (1 - q * q); }, a); a.x = edge + side * off(a, 82); }
    else {
      const x0 = edge + side * off(a, 110), far = side * (r < .75 ? rand(200, 420) : 170); a.to = x0 + far; a.right = false;
      if (r < .75) {
        const top = canopy(a.el, a); a.f = a.who === "Y" ? "rest" : "arms";
        await run(high / 150, (q) => { const s = Math.sin(q * Math.PI * 4) * (1 - q); a.x = x0 + far * ease(q) + s * 16; a.up = up * (1 - q); a.tilt = s * 11; }, a);
        top.remove(); a.tilt = 0;
      } else { a.f = "kick"; await run(Math.sqrt(high / 1000) + .2, (q) => { a.x = x0 + far * q; a.up = up * (1 - q * q) + 260 * q * (1 - q); }, a); }
    }
    a.up = 0; a.f = "stand"; a.right = false;
    await run(.4, (q) => { a.sq = .2 * Math.cos(q * 14) * (1 - q) ** 2; }, a); a.sq = 0;
    if (Math.random() < .5) await rest(a);
  }
  // 블록을 화면 밖에서 밀고 들어와 잠깐 쉬었다가 반대쪽으로 밀고 나간다
  async function haul(a, right, speed) {
    const out = right ? 1440 : 0, dir = right ? -1 : 1, w = 170 * M.fk, brick = div(`brick ix-${{ R: "blue", B: "yellow", Y: "red" }[a.who]}`, floor);
    brick.style.width = `${w}px`; brick.style.height = `${w * .56}px`;
    const slide = () => put(brick, `translateX(${a.x * M.s - (right ? w : 0)}px)`);
    const push = (from, to) => run(Math.abs(to - from) / speed, (q) => { const x = from + (to - from) * q; stride(a, Math.abs(x - a.x), "push", "push2"); a.x = x; slide(); }, a);
    slide(); brick.style.visibility = "hidden";
    await walk(a, out - dir * (off(a, 82) + w / M.s + 60), speed * 1.4);
    // 미는 손이 블록에 닿는 쪽: 오른쪽에서 왼쪽으로 밀 때 블록은 손의 왼쪽
    a.right = !right; a.x = out - dir * (w / M.s + 40); slide(); brick.style.visibility = "";
    const mid = rand(480, 960); a.to = mid;
    await push(a.x, mid);
    a.right = false; a.x = mid - dir * off(a, 110); a.f = "stand"; await run(.3, null, a); await rest(a);
    a.right = !right; a.x = mid;
    await push(mid, 1440 - out + dir * (w / M.s + 20));
    brick.remove(); a.right = false; a.f = "stand"; a.x -= dir * off(a, 82);
  }
  // 앉아서 한 잔, 땀 닦기, 만세
  const rest = (a) => a.who === "Y" ? cheer(a) : pose(a, "rest", a.who === "R" ? 3.2 : 1.6);

  function wander() {
    const small = M.W < 600, crew = small ? "RB" : "RBY", n = crew.length, all = [];
    [...crew].forEach(async (who, i) => {
      const a = actor(who, i % 2 ? -110 : 1550, true), sp = small ? 260 : rand(85, 120);
      all.push(a);
      const clear = (x) => all.every((o) => o === a || Math.abs((o.to ?? o.x) - x) > off(a, 260));
      const go = (x) => { a.to = x; return x; };
      await run(i * .5 + .01, null, a);
      await walk(a, go(1440 * ((i * 2 + 1) % n + .5) / n), sp);   // 서로 다른 구역에서 시작
      for (let n = 0; ; n++) {
        await run(rand(.8, 2.4), null, a);
        const r = !i && !n ? .3 : Math.random(), right = Math.random() < .5, side = right ? 1400 : 40;  // 첫 동작 하나는 벽 타기
        if (r < .2 && clear(side)) { go(side); await fixEdge(a, right, sp); }
        else if (r < .42 && clear(side)) { go(side); await climb(a, right, sp); }
        else if (r < .52) await haul(a, right, sp);
        else if (r < .64) await rest(a);
        else { let x, t = 0; do x = rand(80, 1360); while (++t < 12 && (!clear(x) || Math.abs(x - a.x) < 150)); await walk(a, go(x), sp); }
      }
    });
  }

  /* ── 시작 ── */
  const ready = () => seen && !document.hidden && !document.body.classList.contains("split");
  async function init() {
    await document.fonts.load(`500 100px "SUIT Variable"`, "LEE-YZ").catch(() => {});
    if (!still.matches) await Promise.all([new Promise((r) => setTimeout(r, START)), (async () => { const i = new Image(); i.src = SHEET; await i.decode(); })()]);
    await document.fonts.ready;
    while (!ready()) await new Promise((r) => setTimeout(r, 400));
    splitTitle();
    stage = div("crew-stage", hero); stage.setAttribute("aria-hidden", "true");
    tabs = TABS.map(({ color, text, tilt }) => {
      const el = div(`ix ix-${color}`, stage), film = div("film", el), tip = div("tip", el), word = document.createElement("span");
      word.textContent = text; tip.append(word);
      if (!still.matches) word.style.clipPath = "inset(0 100% 0 0)";
      return { el, film, tip, word, x: still.matches ? 0 : 2000, hit: 0, ang: still.matches ? tilt : 0, set: 0, shake: 0, air: 0, free: false };
    });
    if (!still.matches) {
      rig = div("rig", stage);
      floor = div("crew-floor", document.body); floor.setAttribute("aria-hidden", "true");
      air = div("crew-air", document.body); air.setAttribute("aria-hidden", "true");
    } else p = 1;
    measure(); paint();
    new ResizeObserver(() => { measure(); paint(); }).observe(hero);
    if (!still.matches) { sway.who = "air"; jobs.add(sway); show(); }
    wake();
  }
  new IntersectionObserver(([e]) => {
    seen = e.intersectionRatio > .1; floor?.classList.toggle("off", !seen); last = performance.now(); wake();
  }, { threshold: [0, .1, .2] }).observe(hero);
  new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  init().catch(() => {});
})();
