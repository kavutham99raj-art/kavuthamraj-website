// Reduced motion (Windows "Animation effects" off, macOS "Reduce motion") keeps the site still by default;
// a visitor who opted in earlier (stored as motionOptIn) still gets motion.
const prefersReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let motionOptIn = false;
try { motionOptIn = localStorage.getItem("motionOptIn") === "1"; } catch (e) { /* storage blocked */ }
if (prefersReduce && motionOptIn) document.documentElement.classList.add("motion-ok");
const reduceMotion = prefersReduce && !motionOptIn;
// Scroll work runs at most once per frame.
const onScroll = (fn) => {
  let queued = 0;
  addEventListener("scroll", () => { queued ||= requestAnimationFrame(() => { queued = 0; fn(); }); }, { passive: true });
  fn();
};

(() => {
  /* reveal elements as they enter the viewport */
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -4% 0px" }
  );
  document.querySelectorAll(".reveal, .foot-mark").forEach((el) => io.observe(el));

  /* mobile menu: toggles, closes on a link, on Escape, on a tap outside, and when focus leaves it.
     The label stays "Menu"; aria-expanded carries the state. */
  const menu = document.querySelector(".menu");
  const nav = document.getElementById("nav");
  if (menu && nav) {
    const set = (open) => {
      nav.classList.toggle("open", open);
      menu.setAttribute("aria-expanded", String(open));
    };
    menu.addEventListener("click", () => set(!nav.classList.contains("open")));
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) { set(false); menu.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !menu.contains(e.target)) set(false);
    });
    nav.addEventListener("focusout", (e) => {
      if (nav.classList.contains("open") && !nav.contains(e.relatedTarget) && e.relatedTarget !== menu) set(false);
    });
  }
})();

/* mascot: eyes look toward the pointer */
(() => {
  const buddies = [...document.querySelectorAll(".mascot")];
  if (!buddies.length || reduceMotion || !matchMedia("(pointer: fine)").matches) return;
  const root = document.documentElement;
  addEventListener("pointermove", (e) => {
    if (root.classList.contains("still")) return;
    buddies.forEach((b) => {
      const r = b.getBoundingClientRect();
      const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      b.style.setProperty("--ex", (Math.cos(a) * 2.6).toFixed(2) + "px");
      b.style.setProperty("--ey", (Math.sin(a) * 3.4).toFixed(2) + "px");
    });
  }, { passive: true });
})();

/* visitor cursor: on a mouse or trackpad, the pointer becomes a Figma-style multiplayer cursor tagged "You".
   It trails the pointer slightly with eased motion (the "You" tag tilts with the lag) and springs in scale on
   hover and click; with reduced motion it tracks exactly. It turns into an I-beam over text, hands over to the
   native zoom cursor on screenshots, and stays off for forced colours or high contrast so OS pointer settings
   still apply. */
(() => {
  const cur = document.querySelector(".you-cursor");
  if (!cur || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(forced-colors: active), (prefers-contrast: more)").matches) return;
  const root = document.documentElement;
  let tx = 0, ty = 0, x = 0, y = 0, last = 0, raf = 0, started = false;
  const tick = (now) => {
    // frame-rate independent ease: covers ~35% of the gap every 16ms
    const k = reduceMotion ? 1 : 1 - Math.pow(0.65, Math.min(now - last, 64) / 16.7);
    last = now;
    x += (tx - x) * k;
    y += (ty - y) * k;
    const settled = Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1;
    if (settled) { x = tx; y = ty; }
    cur.style.transform = `translate(${x - 2}px, ${y - 2}px)`;
    cur.style.setProperty("--tilt", `${Math.max(-9, Math.min(9, (tx - x) * 0.35)).toFixed(2)}deg`);
    raf = settled ? 0 : requestAnimationFrame(tick);
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    tx = e.clientX; ty = e.clientY;
    if (!started) { x = tx; y = ty; started = true; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    root.classList.add("you-on");
    if (!cur.classList.contains("zoom")) cur.classList.remove("off");
  }, { passive: true });
  addEventListener("pointerover", (e) => {
    const t = e.target;
    const link = !!t.closest("a, button, summary, [role=button], [tabindex]");
    const zoom = !!t.closest(".shot a, .board a, .vd-grid a");
    cur.classList.toggle("link", link && !zoom);
    cur.classList.toggle("zoom", zoom);
    cur.classList.toggle("off", zoom);
    cur.classList.toggle("text", !link && !!t.closest("p, li, dd, dt, blockquote, h1, h2, h3, figcaption"));
    cur.classList.toggle("dark", !!t.closest(".night, .night-2, .foot, .q-dark, .ld, .on-dark"));
  }, { passive: true });
  document.addEventListener("pointerleave", () => cur.classList.add("off"));
  addEventListener("pointerdown", () => cur.classList.add("down"));
  addEventListener("pointerup", () => cur.classList.remove("down"));
})();

/* phones: a contact bar in thumb reach once the hero has scrolled away; it steps aside at Contact */
(() => {
  const bar = document.querySelector(".mbar");
  const hero = document.querySelector(".hx"), contact = document.getElementById("contact");
  if (!bar || !hero || !contact) return;
  let pastHero = false, atContact = false;
  const apply = () => bar.classList.toggle("show", pastHero && !atContact);
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; apply(); }).observe(hero);
  new IntersectionObserver(([e]) => { atContact = e.isIntersecting; apply(); }).observe(contact);
})();

/* experience on phones: the current role stays open, older roles open on tap */
(() => {
  if (!matchMedia("(max-width: 560px)").matches) return;
  document.querySelectorAll(".xp-item .xp-more").forEach((d, i) => { if (i > 0) d.open = false; });
})();

/* footer: live local time in Tiruppur */
(() => {
  const el = document.querySelector(".foot-time");
  if (!el) return;
  const fmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  const tick = () => { el.textContent = fmt.format(new Date()) + " IST"; };
  tick();
  setInterval(tick, 30000);
})();

/* experience: the rail fills as you scroll and each role's dot lights up when it reaches the middle */
(() => {
  const list = document.querySelector(".xp-list");
  if (!list) return;
  const items = [...list.querySelectorAll(".xp-item")];
  onScroll(() => {
    const r = list.getBoundingClientRect(), mid = innerHeight * 0.6;
    if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
    const tops = items.map((li) => li.getBoundingClientRect().top);
    list.style.setProperty("--p", Math.min(1, Math.max(0, (mid - r.top) / r.height)).toFixed(3));
    items.forEach((li, i) => li.classList.toggle("on", tops[i] < mid));
  });
})();

/* case pages: the chapter list marks the section being read */
(() => {
  const links = [...document.querySelectorAll(".toc a")];
  if (!links.length) return;
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const heads = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  onScroll(() => {
    let cur = heads[0];
    for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.35) cur = h;
    links.forEach((a) => a.classList.toggle("on", a === byId.get(cur.id)));
  });
})();

