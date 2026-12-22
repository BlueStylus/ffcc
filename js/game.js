"use strict";
// Game logic. Content (names, prices, text, art) is in data.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- STATE ----------
  const fresh = () => ({
    milk: 0, run: 0, all: 0, taps: 0, petals: 0, blooms: 0,
    helpers: {}, upgrades: {}, scenes: {}, viewed: {}, said: {},
    sound: true, last: Date.now(), started: Date.now(),
  });
  let S = fresh();
  let amount = 1;            // 1, 10 or "max"
  let tab = "helpers";
  let boostUntil = 0;
  let flowerAt = Date.now() + 60e3, flowerGone = 0;

  // Every upgrade in one list: the ones in data.js plus the helper tiers.
  const UPGRADES = [
    ...DATA.upgrades.map((u) => ({ ...u, ready: () => S.run >= u.at })),
    ...DATA.helpers.flatMap((h) => DATA.tiers.map((t, i) => ({
      id: h.id + (i + 1), helper: h.id, img: h.img, kind: "helper", cost: h.cost * t.cost,
      name: `${h.name}: ${t.name}`, text: `${h.name} makes twice as much.`,
      ready: () => owned(h) >= t.need,
    }))),
  ].sort((a, b) => a.cost - b.cost);

  // ---------- NUMBERS ----------
  const SUFFIX = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  function fmt(n, small) {
    if (n < 1000) return small && n < 100 ? String(Math.floor(n * 10 + 1e-6) / 10) : String(Math.floor(n + 1e-6));
    let i = Math.floor(Math.log10(n) / 3);
    if (i >= SUFFIX.length) return n.toExponential(2).replace("e+", "e");
    let v = n / 10 ** (i * 3);
    if (v >= 1000 && i + 1 < SUFFIX.length) { v /= 1000; i++; }
    const d = v < 10 ? 2 : v < 100 ? 1 : 0;
    return (Math.floor(v * 10 ** d + 1e-6) / 10 ** d).toFixed(d).replace(/\.0+$/, "") + SUFFIX[i];
  }

  // ---------- RULES ----------
  const owned = (h) => S.helpers[h.id] || 0;
  const has = (kind) => UPGRADES.filter((u) => u.kind === kind && S.upgrades[u.id]);
  const product = (kind) => has(kind).reduce((a, u) => a * u.power, 1);
  const everything = () => (1 + S.petals * DATA.petalBonus) * product("all") * (Date.now() < boostUntil ? 3 : 1);
  const helperRate = (h) => h.rate * 2 ** UPGRADES.filter((u) => u.helper === h.id && S.upgrades[u.id]).length * everything();
  const perSecond = () => DATA.helpers.reduce((a, h) => a + (owned(h) ? owned(h) * helperRate(h) : 0), 0);
  const perTap = () => product("click") * everything() + perSecond() * has("percent").reduce((a, u) => a + u.power, 0);

  const costOf = (h, n) => Math.ceil(h.cost * DATA.costGrowth ** owned(h) * (DATA.costGrowth ** n - 1) / (DATA.costGrowth - 1) - 1e-6);
  function buyCount(h) {
    if (amount !== "max") return amount;
    let n = 1;
    while (n < 1000 && costOf(h, n + 1) <= S.milk) n++;
    return n;
  }
  const petalsWaiting = () => Math.max(0, Math.floor(Math.cbrt(S.all / DATA.bloomAt) + 1e-9) - S.petals);

  function earn(n) { S.milk += n; S.run += n; S.all += n; }

  // Pays out the time since the last check. Long gaps count as being away.
  function catchUp() {
    const now = Date.now();
    const secs = Math.max(0, (now - S.last) / 1000);
    S.last = now;
    if (secs < 120) { earn(perSecond() * secs); return; }
    boostUntil = 0;
    const made = perSecond() * Math.min(secs, DATA.offlineHours * 3600) * DATA.offlineRate;
    earn(made);
    if (made >= 1) say(DATA.tip.back.replace("{amount}", `${fmt(made)} ${DATA.currency}`), 9);
  }

  // ---------- SAVING ----------
  function save() {
    try { localStorage.setItem(DATA.saveKey, JSON.stringify(S)); } catch { /* private mode: play without saving */ }
  }
  // Accepts only the fields we know, with sane values, so a bad code can't break the game.
  function clean(raw) {
    if (!raw || typeof raw !== "object" || !Number.isFinite(raw.milk) || !Number.isFinite(raw.all)) return null;
    const s = fresh();
    for (const k of ["milk", "run", "all", "taps", "petals", "blooms", "last", "started"])
      if (Number.isFinite(raw[k]) && raw[k] >= 0) s[k] = raw[k];
    s.last = Math.min(s.last, Date.now());
    s.sound = raw.sound !== false;
    for (const h of DATA.helpers) {
      const n = Math.floor(Number(raw.helpers?.[h.id]));
      if (n > 0 && n < 1e5) s.helpers[h.id] = n;
    }
    for (const u of UPGRADES) if (raw.upgrades?.[u.id]) s.upgrades[u.id] = 1;
    for (const c of DATA.scenes) {
      if (raw.scenes?.[c.id]) s.scenes[c.id] = 1;
      if (raw.viewed?.[c.id]) s.viewed[c.id] = 1;
    }
    for (const k of Object.keys(DATA.tip.lines)) if (raw.said?.[k]) s.said[k] = 1;
    return s;
  }

  // ---------- SOUND ----------
  let audio;
  function pop(from, to, len = 0.09, vol = 0.07) {
    if (!S.sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + len);
    } catch { /* no audio available */ }
  }

  // ---------- TIP ----------
  let busyUntil = 0, queue = [];
  function show(text, secs) {
    $("speech").textContent = text;
    busyUntil = Date.now() + secs * 1000;
    if (!calm.matches) $("tip").animate([{ transform: "none" }, { transform: "translateY(-7px) rotate(-5deg)" }, { transform: "none" }], 300);
  }
  function say(text, secs = 6) { queue.push([text, secs]); talk(); }
  function talk() { if (queue.length && Date.now() >= busyUntil) show(...queue.shift()); }
  function once(key) {
    if (S.said[key]) return;
    S.said[key] = 1;
    say(DATA.tip.lines[key], 5);
  }

  // ---------- BUILDING THE PAGE ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const set = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  const picture = (src) => { const i = el("img"); i.src = src; i.alt = ""; i.draggable = false; return i; };

  const helperRows = DATA.helpers.map((h) => {
    const li = el("li", "row"), face = el("span", "face"), info = el("div", "info");
    face.append(picture(h.img));
    const name = el("h3", "", h.name), job = el("p", "", h.job), rate = el("p", "made");
    info.append(name, job, rate);
    const count = el("span", "owned"), buy = el("button", "buy");
    buy.type = "button";
    const label = el("span"), price = el("b");
    buy.append(label, price);
    buy.onclick = () => hire(h, buy);
    li.append(face, info, count, buy);
    $("helpers").append(li);
    return { h, li, name, job, rate, count, buy, label, price };
  });

  function hire(h, btn) {
    const n = buyCount(h), cost = costOf(h, n);
    if (S.milk < cost) return nope(btn);
    S.milk -= cost;
    S.helpers[h.id] = owned(h) + n;
    pop(420, 840, 0.14);
    once("firstHire");
    draw();
  }
  function nope(btn) {
    pop(190, 130, 0.12);
    if (!calm.matches) btn.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], 160);
  }

  let upgradeKey = "";
  const upgradeButtons = new Map();
  function drawUpgrades() {
    const list = UPGRADES.filter((u) => !S.upgrades[u.id] && u.ready());
    const key = list.map((u) => u.id).join();
    if (key !== upgradeKey) {
      upgradeKey = key;
      upgradeButtons.clear();
      $("upgrades").replaceChildren(...list.map((u) => {
        const li = el("li", "row"), face = el("span", "face"), info = el("div", "info");
        face.append(picture(u.img || (u.kind === "all" ? "assets/flower.svg" : "assets/bottle.svg")));
        info.append(el("h3", "", u.name), el("p", "", u.text));
        const buy = el("button", "buy");
        buy.type = "button";
        buy.append(el("span", "", "Buy"), el("b", "", fmt(u.cost)));
        buy.setAttribute("aria-label", `Buy ${u.name} for ${fmt(u.cost)}`);
        buy.onclick = () => {
          if (S.milk < u.cost) return nope(buy);
          S.milk -= u.cost;
          S.upgrades[u.id] = 1;
          pop(520, 1100, 0.2);
          draw();
        };
        li.append(face, info, buy);
        upgradeButtons.set(u, buy);
        return li;
      }));
      $("no-upgrades").hidden = list.length > 0;
    }
    let ready = 0;
    for (const [u, b] of upgradeButtons) {
      const ok = S.milk >= u.cost;
      b.classList.toggle("poor", !ok);
      if (ok) ready++;
    }
    if (ready) once("upgrade");
    badge("upgrades", ready);
  }
  function badge(name, n) {
    $("badge-" + name).hidden = !n;
    set($("badge-" + name), String(n));
  }

  function art(scene) {
    if (!scene.art) {
      const box = el("div", "placeholder");
      box.append(picture("assets/flower.svg"), el("span", "", "Scene art goes here"));
      return box;
    }
    if (/\.(mp4|webm)$/i.test(scene.art)) {
      const v = el("video");
      Object.assign(v, { src: scene.art, loop: true, muted: true, autoplay: true, playsInline: true });
      return v;
    }
    return picture(scene.art);
  }
  let galleryKey = "";
  function drawGallery() {
    const key = DATA.scenes.map((c) => (S.viewed[c.id] ? 2 : S.scenes[c.id] ? 1 : 0)).join("");
    if (key !== galleryKey) {
      galleryKey = key;
      $("gallery").replaceChildren(...DATA.scenes.map((c, i) => {
        const li = el("li"), b = el("button", "card");
        b.type = "button";
        if (S.scenes[c.id]) {
          b.append(art(c), el("span", "name", c.title));
          if (!S.viewed[c.id]) b.append(el("span", "new", "New"));
          b.onclick = () => openScene(c);
        } else {
          b.disabled = true;
          const box = el("div", "placeholder locked");
          box.append(el("span", "", String(i + 1)));
          b.append(box, el("span", "name", `Make ${fmt(c.at)}`));
        }
        li.append(b);
        return li;
      }));
      badge("gallery", DATA.scenes.filter((c) => S.scenes[c.id] && !S.viewed[c.id]).length);
    }
  }
  function openScene(c) {
    S.viewed[c.id] = 1;
    $("scene-art").replaceChildren(art(c));
    $("scene-title").textContent = c.title;
    $("scene-text").textContent = c.text;
    $("scene").showModal();
    draw();
  }

  function ask(title, text, yes, then) {
    $("ask-title").textContent = title;
    $("ask-text").textContent = text;
    $("ask-yes").textContent = yes;
    $("ask-yes").onclick = () => { $("ask").close(); then(); };
    $("ask").showModal();
  }

  // ---------- DRAWING ----------
  function draw() {
    const rate = perSecond();
    set($("count"), fmt(S.milk));
    const boosted = Date.now() < boostUntil;
    set($("rate"), `${DATA.currency} · ${fmt(rate, true)} per second${boosted ? " · x3!" : ""}`);
    $("stage").classList.toggle("boosted", boosted);

    // The stage fills with milk as you approach the next scene.
    const next = DATA.scenes.find((c) => !S.scenes[c.id]);
    const prev = Math.max(0, ...DATA.scenes.filter((c) => S.scenes[c.id]).map((c) => c.at));
    const full = next ? Math.min(1, Math.max(0, (S.all - prev) / (next.at - prev))) : 1;
    $("milk").style.transform = `translateY(${(1 - full) * 100}%)`;

    if (tab === "helpers") {
      let teaser = false;
      for (const r of helperRows) {
        const known = owned(r.h) > 0 || S.all >= r.h.cost * 0.5 || r.h === DATA.helpers[0];
        r.li.hidden = !known && teaser;
        if (!known) teaser = true;
        r.li.classList.toggle("unknown", !known);
        set(r.name, known ? r.h.name : "???");
        set(r.job, known ? r.h.job : "Keep going to meet them");
        const n = buyCount(r.h), cost = costOf(r.h, n);
        set(r.rate, known ? `${fmt(helperRate(r.h), true)} per second each` : "");
        set(r.count, owned(r.h) ? String(owned(r.h)) : "");
        set(r.label, n > 1 ? `Hire ${n}` : "Hire");
        set(r.price, fmt(cost));
        r.buy.classList.toggle("poor", S.milk < cost);
        const aria = `Hire ${n} ${known ? r.h.name : "unknown helper"} for ${fmt(cost)}, you have ${owned(r.h)}`;
        if (r.buy.getAttribute("aria-label") !== aria) r.buy.setAttribute("aria-label", aria);
      }
    }
    drawUpgrades();
    drawGallery();
    set($("next-scene"), next ? `Next scene at ${fmt(next.at)} all-time. You're at ${fmt(S.all)}.` : "You've unlocked every scene!");

    if (tab === "more") {
      const p = petalsWaiting();
      set($("bloom-info"), `Start over with nothing but your gallery, and gain petals. Each petal makes everything ${Math.round(DATA.petalBonus * 100)}% faster, forever. You have ${S.petals}. ` +
        (p ? `Bloom now for ${p} more.` : `Next petal at ${fmt(DATA.bloomAt * (S.petals + 1) ** 3)} all-time.`));
      $("bloom").disabled = !p;
      const stats = [
        ["Made this run", fmt(S.run)], ["Made all-time", fmt(S.all)], ["Per tap", fmt(perTap(), true)],
        ["Taps", fmt(S.taps)], ["Times bloomed", String(S.blooms)],
        ["Playing since", new Date(S.started).toLocaleDateString()],
      ];
      const dl = $("stats");
      if (!dl.children.length) stats.forEach(([k]) => { const d = el("div"); d.append(el("dt", "", k), el("dd")); dl.append(d); });
      stats.forEach(([, v], i) => set(dl.children[i].lastChild, v));
    }
  }

  function checkMoments() {
    if (S.taps) once("firstTap");
    if (S.milk >= DATA.helpers[0].cost && !DATA.helpers.some(owned)) once("canHire");
    for (const c of DATA.scenes) {
      if (S.scenes[c.id] || S.all < c.at) continue;
      S.scenes[c.id] = 1;
      pop(660, 1320, 0.35);
      if (c === DATA.scenes[DATA.scenes.length - 1]) once("finale");
      else say(DATA.tip.scene.replace("{title}", c.title));
    }
    if (petalsWaiting() && !S.blooms) once("bloom");
  }

  // ---------- TAPPING ----------
  function tap(x, y) {
    const n = perTap();
    earn(n);
    S.taps++;
    pop(500 + Math.random() * 160, 260, 0.07);
    if (!calm.matches) {
      $("clicker").firstElementChild.animate([{ transform: "scale(1.07,.9)" }, { transform: "scale(.96,1.05)" }, { transform: "none" }], 190);
      if (document.querySelectorAll(".plus").length < 25) {
        const box = $("stage").getBoundingClientRect(), f = el("span", "plus", "+" + fmt(n, true));
        f.style.left = x - box.left + (Math.random() * 30 - 15) + "px";
        f.style.top = y - box.top - 20 + "px";
        $("stage").append(f);
        f.onanimationend = () => f.remove();
      }
    }
    checkMoments();
    draw();
  }
  // pointerdown lets several fingers tap at once; click is kept for keyboards.
  $("clicker").addEventListener("pointerdown", (e) => { if (e.button === 0 || e.pointerType === "touch") tap(e.clientX, e.clientY); });
  $("clicker").addEventListener("click", (e) => {
    if (e.detail !== 0) return;
    const b = $("clicker").getBoundingClientRect();
    tap(b.left + b.width / 2, b.top + b.height / 3);
  });
  $("clicker").addEventListener("keydown", (e) => { if (e.repeat) e.preventDefault(); });
  $("stage").addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- LUCKY FLOWER ----------
  function flowerTick(now) {
    const f = $("flower");
    if (f.hidden && now >= flowerAt && DATA.helpers.some(owned)) {
      f.style.left = 8 + Math.random() * 66 + "%";
      f.style.top = 26 + Math.random() * 28 + "%";
      f.hidden = false;
      flowerGone = now + 13e3;
      once("flower");
    } else if (!f.hidden && now >= flowerGone) hideFlower();
  }
  function hideFlower() { $("flower").hidden = true; flowerAt = Date.now() + 60e3 + Math.random() * 90e3; }
  $("flower").onclick = () => {
    hideFlower();
    pop(700, 1500, 0.3);
    if (Math.random() < 0.5) {
      boostUntil = Date.now() + 30e3;
      say(DATA.tip.boost, 4);
    } else {
      const n = perSecond() * 90 + perTap() * 15;
      earn(n);
      say(DATA.tip.lucky.replace("{amount}", `${fmt(n)} ${DATA.currency}`), 4);
    }
    draw();
  };

  // ---------- CONTROLS ----------
  function openTab(name) {
    tab = name;
    for (const b of $("tabs").children) {
      const on = b.dataset.tab === name;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      $("view-" + b.dataset.tab).hidden = !on;
    }
    $("views").scrollTop = 0;
    draw();
  }
  $("tabs").onclick = (e) => { const b = e.target.closest("[data-tab]"); if (b) openTab(b.dataset.tab); };
  $("tabs").onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const all = [...$("tabs").children], i = all.findIndex((b) => b.dataset.tab === tab);
    const b = all[(i + step + all.length) % all.length];
    openTab(b.dataset.tab);
    b.focus();
  };
  function setAmount(v) {
    amount = v === "max" ? v : Number(v);
    for (const b of $("amounts").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.amount === String(v));
    draw();
  }
  $("amounts").onclick = (e) => { if (e.target.dataset.amount) setAmount(e.target.dataset.amount); };

  let poke = 0;
  $("tip").onclick = () => { queue = []; show(DATA.tip.poke[poke++ % DATA.tip.poke.length], 4); pop(600, 900, 0.1); };

  $("bloom").onclick = () => {
    const p = petalsWaiting();
    ask("Ready to bloom?", `You'll gain ${p} petal${p === 1 ? "" : "s"}. Your ${DATA.currency}, helpers and upgrades start over. Your gallery stays.`, "Bloom", () => {
      Object.assign(S, { petals: S.petals + petalsWaiting(), blooms: S.blooms + 1, milk: 0, run: 0, helpers: {}, upgrades: {} });
      boostUntil = 0;
      say(DATA.tip.bloomed);
      pop(330, 1320, 0.6);
      openTab("helpers");
      save();
    });
  };

  $("sound").onchange = (e) => { S.sound = e.target.checked; save(); pop(500, 800); };
  $("export").onclick = async () => {
    const code = btoa(JSON.stringify(S));
    $("code").value = code;
    try { await navigator.clipboard.writeText(code); set($("save-msg"), "Copied."); }
    catch { $("code").select(); set($("save-msg"), "Your code is in the box. Select it and copy."); }
  };
  $("import").onclick = () => {
    let s = null;
    try { s = clean(JSON.parse(atob($("code").value.trim()))); } catch { /* handled below */ }
    if (!s) return set($("save-msg"), "That code didn't work. Check that you copied all of it.");
    ask("Load this save?", `It has ${fmt(s.all)} ${DATA.currency} all-time. It replaces the game on this device.`, "Load", () => {
      restart(s);
      $("code").value = "";
      set($("save-msg"), "Loaded.");
    });
  };
  $("wipe").onclick = () => ask("Erase your save?", "Everything goes, including your gallery and petals. This can't be undone.", "Erase everything", () => {
    restart(fresh());
    once("welcome");
    openTab("helpers");
  });
  function restart(s) {
    S = s;
    boostUntil = 0; queue = []; busyUntil = 0;
    hideFlower();
    $("sound").checked = S.sound;
    catchUp();
    draw();
    save();
  }

  for (const d of document.querySelectorAll("dialog"))
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  $("scene").addEventListener("close", () => $("scene-art").replaceChildren());

  // ---------- START ----------
  document.title = DATA.title;
  $("title").textContent = DATA.title;
  $("clicker").setAttribute("aria-label", `Make ${DATA.currency}`);
  $("tip").firstElementChild.src = DATA.tip.img;
  $("tip").setAttribute("aria-label", `Talk to ${DATA.tip.name}`);
  let stored = null;
  try { stored = clean(JSON.parse(localStorage.getItem(DATA.saveKey))); } catch { /* start fresh */ }
  if (stored) S = stored;
  $("sound").checked = S.sound;
  catchUp();
  once("welcome");
  if (!$("speech").textContent) show(DATA.tip.poke[1], 0);
  setAmount("1");
  openTab("helpers");

  setInterval(() => { catchUp(); flowerTick(Date.now()); checkMoments(); talk(); draw(); }, 100);
  setInterval(save, 10e3);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
  addEventListener("pagehide", save);
})();
