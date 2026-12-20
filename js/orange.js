/* AZ Consulting — gedrag van de structuur naar het voorbeeld van orange.be
   carrousel met thumbnails, schuifkaarten met voortgangsbalk, zoekbalk -> shop */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- 1. carrousel ---------- */
  const slides = $$(".ob-slide"), thumbs = $$("#obThumbs [data-go]");
  if (slides.length) {
    let i = 0, timer = null;
    const toon = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle("is-on", k === i); s.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      thumbs.forEach((t, k) => t.classList.toggle("is-on", k === i));
      const v = slides[i].querySelector("video"); if (v) v.play?.().catch(() => {});
    };
    const start = () => { stop(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => toon(i + 1), 7000); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    thumbs.forEach((t) => t.addEventListener("click", () => { toon(+t.dataset.go); start(); }));
    $$("[data-ob]").forEach((b) => b.addEventListener("click", () => { toon(i + +b.dataset.ob); start(); }));
    const hero = $(".ob-hero");
    hero.addEventListener("mouseenter", stop); hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    let x0 = null;
    hero.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) { toon(i + (dx < 0 ? 1 : -1)); start(); } x0 = null; });
    toon(0); start();
  }

  /* ---------- 3. schuifkaarten + voortgangsbalk ---------- */
  const rail = $("#obRail"), prog = $("#obProg");
  if (rail) {
    const upd = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      const w = Math.max(18, (rail.clientWidth / rail.scrollWidth) * 100);
      prog.style.width = w + "%";
      prog.style.marginLeft = (max > 0 ? (rail.scrollLeft / max) * (100 - w) : 0) + "%";
    };
    rail.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
    $$("[data-rail]").forEach((b) => b.addEventListener("click", () => {
      const kaart = rail.querySelector(".ob-card"); const stap = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rail.scrollBy({ left: +b.dataset.rail * stap, behavior: "smooth" });
    }));
  }

  /* ---------- zoekbalk: shop.html?q=... vult het zoekveld van de shop ---------- */
  const q = new URLSearchParams(location.search).get("q");
  const zoekVeld = $("#shopSearch");
  if (q && zoekVeld) {
    setTimeout(() => {
      zoekVeld.value = q; zoekVeld.dispatchEvent(new Event("input", { bubbles: true }));
      zoekVeld.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 400);
  }
  const obQ = $("#obQ"); if (obQ && q) obQ.value = q;

  /* ---------- menu: submenu openen op gsm, donkere achtergrond of Esc sluit ---------- */
  const nav = $("#nav"), mbtn = $("#menuBtn");
  const sluit = () => { nav?.classList.remove("menu-open"); mbtn?.setAttribute("aria-expanded", "false"); };
  $$(".ob-mm-tg").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    const it = b.closest(".ob-mm-item"), was = it.classList.contains("open");
    $$(".ob-mm-item.open").forEach((x) => x.classList.remove("open"));
    if (!was) it.classList.add("open");
  }));
  $(".ob-dim")?.addEventListener("click", sluit);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav?.classList.contains("menu-open")) sluit(); });

  /* ---------- diensten: "Meer details" toont de uitleg op de kaart ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".d-det"); if (!b) return;
    const k = b.closest(".d-card"); k.classList.toggle("toon-det"); b.textContent = k.classList.contains("toon-det") ? "Minder details" : "Meer details";
  });

  // Rustig verschijnen bij scrollen (klein: 14px; reduced motion gerespecteerd; zonder JS alles zichtbaar)
  (function verschijn() {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const doelen = [];
    $$(".ob-sec .section-head, .ob-sec > .wrap > .eyebrow, .ob-sec > .wrap > .h2, .ob-sec .ob-lead").forEach((el) => doelen.push([el, 0]));
    [".ob-rail > .ob-card", ".ob-help > *", ".steps3 > li", ".ob-mosaic > a", ".rv-lijst > *", ".welkomst-tabel > li", ".d-card"].forEach((sel) =>
      $$(sel).forEach((el, i) => doelen.push([el, i % 6])));
    if (!doelen.length) return;
    document.documentElement.classList.add("rv-js");
    const io = new IntersectionObserver((items) => items.forEach((it) => {
      if (it.isIntersecting) { it.target.classList.add("rv-in"); io.unobserve(it.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    doelen.forEach(([el, i]) => {
      if (el.getBoundingClientRect().top < innerHeight) return; // al in beeld: meteen tonen
      el.classList.add("rv"); el.style.setProperty("--rv-i", i); io.observe(el);
    });
  })();
})();

/* ---------- nieuw ontwerp (19/12/2026): rustig verschijnen + beoordeling openen ---------- */
(() => {
  const els = [...document.querySelectorAll(".az-in")];
  if (els.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("az-rv-js");
    const io = new IntersectionObserver((it) => it.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("is-in"); else io.observe(el); });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rv-open]"); if (!b) return;
    const d = document.getElementById("rvFormWrap"); if (!d) return;
    e.preventDefault(); d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => d.querySelector("input")?.focus({ preventScroll: true }), 500);
  });
})();

/* ---------- gsm: vaste menubalk onder het logo + knop "Menu" met tekst (20/12/2026) ---------- */
(() => {
  const head = document.querySelector(".az-head"), links = document.getElementById("navLinks");
  if (!head || !links || head.querySelector(".az-mbar")) return;
  const bar = document.createElement("nav");
  bar.className = "az-mbar"; bar.setAttribute("aria-label", "Snelmenu");
  links.querySelectorAll(":scope > a").forEach((a) => { const c = a.cloneNode(true); c.removeAttribute("id"); bar.appendChild(c); });
  const af = document.createElement("a"); af.href = "afspraak.html"; af.className = "cta"; af.textContent = "Afspraak maken"; bar.appendChild(af);
  head.appendChild(bar);
  const on = bar.querySelector(".on"); if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - 16);
  const btn = document.getElementById("menuBtn");
  if (btn && !btn.querySelector(".az-burger-t")) { const t = document.createElement("span"); t.className = "az-burger-t"; t.textContent = "Menu"; btn.appendChild(t);
    new MutationObserver(() => { t.textContent = head.classList.contains("menu-open") ? "Sluiten" : "Menu"; }).observe(head, { attributes: true, attributeFilter: ["class"] }); }
  // taalkeuze ook bovenaan het geopende menu (op gsm staat ze niet in de kop)
  const zetTaal = () => {
    const src = document.querySelector(".az-actions .az-taal"); if (!src || links.querySelector(".az-taal")) return;
    const kopie = src.cloneNode(true); kopie.classList.add("az-taal-m");
    kopie.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      try { localStorage.setItem("az_taal", b.lang); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete("lang"); location.href = u.toString();
    }));
    links.prepend(kopie);
  };
  zetTaal(); setTimeout(zetTaal, 300); document.addEventListener("DOMContentLoaded", zetTaal);
})();