/* home: the header marks the section on screen (visibility of system status) */
(() => {
  const links = [...document.querySelectorAll(".nav a[href*='#']")].filter((a) => a.pathname === location.pathname || a.getAttribute("href").startsWith("index.html#") && /\/(index\.html)?$/.test(location.pathname));
  const map = links.map((a) => [a, document.getElementById(a.hash.slice(1))]).filter(([, el]) => el);
  if (!map.length) return;
  onScroll(() => {
    let cur = null;
    for (const [a, el] of map) if (el.getBoundingClientRect().top < innerHeight * 0.4) cur = a;
    map.forEach(([a]) => (a === cur ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  });
})();

/* contact: copy the email address for people without a mail app (error prevention) */
(() => {
  document.querySelectorAll(".copy-mail").forEach((btn) => {
    if (!navigator.clipboard) { btn.hidden = true; return; }
    const label = btn.querySelector("b") || btn;
    const text = label.textContent;
    const status = btn.parentElement.querySelector(".copy-status");
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        label.textContent = "Copied ✓";
        status.textContent = "Email address copied";
      } catch (e) {
        label.textContent = "Couldn't copy, select it instead";
      }
      setTimeout(() => { label.textContent = text; status.textContent = ""; }, 2400);
    });
  });
})();

/* "Let's talk": three ways to reach me in one menu, so a recruiter without a mail app isn't stuck */
(() => {
  const btn = document.querySelector(".talk-btn");
  const pop = document.getElementById("talk-pop");
  if (!btn || !pop) return;
  const set = (open) => { btn.setAttribute("aria-expanded", String(open)); pop.hidden = !open; };
  btn.addEventListener("click", (e) => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    set(open);
    if (open && e.detail === 0) pop.querySelector(".talk-row").focus(); // keyboard users land inside the menu
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { set(false); btn.focus(); } });
  addEventListener("click", (e) => { if (!pop.hidden && !e.target.closest(".talk")) set(false); });
  btn.parentElement.addEventListener("focusout", (e) => { if (!btn.parentElement.contains(e.relatedTarget)) set(false); });
})();

/* Titan, Steadfast and Sporfy Tracker cards: the animated banners only run while on screen */
(() => {
  const demos = document.querySelectorAll(".ld, .ab");
  if (!demos.length || reduceMotion) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("play", e.isIntersecting)), { threshold: 0.25 });
  demos.forEach((d) => io.observe(d));
})();

/* design-system specimen: switch the theme to watch one semantic token resolve differently */
(() => {
  const ds = document.querySelector(".ds");
  const group = ds && ds.querySelector(".ds-mode");
  if (!group) return;
  group.hidden = false;
  group.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    ds.dataset.mode = b.dataset.mode;
    group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
})();

/* footer wordmark: hovering a letter selects it like a Figma layer, with its size underneath */
(() => {
  const letters = document.querySelectorAll(".foot-mark span:not(.sp)");
  letters.forEach((l) => l.addEventListener("pointerenter", () => {
    const r = l.getBoundingClientRect();
    l.dataset.size = `${Math.round(r.width)} × ${Math.round(r.height)}`;
  }));
})();

/* Figma activity: the streak counts up once, when it scrolls into view */
(() => {
  const el = document.querySelector(".streak-n");
  if (!el || reduceMotion) return;
  const to = Number(el.dataset.to);
  el.textContent = "0";
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1400);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  io.observe(el);
})();

/* Cyberdine tap flow: both rows step together, so "After" is sent while "Before" is still waiting for a captain.
   Plays once when it scrolls into view; Replay runs it again. Reduced motion shows every step at once. */
(() => {
  document.querySelectorAll(".flow").forEach((flow) => {
    const btn = flow.querySelector(".flow-play");
    if (reduceMotion) { btn.hidden = true; return; }
    const steps = [...flow.querySelectorAll("li[data-step]")];
    const last = Math.max(...steps.map((s) => Number(s.dataset.step)));
    let timer = 0;
    const play = () => {
      clearInterval(timer);
      flow.classList.add("is-playing");
      steps.forEach((s) => s.classList.remove("on", "hit"));
      let n = 0;
      timer = setInterval(() => {
        n += 1;
        steps.filter((s) => Number(s.dataset.step) === n).forEach((s) => {
          s.classList.add("on", "hit");
          setTimeout(() => s.classList.remove("hit"), 320);
        });
        if (n >= last) { clearInterval(timer); flow.classList.remove("is-playing"); }
      }, 520);
    };
    btn.addEventListener("click", play);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!document.documentElement.classList.contains("motion-off")) play();
    }, { threshold: 0.5 });
    io.observe(flow);
  });
})();

/* private interview assignment: the blurred card in Concepts opens a password dialog. The case is an encrypted file
   (AES-GCM, key from the password with PBKDF2), fetched, decrypted here and shown in a full-screen dialog.
   There is no page or link for it. */
(() => {
  const card = document.querySelector("[data-private]");
  if (!card || !window.crypto || !crypto.subtle) return;
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const make = (cls, html) => {
    const d = document.createElement("dialog");
    d.className = cls; d.innerHTML = html; document.body.append(d);
    d.addEventListener("close", () => { d.remove(); if (!document.querySelector("dialog[open]")) document.documentElement.style.overflow = ""; });
    return d;
  };
  const show = (d) => { document.documentElement.style.overflow = "hidden"; d.showModal(); };
  const decrypt = async (file, password) => {
    const f = await (await fetch(file)).json();
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(f.salt), iterations: f.iter, hash: "SHA-256" },
      await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]),
      { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(f.iv) }, key, b64(f.data)));
  };
  card.addEventListener("click", () => {
    const d = make("pw-dialog", `<form class="pw-form" autocomplete="off"><h2 class="krona">Interview assignment</h2><p>This is private. Enter the password you were given.</p><label class="label" for="pw-in">Password</label><div class="pw-row"><input id="pw-in" type="password" required autocomplete="off"><button class="btn solid" type="submit">Unlock</button></div><p class="pw-msg" role="status" aria-live="polite"></p><button class="pw-x" type="button" aria-label="Close">×</button></form>`);
    const form = d.querySelector("form"), msg = d.querySelector(".pw-msg"), btn = d.querySelector(".btn");
    d.querySelector(".pw-x").addEventListener("click", () => d.close());
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      msg.textContent = "Unlocking…"; btn.disabled = true;
      try {
        const html = await decrypt(card.dataset.private, d.querySelector("#pw-in").value);
        const v = make("private-view", `<button class="pv-x" type="button" aria-label="Close">×</button><div class="pv-body">${html}</div>`);
        v.querySelector(".pv-x").addEventListener("click", () => v.close());
        show(v); d.close();
        v.querySelector(".pv-body").scrollTop = 0;
      } catch { msg.textContent = "That password didn't work. Please try again."; btn.disabled = false; }
    });
    show(d);
  });
})();

/* visual design: the banner opens every poster in a full-screen dialog (markup is in the page, images load when it opens) */
(() => {
  const btn = document.querySelector("[data-vd]"), dlg = document.querySelector(".vd-dialog");
  if (!btn || !dlg || !dlg.showModal) return;
  btn.addEventListener("click", () => { document.documentElement.style.overflow = "hidden"; dlg.showModal(); dlg.querySelector(".pv-body").scrollTop = 0; });
  dlg.querySelector(".pv-x").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => { if (!document.querySelector("dialog[open]")) document.documentElement.style.overflow = ""; });
})();

/* visual design: a poster or the video opens in a popup viewer (previous, next, arrow keys, swipe) instead of a new tab.
   The links stay real, so a modified click (new tab) and no-JS still work. */
(() => {
  const dlg = document.querySelector(".vd-dialog");
  if (!dlg || !dlg.showModal) return;
  const items = [...dlg.querySelectorAll(".vd-grid figure")].map((fig) => {
    const a = fig.querySelector("a"), img = fig.querySelector("img");
    return { a, video: a.dataset.video, poster: a.dataset.poster, href: a.href, alt: (img && img.alt) || "", cap: fig.querySelector("figcaption").textContent };
  });
  let lb, stage, cap, idx = 0;
  const build = () => {
    lb = document.createElement("dialog"); lb.className = "vd-lb"; lb.setAttribute("aria-label", "Poster viewer");
    lb.innerHTML = `<button class="vd-lb-x" type="button" aria-label="Close">×</button><button class="vd-lb-prev" type="button" aria-label="Previous">‹</button><button class="vd-lb-next" type="button" aria-label="Next">›</button><figure class="vd-lb-stage"></figure><p class="vd-lb-cap" aria-live="polite"></p>`;
    document.body.append(lb);
    stage = lb.querySelector(".vd-lb-stage"); cap = lb.querySelector(".vd-lb-cap");
    lb.querySelector(".vd-lb-x").addEventListener("click", () => lb.close());
    lb.querySelector(".vd-lb-prev").addEventListener("click", () => show(idx - 1));
    lb.querySelector(".vd-lb-next").addEventListener("click", () => show(idx + 1));
    stage.addEventListener("click", (e) => { if (e.target === stage) lb.close(); });
    lb.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(idx - 1); else if (e.key === "ArrowRight") show(idx + 1); });
    let x0 = null;
    lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) show(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
    lb.addEventListener("close", () => {
      stage.textContent = "";
      if (!document.querySelector("dialog[open]")) document.documentElement.style.overflow = "";
    });
  };
  const show = (i) => {
    idx = (i + items.length) % items.length;
    const it = items[idx];
    stage.textContent = "";
    let el;
    if (it.video) { el = document.createElement("video"); el.controls = true; el.autoplay = true; el.playsInline = true; el.poster = it.poster; el.src = it.video; }
    else { el = document.createElement("img"); el.src = it.href; el.alt = it.alt; }
    stage.append(el);
    cap.textContent = `${it.cap}  ·  ${idx + 1} / ${items.length}`;
  };
  items.forEach((it, k) => it.a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (!lb) build();
    show(k);
    document.documentElement.style.overflow = "hidden";
    if (!lb.open) lb.showModal();
    lb.querySelector(".vd-lb-x").focus({ preventScroll: true });
  }));
})();

/* Steadfast case: swimlane flow charts play step by step; the add-a-lead demo, the wireframe slider, the task-flow
   stepper and the estimation model respond to input. Without JS everything shows its first, complete state. */
(() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelectorAll("[data-fc]").forEach((fc) => {
    const btn = fc.querySelector(".flow-play"), nodes = [...fc.querySelectorAll(".fc-node")];
    if (reduceMotion) return;
    btn.hidden = false;
    let timer = 0;
    const play = () => {
      clearInterval(timer);
      fc.classList.add("is-playing");
      nodes.forEach((n) => n.classList.remove("on", "hit"));
      let i = 0;
      timer = setInterval(() => {
        const n = nodes[i++];
        n.classList.add("on", "hit");
        setTimeout(() => n.classList.remove("hit"), 420);
        if (i >= nodes.length) { clearInterval(timer); setTimeout(() => fc.classList.remove("is-playing"), 600); }
      }, 650);
    };
    btn.addEventListener("click", play);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.4 });
    io.observe(fc);
  });

  document.querySelectorAll("[data-lead]").forEach((demo) => {
    const run = demo.querySelector("[data-run]"), prompt = demo.querySelector("[data-prompt]"), text = prompt.textContent;
    const prog = demo.querySelector("[data-prog]"), pct = demo.querySelector("[data-pct]"), msg = demo.querySelector("[data-msg]");
    const form = demo.querySelector("[data-form]"), submit = form.querySelector("button"), result = demo.querySelector("[data-result]");
    const inputs = [...form.querySelectorAll("input")];
    run.hidden = false;
    let token = 0;
    const setP = (p) => { prog.style.setProperty("--p", `${p}%`); pct.textContent = `${p}%`; };
    const go = async () => {
      const me = ++token;
      run.disabled = true; submit.disabled = true; result.textContent = "";
      inputs.forEach((i) => { i.value = ""; i.parentElement.classList.remove("is-ai", "is-you"); });
      if (!reduceMotion) {
        demo.classList.add("is-typing"); prompt.textContent = "";
        for (let k = 0; k < text.length && me === token; k += 3) { prompt.textContent = text.slice(0, k + 3); await wait(18); }
        demo.classList.remove("is-typing");
      }
      prompt.textContent = text;
      msg.textContent = "Smart AI in action! Reading your files";
      for (let p = 0; p <= 100 && me === token; p += reduceMotion ? 100 : 5) { setP(p); await wait(reduceMotion ? 0 : 60); }
      if (me !== token) return;
      msg.textContent = "Done. Check the fields, then submit";
      for (const i of inputs) { i.value = i.dataset.v; i.parentElement.classList.add("is-ai"); if (!reduceMotion) await wait(180); }
      submit.disabled = false; run.disabled = false; run.textContent = "Run again";
    };
    run.addEventListener("click", go);
    inputs.forEach((i) => i.addEventListener("input", () => {
      const l = i.parentElement;
      if (l.classList.contains("is-ai") || l.classList.contains("is-you")) { l.classList.remove("is-ai"); l.classList.add("is-you"); }
    }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const edited = inputs.filter((i) => i.parentElement.classList.contains("is-you")).length;
      result.innerHTML = `Lead added${edited ? `, ${edited} field${edited > 1 ? "s" : ""} corrected by you` : ""}. AI winning score <b>72%</b>`;
      submit.disabled = true;
    });
  });

  document.querySelectorAll("[data-cmp]").forEach((c) => {
    const stage = c.querySelector(".cmp-stage"), range = c.querySelector("input");
    range.addEventListener("input", () => stage.style.setProperty("--x", `${range.value}%`));
  });

  document.querySelectorAll("[data-tf]").forEach((tf) => {
    const btns = [...tf.querySelectorAll(".tf-s")], card = tf.querySelector(".tf-card");
    const state = card.querySelector("[data-state]"), owner = card.querySelector("[data-owner]"), x = card.querySelector("[data-x]"), av = card.querySelector(".tf-av");
    let cur = 0;
    const show = (i) => {
      cur = (i + btns.length) % btns.length;
      const b = btns[cur], who = [...b.classList].find((k) => k.startsWith("is-")).slice(3);
      btns.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      card.className = `tf-card is-${who}`;
      state.textContent = b.textContent; owner.textContent = b.dataset.owner; x.textContent = b.dataset.x;
      av.textContent = who === "ai" ? "AI" : who === "human" ? b.dataset.owner.split(/[ ,]/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : who === "done" ? "✓" : "+";
    };
    btns.forEach((b, i) => b.addEventListener("click", () => show(i)));
    tf.querySelector("[data-prev]").addEventListener("click", () => show(cur - 1));
    tf.querySelector("[data-next]").addEventListener("click", () => show(cur + 1));
  });

  /* safeguards screen: pointing at, focusing or tapping an item lights its spot on the screen */
  document.querySelectorAll(".gd").forEach((gd) => {
    const set = (li) => { gd.querySelectorAll(".gd-list li").forEach((x) => x.classList.toggle("is-on", x === li)); li ? (gd.dataset.on = li.dataset.n) : delete gd.dataset.on; };
    gd.querySelectorAll(".gd-list li").forEach((li) => {
      li.addEventListener("pointerenter", () => set(li));
      li.addEventListener("focus", () => set(li));
      li.addEventListener("click", () => set(li));
    });
    gd.querySelector(".gd-list").addEventListener("pointerleave", (e) => e.pointerType === "mouse" && set(null));
    gd.addEventListener("focusout", (e) => !gd.contains(e.relatedTarget) && set(null));
  });
  /* on phones each group of the estimator shows only its total until opened */
  document.querySelectorAll(".est-more").forEach((btn) => btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", open);
    btn.closest(".est-g").classList.toggle("is-open", open);
  }));
  document.querySelectorAll("[data-est]").forEach((est) => {
    const fmt = (n) => `${n.toLocaleString("en-IN")} h`;
    const calc = () => {
      const base = [...est.querySelectorAll("[data-h]")].reduce((s, i) => s + Math.max(0, Number(i.value) || 0), 0);
      let total = base;
      est.querySelector('[data-sub="base"]').textContent = fmt(base);
      est.querySelectorAll("fieldset").forEach((f) => {
        const sub = f.querySelector("legend b");
        if (/^\d+$/.test(sub.dataset.sub)) {
          const v = [...f.querySelectorAll("[data-p]")].reduce((s, i) => s + (i.checked ? Math.round((base * Number(i.dataset.p)) / 100) : 0), 0);
          sub.textContent = fmt(v); total += v;
        }
      });
      const sprints = Math.max(0, Number(est.querySelector("[data-sprints]").value) || 0);
      const agile = sprints * [...est.querySelectorAll("[data-ah]")].reduce((s, i) => s + (i.checked ? Number(i.dataset.ah) : 0), 0);
      est.querySelector('[data-sub="agile"]').textContent = fmt(agile);
      est.querySelector("[data-total]").textContent = fmt(total + agile);
    };
    est.addEventListener("input", calc);
    est.addEventListener("change", calc);
  });
})();

/* Steadfast case: key flows sit behind tabs (arrow keys move between them); picking a tab plays its chart. */
(() => {
  document.querySelectorAll("[data-flows]").forEach((box) => {
    const bar = box.querySelector(".fl-bar"), tabs = [...bar.querySelectorAll("[role=tab]")], panels = [...box.querySelectorAll(".fl-panel")];
    bar.hidden = false;
    const pick = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
      if (focus) tabs[i].focus();
      const play = panels[i].querySelector(".flow-play");
      if (play && !play.hidden && box.dataset.seen) play.click();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(i));
      t.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }
      });
    });
    pick(0);
    box.dataset.seen = "1";
  });
})();

/* Steadfast case: the hero's screens start tilted back and settle flat as you scroll; the app switcher shows what
   each app does. With reduced motion the screens stay flat. */
(() => {
  const st = document.querySelector("[data-tilt]");
  if (st && !reduceMotion) onScroll(() => {
    const top = st.getBoundingClientRect().top;
    st.style.setProperty("--t", Math.min(1, Math.max(0, (top - innerHeight * 0.1) / (innerHeight * 0.55))).toFixed(3));
  });
  document.querySelectorAll("[data-sw]").forEach((sw) => {
    const tiles = [...sw.querySelectorAll(".sw-t")], info = sw.querySelector(".sw-info");
    const n = info.querySelector("[data-n]"), x = info.querySelector("[data-x]"), d = info.querySelector("[data-d]");
    tiles.forEach((t) => t.addEventListener("click", () => {
      tiles.forEach((o) => o.setAttribute("aria-pressed", String(o === t)));
      n.textContent = t.querySelector("span").textContent; n.style.setProperty("--c", t.style.getPropertyValue("--c"));
      x.textContent = t.dataset.x; d.textContent = t.dataset.d;
    }));
  });
})();


/* Steadfast case, spreadsheet to screen: the step header switches the stage; it plays through once when it scrolls
   into view, and stops as soon as someone picks a step. No autoplay with reduced motion. */
(() => {
  document.querySelectorAll("[data-x2u]").forEach((p) => {
    const btns = [...p.querySelectorAll(".x2u-step")], frames = [...p.querySelectorAll(".x2u-f")], caps = [...p.querySelectorAll("[data-c]")];
    let timer = 0;
    const show = (n) => {
      btns.forEach((b, k) => b.setAttribute("aria-pressed", String(k === n)));
      frames.forEach((f, k) => f.classList.toggle("is-on", k === n));
      caps.forEach((c, k) => (c.hidden = k !== n));
    };
    btns.forEach((b, n) => b.addEventListener("click", () => { clearInterval(timer); show(n); }));
    if (reduceMotion) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let n = 0;
      timer = setInterval(() => { n += 1; show(n); if (n >= btns.length - 1) clearInterval(timer); }, 2600);
    }, { threshold: 0.5 });
    io.observe(p.querySelector(".x2u-stage"));
  });
})();
// About: the dark marker in "Designer, analyst, builder." glides to the word whose role line is hovered or focused.
(() => {
  const h = document.querySelector(".ab-h");
  if (!h) return;
  const mark = h.querySelector(".ab-mark"), roles = document.querySelectorAll(".ab-role");
  const place = (w) => {
    const el = h.querySelector(`.ab-w[data-w="${w}"]`);
    if (!el) return;
    h.dataset.on = w;
    const pad = el.offsetHeight * 0.12;
    Object.assign(mark.style, { left: el.offsetLeft - pad + "px", top: el.offsetTop + "px", width: el.offsetWidth + pad * 2 + "px", height: el.offsetHeight + "px" });
    roles.forEach((r) => r.classList.toggle("is-on", r.dataset.w === w));
  };
  const rest = () => place("builder");
  roles.forEach((r) => {
    r.addEventListener("pointerenter", () => place(r.dataset.w));
    r.addEventListener("focusin", () => place(r.dataset.w));
    r.addEventListener("click", () => place(r.dataset.w));
  });
  document.querySelector(".ab-roles").addEventListener("pointerleave", rest);
  h.classList.add("has-mark");
  rest();
  addEventListener("resize", () => place(h.dataset.on));
  document.fonts && document.fonts.ready.then(() => place(h.dataset.on));
})();
/* hero: the header turns dark while the hero is under it, so the first screen reads as one piece. On a mouse or
   trackpad the layers drift a few pixels with the pointer, the figure toward it and the name away, for depth. */
(() => {
  const hero = document.querySelector(".hx"), top = document.querySelector(".top");
  if (!hero || !top) return;
  onScroll(() => top.classList.toggle("on-dark", hero.getBoundingClientRect().bottom > top.offsetHeight));
  if (reduceMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.08; y += (ty - y) * 0.08;
    hero.style.setProperty("--px", x.toFixed(3));
    hero.style.setProperty("--py", y.toFixed(3));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
  };
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
})();

/* hero portrait: the cut-out redrawn as dots on the GPU, used three ways.
   1. The opening: dots stream in from every edge, settle into the portrait, and the portrait turns into the photo.
   2. The guide: point at a button or a menu item and the photo dissolves into dots that draw where it leads (four
      cards for the work, steps for how I work, a timeline, a page, a speech bubble, an envelope), with a caption.
      Move away and they become the photo again.
   3. A click on the photo sends a ripple through it; scrolling away lifts the dots off like dust.
   Reduced motion gets the photo and nothing else; without WebGL the photo shows as it is. */
(() => {
  const hero = document.querySelector(".hx"), img = hero && hero.querySelector(".hx-me"), cap = hero && hero.querySelector(".hx-guide");
  if (!img) return;
  if (reduceMotion) { hero.classList.add("no-dots"); return; }
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  let raf = 0, ready = false;
  const fail = () => { ready = false; cancelAnimationFrame(raf); hero.classList.add("no-dots"); cv.remove(); };
  if (!gl) return fail();
  cv.className = "hx-dots";
  cv.setAttribute("aria-hidden", "true");
  cv.addEventListener("webglcontextlost", fail);

  // a dot's tone runs from the copper accent in the shadows to cream in the light; brighter dots are also bigger
  const VS = "attribute vec2 p;attribute vec2 a;uniform vec2 res;uniform float dpr;varying float t;void main(){t=a.y;vec2 c=p/res*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);gl_PointSize=a.x*dpr;}";
  const FS = "precision mediump float;varying float t;uniform float vis;void main(){float d=length(gl_PointCoord-0.5);float e=1.0-smoothstep(0.34,0.5,d);vec3 c=mix(vec3(0.55,0.34,0.23),vec3(0.957,0.925,0.878),pow(t,0.8));float al=(0.3+0.7*t)*e*vis;gl_FragColor=vec4(c*al,al);}";
  let locP, locA, uRes, uDpr, uVis, bufP, bufA;
  try {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(prog);
    locP = gl.getAttribLocation(prog, "p"); locA = gl.getAttribLocation(prog, "a");
    uRes = gl.getUniformLocation(prog, "res"); uDpr = gl.getUniformLocation(prog, "dpr"); uVis = gl.getUniformLocation(prog, "vis");
    bufP = gl.createBuffer(); bufA = gl.createBuffer();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  } catch (e) { return fail(); }

  const TAU = Math.PI * 2, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let W = 0, H = 0, dpr = 1, N = 0, cx = 0, cy = 0, maxD = 1, pitch = 5, reg = { x: 0, y: 0, w: 1, h: 1 }, cells = null;
  let POS, VX, VY, HX, HY, TX, TY, CA, HA, GA, SX, SY, D, RK;
  let last = 0, born = 0, intro = scrollY < innerHeight * 0.5, guide = null, burstTill = 0;
  let px = -1e5, py = -1e5, ripple = null, scatter = 0, fadeS = 1, vis = 0, visTo = 0, sizeDirty = true, shapes = {};

  // sample the cut-out on a grid: one dot per cell inside the figure, its tone from the brightness there
  const build = () => {
    const hr = hero.getBoundingClientRect(), br = img.getBoundingClientRect();
    W = hr.width; H = hr.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    reg = { x: br.left - hr.left, y: br.top - hr.top, w: br.width, h: br.height };
    pitch = Math.max(3.5, Math.sqrt((reg.w * reg.h) / (innerWidth > 1079 ? 30000 : 14000)));
    const cols = Math.floor(reg.w / pitch), rows = Math.floor(reg.h / pitch);
    const off = document.createElement("canvas");
    off.width = cols; off.height = rows;
    const o = off.getContext("2d", { willReadFrequently: true });
    o.drawImage(img, 0, 0, cols, rows);
    const data = o.getImageData(0, 0, cols, rows).data;
    cells = { cols, rows, ox: reg.x + (reg.w - cols * pitch) / 2, oy: reg.y + (reg.h - rows * pitch) / 2 };
    cx = reg.x + reg.w * 0.52; cy = reg.y + reg.h * 0.32;
    maxD = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    const keep = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = (j * cols + i) * 4, alpha = (data[k + 3] / 255) * smooth(1, 0.8, (j + 0.5) / rows);
      if (alpha < 0.35) continue;
      const lum = (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255;
      const l = Math.min(1, Math.max(0.14, Math.pow(Math.max(0, (lum - 0.05) / 0.68), 0.85)) * alpha);
      keep.push(i, j, l);
    }
    N = keep.length / 3;
    POS = new Float32Array(N * 2); VX = new Float32Array(N); VY = new Float32Array(N); HX = new Float32Array(N); HY = new Float32Array(N);
    TX = new Float32Array(N); TY = new Float32Array(N); CA = new Float32Array(N * 2); HA = new Float32Array(N * 2); GA = new Float32Array(N * 2);
    SX = new Float32Array(N); SY = new Float32Array(N); D = new Float32Array(N); RK = new Int32Array(N);
    for (let n = 0; n < N; n++) {
      const i = keep[n * 3], j = keep[n * 3 + 1], l = keep[n * 3 + 2], a = Math.random() * TAU, m = 0.4 + Math.random() * 0.6;
      HX[n] = TX[n] = POS[n * 2] = cells.ox + (i + 0.5) * pitch;
      HY[n] = TY[n] = POS[n * 2 + 1] = cells.oy + (j + 0.5) * pitch;
      HA[n * 2] = GA[n * 2] = CA[n * 2] = pitch * (0.3 + 0.68 * l);
      HA[n * 2 + 1] = GA[n * 2 + 1] = CA[n * 2 + 1] = l;
      SX[n] = Math.cos(a) * m; SY[n] = Math.sin(a) * m - 0.7;
    }
    shapes = {};
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA);
    gl.bufferData(gl.ARRAY_BUFFER, CA, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    gl.bufferData(gl.ARRAY_BUFFER, POS, gl.DYNAMIC_DRAW);
    if (guide) aim(guide);
  };

  // the guide's pictures, drawn in white on a canvas the size of the portrait, then read back on the dot grid
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const DRAW = {
    work: (g, s) => { // four case cards and an arrow down to them
      const n = 4, cw = s * 0.138, ch = s * 0.22, gap = s * 0.03, x0 = -(n * cw + (n - 1) * gap) / 2, y0 = -ch * 0.7;
      for (let k = 0; k < n; k++) {
        const x = x0 + k * (cw + gap);
        rr(g, x, y0, cw, ch, s * 0.025); g.stroke();
        g.fillRect(x + cw * 0.15, y0 + ch * 0.15, cw * 0.7, ch * 0.34);
        g.fillRect(x + cw * 0.15, y0 + ch * 0.62, cw * 0.62, s * 0.014);
        g.fillRect(x + cw * 0.15, y0 + ch * 0.76, cw * 0.4, s * 0.014);
      }
      const ay = y0 + ch + s * 0.07, aw = s * 0.06;
      g.beginPath(); g.moveTo(0, ay); g.lineTo(0, ay + s * 0.11); g.moveTo(-aw, ay + s * 0.05); g.lineTo(0, ay + s * 0.11); g.lineTo(aw, ay + s * 0.05); g.stroke();
    },
    approach: (g, s) => { // four habits, one line
      const gap = s * 0.19, r = s * 0.055;
      g.beginPath(); g.moveTo(-gap * 1.5, 0); g.lineTo(gap * 1.5, 0); g.stroke();
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-gap * 1.5 + k * gap, 0, r, 0, TAU); g.fill(); }
      g.globalCompositeOperation = "destination-out";
      for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(-gap * 1.5 + k * gap, 0, r * 0.55, 0, TAU); g.fill(); }
      g.globalCompositeOperation = "source-over";
    },
    experience: (g, s) => { // a timeline of four roles
      const top = -s * 0.27, step = s * 0.18, x = -s * 0.2;
      g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + step * 3); g.stroke();
      for (let k = 0; k < 4; k++) {
        const y = top + k * step;
        g.beginPath(); g.arc(x, y, s * 0.036, 0, TAU); g.fill();
        g.fillRect(x + s * 0.08, y - s * 0.022, s * [0.38, 0.3, 0.34, 0.24][k], s * 0.044);
      }
    },
    resume: (g, s) => { // a page with a folded corner
      const w = s * 0.42, h = s * 0.54, x = -w / 2, y = -h / 2, f = s * 0.1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - f, y); g.lineTo(x + w, y + f); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(x + w - f, y); g.lineTo(x + w - f, y + f); g.lineTo(x + w, y + f); g.stroke();
      for (let k = 0; k < 5; k++) g.fillRect(x + w * 0.16, y + h * (0.32 + k * 0.12), w * (k % 2 ? 0.5 : 0.68), s * 0.016);
    },
    talk: (g, s) => { // a speech bubble, typing
      const w = s * 0.56, h = s * 0.36, x = -w / 2, y = -h / 2 - s * 0.04;
      rr(g, x, y, w, h, s * 0.08); g.stroke();
      g.beginPath(); g.moveTo(x + w * 0.2, y + h - 1); g.lineTo(x + w * 0.16, y + h + s * 0.1); g.lineTo(x + w * 0.36, y + h - 1); g.stroke();
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(k * s * 0.12, y + h / 2, s * 0.032, 0, TAU); g.fill(); }
    },
    email: (g, s) => { // an envelope
      const w = s * 0.6, h = s * 0.4, x = -w / 2, y = -h / 2;
      rr(g, x, y, w, h, s * 0.03); g.stroke();
      g.beginPath(); g.moveTo(x + s * 0.02, y + s * 0.03); g.lineTo(0, y + h * 0.58); g.lineTo(x + w - s * 0.02, y + s * 0.03); g.stroke();
    },
  };
  const shape = (key) => {
    if (shapes[key]) return shapes[key];
    const { cols, rows, ox, oy } = cells, s = Math.min(reg.w, reg.h * 0.9), ccx = reg.w * 0.5, ccy = reg.h * 0.46;
    const off = document.createElement("canvas");
    off.width = Math.ceil(reg.w); off.height = Math.ceil(reg.h);
    const g = off.getContext("2d", { willReadFrequently: true });
    g.translate(ccx, ccy);
    g.fillStyle = g.strokeStyle = "#fff";
    g.lineWidth = Math.max(3, pitch * 1.5); g.lineCap = g.lineJoin = "round";
    DRAW[key](g, s);
    const data = g.getImageData(0, 0, off.width, off.height).data, on = [], dim = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (ox - reg.x) + (i + 0.5) * pitch, y = (oy - reg.y) + (j + 0.5) * pitch;
      const a = data[((Math.round(y) * off.width) + Math.round(x)) * 4 + 3] || 0;
      if (a > 110) on.push(i, j);
      else if (Math.hypot(x - ccx, (y - ccy) * 1.1) < s * 0.5) dim.push(i, j);
    }
    // every dot gets a place: the picture first, then a faint panel around it, the rest hide inside the picture
    const order = Array.from({ length: N }, (_, n) => n);
    for (let n = N - 1; n > 0; n--) { const m = (Math.random() * (n + 1)) | 0; [order[n], order[m]] = [order[m], order[n]]; }
    const x = new Float32Array(N), y = new Float32Array(N), sz = new Float32Array(N), tn = new Float32Array(N), nOn = on.length / 2, nDim = dim.length / 2;
    order.forEach((n, k) => {
      let c, big = 0;
      if (k < nOn) { c = k; big = 1; } else if (k - nOn < nDim) c = -1 - (k - nOn); else { c = (Math.random() * nOn) | 0; big = -1; }
      const src = c >= 0 ? on : dim, idx = c >= 0 ? c : -1 - c;
      x[n] = ox + (src[idx * 2] + 0.5) * pitch; y[n] = oy + (src[idx * 2 + 1] + 0.5) * pitch;
      sz[n] = big > 0 ? pitch * 0.86 : big === 0 ? pitch * 0.3 : 0;
      tn[n] = big > 0 ? 1 : big === 0 ? 0.12 : 0;
    });
    return (shapes[key] = { x, y, sz, tn });
  };
  const aim = (key) => {
    if (key) { const s = shape(key); for (let n = 0; n < N; n++) { TX[n] = s.x[n]; TY[n] = s.y[n]; GA[n * 2] = s.sz[n]; GA[n * 2 + 1] = s.tn[n]; } }
    else for (let n = 0; n < N; n++) { TX[n] = HX[n]; TY[n] = HY[n]; GA[n * 2] = HA[n * 2]; GA[n * 2 + 1] = HA[n * 2 + 1]; }
    // a little swirl as they set off, so the change reads as one motion
    for (let n = 0; n < N; n++) { const dx = POS[n * 2] - cx, dy = POS[n * 2 + 1] - cy, d = Math.hypot(dx, dy) || 1, k = 1.5 + Math.random() * 3; VX[n] += (-dy / d) * k; VY[n] += (dx / d) * k; }
    sizeDirty = true;
  };

  // the opening: every dot starts off-stage on a wide ring and is released face first, curving in as it lands
  const stage = () => {
    for (let n = 0; n < N; n++) {
      const a = Math.random() * TAU, dist = (0.75 + Math.random() * 0.5) * maxD, sp = 4 + Math.random() * 6;
      POS[n * 2] = cx + Math.cos(a) * dist; POS[n * 2 + 1] = cy + Math.sin(a) * dist;
      VX[n] = -Math.sin(a) * sp; VY[n] = Math.cos(a) * sp;
      D[n] = (Math.hypot(HX[n] - cx, HY[n] - cy) / maxD) * 1100 + Math.random() * 300;
    }
  };

  const draw = () => {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (vis <= 0.001) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, POS);
    gl.enableVertexAttribArray(locP);
    gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA);
    if (sizeDirty) gl.bufferSubData(gl.ARRAY_BUFFER, 0, CA);
    gl.enableVertexAttribArray(locA);
    gl.vertexAttribPointer(locA, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uRes, W, H);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uVis, vis);
    gl.drawArrays(gl.POINTS, 0, N);
  };

  const step = (now) => {
    const dt = Math.max(0.2, Math.min(2.5, (now - last) / 16.667));
    last = now;
    const t = now - born, R = fine ? 96 : 72, R2 = R * R, ring = ripple ? (now - ripple.t) * 1.2 : 0;
    const dampS = Math.pow(0.84, dt), dampI = Math.pow(0.9, dt), ease = Math.min(1, 0.2 * dt);
    // dots while something needs them; once they are home and still, hand back to the photo
    const want = intro || guide || now < burstTill || scatter > 0.5;
    let busy = 0, growing = false;
    for (let n = 0; n < N; n++) {
      if (intro && t < D[n]) { busy++; continue; } // still waiting off-stage
      const age = t - D[n], landing = intro && age < 900;
      const x = POS[n * 2], y = POS[n * 2 + 1], tx = TX[n] + SX[n] * scatter, ty = TY[n] + SY[n] * scatter;
      const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
      if (sizeDirty) {
        for (let q = 0; q < 2; q++) { const i = n * 2 + q, g = GA[i] - CA[i]; if (Math.abs(g) > 0.01) { CA[i] += g * ease; growing = true; } else CA[i] = GA[i]; }
      }
      if (!landing && !ripple && d2 >= R2 && VX[n] * VX[n] + VY[n] * VY[n] < 1e-4 && Math.abs(tx - x) + Math.abs(ty - y) < 0.05) continue;
      const k = landing ? (0.008 + 0.052 * (age / 900)) * dt : 0.06 * dt, damp = landing ? dampI : dampS;
      let ax = (tx - x) * k, ay = (ty - y) * k;
      if (want && d2 < R2 && vis > 0.5) { const d = Math.sqrt(d2) || 1, q = 1 - d / R, f = q * q * 2.6 * dt; ax += (dx / d) * f; ay += (dy / d) * f; }
      if (ripple && RK[n] !== ripple.id) {
        const ex = x - ripple.x, ey = y - ripple.y, e = Math.sqrt(ex * ex + ey * ey) || 1;
        if (e < ring) { RK[n] = ripple.id; const f = 9 * Math.exp(-e / 360); VX[n] += (ex / e) * f; VY[n] += (ey / e) * f; }
      }
      const vx = (VX[n] + ax) * damp, vy = (VY[n] + ay) * damp;
      VX[n] = vx; VY[n] = vy;
      POS[n * 2] = x + vx * dt; POS[n * 2 + 1] = y + vy * dt;
      if (vx * vx + vy * vy > 0.0004 || Math.abs(tx - x) + Math.abs(ty - y) > 1.5) busy++;
    }
    if (ripple && ring > Math.hypot(W, H)) ripple = null;
    if (intro && t > 2600) intro = false;
    if (want) { hero.classList.remove("is-photo"); visTo = fadeS; }
    else if (busy < N * 0.01) { hero.classList.add("is-photo"); visTo = 0; }
    vis += (visTo - vis) * Math.min(1, (visTo > vis ? 0.25 : 0.09) * dt);
    if (Math.abs(visTo - vis) < 0.004) vis = visTo;
    draw();
    sizeDirty = growing;
    raf = busy || ripple || intro || growing || vis !== visTo ? requestAnimationFrame(step) : 0;
  };
  const kick = () => { if (ready && !raf) { last = performance.now(); raf = requestAnimationFrame(step); } };

  // the guide: what each control leads to, as a picture and a caption
  const GUIDES = [
    [".hx-go, .nav a[href$='#work']", "work", "Selected work · four case studies, then the archive"],
    [".nav a[href$='#approach']", "approach", "How I work · four habits, each backed by real work"],
    [".nav a[href$='#experience']", "experience", "Experience · AffinityX, Liffto, SRM Technologies, Sporfy"],
    [".nav a[href$='#about']", null, "About · designer, analyst, builder"],
    [".top-act a[href$='.pdf']", "resume", "Résumé · one PDF to download"],
    [".talk-btn", "talk", "Let's talk · email, copy my address or LinkedIn"],
    [".hx-mail", "email", "Email · opens your mail app, subject filled in"],
  ];
  let gTimer = 0;
  const say = (text) => { if (!cap) return; if (text) cap.lastElementChild.textContent = text; cap.classList.toggle("on", !!text); };
  const setGuide = (key, text) => {
    const r = hero.getBoundingClientRect();
    if (text && (r.bottom < innerHeight * 0.55 || scatter > 0.5)) return; // only while the stage is in view
    say(text);
    if (key === guide) return;
    guide = key; aim(key); kick();
  };
  const wire = () => {
    for (const [sel, key, text] of GUIDES) document.querySelectorAll(sel).forEach((el) => {
      const on = () => { clearTimeout(gTimer); gTimer = setTimeout(() => setGuide(key, text), 110); };
      const off = () => { clearTimeout(gTimer); gTimer = setTimeout(() => setGuide(null, ""), 200); };
      el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") on(); });
      el.addEventListener("pointerleave", off);
      el.addEventListener("focus", on);
      el.addEventListener("blur", off);
    });
  };

  const start = () => {
    try { build(); } catch (e) { return fail(); }
    if (!N) return fail();
    hero.prepend(cv);
    ready = true;
    born = performance.now();
    if (intro) { vis = visTo = 1; stage(); } else hero.classList.add("is-photo");
    kick();
    wire();
    const at = (e) => { const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; };
    hero.addEventListener("pointermove", (e) => { at(e); if (vis > 0) kick(); }, { passive: true });
    hero.addEventListener("pointerleave", () => { px = py = -1e5; kick(); });
    hero.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button")) return;
      at(e);
      if (px < reg.x || px > reg.x + reg.w || py < reg.y || py > reg.y + reg.h) return;
      burstTill = performance.now() + 1500;
      ripple = { x: px, y: py, t: performance.now(), id: (ripple ? ripple.id : 0) + 1 };
      kick();
    });
    onScroll(() => {
      const s = Math.min(1, Math.max(0, (scrollY - H * 0.15) / Math.max(1, H * 0.6))), next = s * s * H * 0.6;
      if (Math.abs(next - scatter) > 0.5 || (next === 0 && scatter !== 0)) { scatter = next; fadeS = 1 - s * 0.9; kick(); }
    });
  };
  // a changed size measures again and settles straight into the photo
  let rt = 0;
  new ResizeObserver(() => {
    if (!ready) return;
    const r = hero.getBoundingClientRect();
    if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
    clearTimeout(rt);
    rt = setTimeout(() => { intro = false; try { build(); } catch (e) { return fail(); } kick(); }, 150);
  }).observe(hero);
  // wait for the image and the hero's two fonts (they set where things sit), but never more than a moment
  const fonts = document.fonts ? Promise.race([Promise.all(['1em "Krona One"', "1em Inter"].map((f) => document.fonts.load(f))).catch(() => {}), new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
  const loaded = img.complete && img.naturalWidth ? Promise.resolve() : new Promise((res, rej) => { img.addEventListener("load", res, { once: true }); img.addEventListener("error", rej, { once: true }); });
  Promise.all([fonts, loaded]).then(() => requestAnimationFrame(start), fail);
})();

/* domains fit check: a chip shows its answer card; on phones the card scrolls into view */
(() => {
  const sec = document.querySelector(".fit");
  if (!sec) return;
  const chips = [...sec.querySelectorAll(".fit-chip")], panels = [...sec.querySelectorAll(".fit-panel")], card = sec.querySelector(".fit-card");
  chips.forEach((c) => c.addEventListener("click", () => {
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    panels.forEach((p) => { p.hidden = p.dataset.i !== c.dataset.i; });
    if (innerWidth <= 900) { const r = card.getBoundingClientRect(); if (r.top > innerHeight * 0.7 || r.bottom < 0) card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
  }));
})();

/* try it: each switch turns one design principle on the bill screen; the UX score climbs; all five ends on a note */
(() => {
  const sec = document.querySelector(".fx");
  if (!sec) return;
  const phone = sec.querySelector(".fx-phone"), sws = [...sec.querySelectorAll(".fx-sw")], fill = sec.querySelector(".fx-meter"), word = sec.querySelector(".fx-word"), done = sec.querySelector(".fx-done");
  const WORDS = ["Confusing", "Getting there", "Readable", "Clear", "Easy", "Obvious"];
  const stage = sec.querySelector(".fx-stage"), num = sec.querySelector(".fx-num"), hold = sec.querySelector(".fx-hold");
  // hold to compare: drop every principle while pressed, put them back on release
  let saved = null;
  const press = (e) => { if (hold.disabled || saved) return; e.preventDefault(); saved = [...phone.classList].filter((c) => c.startsWith("p-")); saved.forEach((c) => phone.classList.remove(c)); hold.classList.add("down"); hold.textContent = "Before"; };
  const release = () => { if (!saved) return; saved.forEach((c) => phone.classList.add(c)); saved = null; hold.classList.remove("down"); hold.textContent = "Hold to compare"; };
  hold.addEventListener("pointerdown", press);
  ["pointerup", "pointerleave", "pointercancel"].forEach((t) => hold.addEventListener(t, release));
  hold.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") press(e); });
  hold.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") release(); });
  let shown = 0, target = 0, raf = 0, wasAll = false;
  const count = () => { shown += Math.sign(target - shown) * Math.max(1, Math.round(Math.abs(target - shown) / 6)); num.textContent = shown; raf = shown !== target ? requestAnimationFrame(count) : 0; };
  const flash = (k) => { const r = phone.querySelector(".r-" + k); if (!r) return; r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash"); };
  const apply = () => {
    const on = sws.filter((b) => b.getAttribute("aria-checked") === "true");
    sws.forEach((b) => phone.classList.toggle("p-" + b.dataset.p, b.getAttribute("aria-checked") === "true"));
    fill.style.setProperty("--score", Math.max(6, on.length * 20) + "%");
    word.textContent = WORDS[on.length];
    done.hidden = on.length < sws.length;
    hold.disabled = on.length === 0;
    target = on.length * 20; if (reduceMotion) { shown = target; num.textContent = shown; } else if (!raf) raf = requestAnimationFrame(count);
    const all = on.length === sws.length;
    if (all && !wasAll) { stage.classList.remove("fx-all-on", "fx-burst"); void stage.offsetWidth; stage.classList.add("fx-all-on"); if (!reduceMotion) stage.classList.add("fx-burst"); }
    if (!all) stage.classList.remove("fx-all-on", "fx-burst");
    wasAll = all;
  };
  sws.forEach((b) => b.addEventListener("click", () => { const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(on)); if (on) flash(b.dataset.p); apply(); }));
  if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    stage.addEventListener("pointermove", (e) => { const r = stage.getBoundingClientRect(); phone.style.setProperty("--ty", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3)); phone.style.setProperty("--tx", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3)); }, { passive: true });
    stage.addEventListener("pointerleave", () => { phone.style.setProperty("--ty", 0); phone.style.setProperty("--tx", 0); });
  }
  sec.querySelector(".fx-all").addEventListener("click", () => {
    const off = sws.filter((b) => b.getAttribute("aria-checked") !== "true");
    off.forEach((b, i) => setTimeout(() => { b.setAttribute("aria-checked", "true"); flash(b.dataset.p); apply(); }, reduceMotion ? 0 : i * 550));
  });
  sec.querySelector(".fx-reset").addEventListener("click", () => { sws.forEach((b) => b.setAttribute("aria-checked", "false")); apply(); });
  apply();
})();

/* smoothness: every section, the hero and the footer pause their CSS animations while off screen */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-off", !e.isIntersecting)), { rootMargin: "200px 0px" });
  document.querySelectorAll("main > section, .foot").forEach((el) => io.observe(el));
})();
