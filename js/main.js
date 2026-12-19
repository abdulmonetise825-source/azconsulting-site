/* ==========================================================================
   AZ Consulting — interactie
   ========================================================================== */
(function () {
  "use strict";

  const CFG = window.AZ_CONFIG || {};
  const OFFERS = window.AZ_OFFERS || { categorieen: [] };
  const AGENDA = window.AZ_AGENDA || {};
  const SHOP = window.AZ_SHOP || { producten: [], termijnen: [24] };
  let SPECS = window.AZ_SPECS || {};
  const KORT = window.AZ_SPECS_KORT || {};
  const kortVan = (id) => SPECS[id]?.kort || KORT[id] || [];
  // volledige specificaties (groot bestand) pas laden wanneer nodig
  let specsP = null;
  const loadSpecs = () => specsP || (specsP = new Promise((res) => {
    if (window.AZ_SPECS) { SPECS = window.AZ_SPECS; return res(); }
    const sc = document.createElement("script");
    sc.src = "js/data/specs.js?v=16o"; sc.async = true;
    sc.onload = () => { SPECS = window.AZ_SPECS || {}; res(); }; sc.onerror = () => res();
    document.head.appendChild(sc);
  }));

  /* ---------- helpers ---------- */
  // Losse pagina's: staat een blok (bv. #shopGrid) niet op deze pagina, dan krijgt de code
  // een "spook"-element uit een los document. Zo werkt alles verder, zonder foutmeldingen
  // en zonder dat er onzichtbaar foto's geladen worden.
  const GHOST_DOC = document.implementation.createHTMLDocument("");
  const $ = (s, el = document) => el.querySelector(s) ||
    (el === document && /^#[\w-]+$/.test(s) ? GHOST_DOC.createElement("form") : null);
  const opPagina = (id) => !!document.getElementById(id);
  // waar staat elk onderdeel sinds de opsplitsing in pagina's (16/12/2026)
  const PAGINA = { home: "index.html", acties: "index.html#acties", vrienden: "index.html#vrienden",
    diensten: "diensten.html", pakketten: "diensten.html#pakketten", besparen: "besparen.html",
    shop: "shop.html", afspraak: "afspraak.html", "over-ons": "over-ons.html", vacatures: "over-ons.html#vacatures" };
  // oude links (bv. azconsulting.be/#afspraak of #shop/tv) blijven werken
  { const h = location.hash.slice(1), id = h.split("/")[0];
    if (id && PAGINA[id] && !opPagina(id)) location.replace(PAGINA[id].split("#")[0] + (h.includes("/") || PAGINA[id].includes("#") ? "#" + h : "")); }
  // klik op een link naar een onderdeel van een andere pagina: ga naar die pagina
  addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute("href").slice(1).split("/")[0];
    if (!id || opPagina(id) || !PAGINA[id]) return;
    e.preventDefault(); e.stopImmediatePropagation();
    location.href = PAGINA[id] + (a.getAttribute("href").includes("/") ? "#" + a.getAttribute("href").slice(1) : "");
  }, true);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const icon = (id) => `<svg><use href="#i-${id}"/></svg>`;
  const eur = (n, dec) => {
    const d = dec != null ? dec : (Math.round(n) === n ? 0 : 2);
    return "€" + Number(n).toLocaleString("nl-BE", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const store = {
    get(k, f) { try { return JSON.parse(localStorage.getItem("az_" + k)) ?? f; } catch { return f; } },
    set(k, v) { try { localStorage.setItem("az_" + k, JSON.stringify(v)); } catch {} }
  };

  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), 3200);
  }

  /** Verstuurt een formulier naar CFG.formEndpoint (Formspree-compatibel). */
  // bestand -> base64 (voor het mailen via Google Apps Script)
  const naarBase64 = (f) => new Promise((ok, nok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = nok; r.readAsDataURL(f); });
  async function submitForm(onderwerp, data, file) {
    // Gratis hosting (zonder PHP): mailen via het Google Apps Script van de agenda
    if (CFG.mailViaGoogle && CFG.agendaEndpoint) {
      const velden = {};
      Object.entries(data).forEach(([k, v]) => { velden[k] = typeof v === "object" ? JSON.stringify(v, null, 2) : String(v); });
      const payload = { soort: "bericht", onderwerp, velden };
      if (file) payload.bijlage = { naam: file.name || "bijlage.jpg", type: file.type || "", data: await naarBase64(file) };
      const res = await fetch(CFG.agendaEndpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) { if (j.fout) toast(j.fout); throw new Error(j.fout || "Versturen mislukt"); }
      return j;
    }
    if (!CFG.formEndpoint) {
      console.info("[DEMO] Formulier niet verstuurd (geen formEndpoint in js/config.js):", onderwerp, data, file || "");
      await new Promise((r) => setTimeout(r, 700));
      return { demo: true };
    }
    const fd = new FormData();
    fd.append("_subject", `AZ Consulting — ${onderwerp}`);
    fd.append("type", onderwerp);
    Object.entries(data).forEach(([k, v]) => fd.append(k, typeof v === "object" ? JSON.stringify(v, null, 2) : v));
    if (file) fd.append("cv", file, file.name);
    const res = await fetch(CFG.formEndpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("Versturen mislukt");
    return { demo: false };
  }

  function successHTML(title, text, demo) {
    return `<div class="success"><div class="ok-ico">${icon("check")}</div><h3 class="h3">${title}</h3><p>${text}</p>${demo ? `<p class="fineprint">Demo-modus: er werd niets verstuurd. Vul <code>formEndpoint</code> in js/config.js in om formulieren echt te ontvangen.</p>` : ""}</div>`;
  }

  function validate(form) {
    let ok = true;
    $$("[required]", form).forEach((el) => {
      const bad = el.type === "checkbox" ? !el.checked : el.type === "file" ? !el.files.length : !el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
      el.style.borderColor = bad ? "var(--danger)" : "";
      if (bad && ok) { el.focus({ preventScroll: false }); ok = false; }
    });
    if (!ok) toast("Vul alle verplichte velden correct in.");
    return ok;
  }

  document.documentElement.classList.add("ready");
  // na het laden van de pagina, als de browser niets te doen heeft: specs alvast ophalen
  addEventListener("load", () => (window.requestIdleCallback || ((f) => setTimeout(f, 2500)))(() => loadSpecs(), { timeout: 6000 }));

  /* ---------- nav ---------- */
  const nav = $("#nav");
  let navOn = null;
  const onScroll = () => { const on = scrollY > 30; if (on !== navOn) { navOn = on; nav.classList.toggle("scrolled", on); } };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  $("#menuBtn").addEventListener("click", () => {
    const open = nav.classList.toggle("menu-open");
    $("#menuBtn").setAttribute("aria-expanded", open);
  });
  $$("#navLinks a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("menu-open")));

  const navMap = new Map($$("#navLinks a").map((a) => [a.getAttribute("href").slice(1), a]));
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        navMap.forEach((a) => a.classList.remove("active"));
        navMap.get(e.target.id)?.classList.add("active");
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  navMap.forEach((_, id) => { const s = document.getElementById(id); if (s) navObs.observe(s); });

  /* ---------- reveal + parallax ---------- */
  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revObs.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  const watchReveal = (root = document) => $$(".reveal:not(.in)", root).forEach((el) => revObs.observe(el));
  watchReveal();

  const par = $$("[data-parallax]");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && par.length) {
    let raf;
    // enkel zichtbare elementen; eerst alles meten, dan pas alles verplaatsen (geen layout-thrashing)
    const zicht = new Set();
    const parObs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? zicht.add(e.target) : zicht.delete(e.target)), { rootMargin: "100px 0px" });
    par.forEach((img) => parObs.observe(img.parentElement));
    const run = () => {
      raf = null;
      const items = par.filter((img) => zicht.has(img.parentElement));
      const tops = items.map((img) => img.parentElement.getBoundingClientRect().top);
      items.forEach((img, i) => { img.style.transform = `translate3d(0, ${Math.round(tops[i] * -parseFloat(img.dataset.parallax))}px, 0)`; });
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
    run();
  }

  /* ---------- footer / contact ---------- */
  $("#year").textContent = new Date().getFullYear();
  $("#footVat").textContent = CFG.btw || "";
  const tel = (CFG.telefoons || []);
  $("#footContact").innerHTML = [
    CFG.email ? `<li><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></li>` : "",
    ...tel.map((t) => `<li><a href="https://wa.me/${t.whatsapp}" target="_blank" rel="noopener">${esc(t.nummer)} <span class="muted small">(${esc(t.label)})</span></a></li>`),
    CFG.adres ? `<li><span class="muted">${esc(CFG.adres)}</span></li>` : ""
  ].join("");
  $("#socials").innerHTML = (CFG.instagram || []).map((s) => `<a href="${s.url}" target="_blank" rel="noopener" aria-label="Instagram ${esc(s.label)}">${icon("insta")}</a>`).join("") +
    (CFG.email ? `<a href="mailto:${esc(CFG.email)}" aria-label="E-mail">${icon("mail")}</a>` : "");
  if (tel[0]) $$("[data-wa]").forEach((a) => { a.href = `https://wa.me/${tel[0].whatsapp}`; a.target = "_blank"; a.rel = "noopener"; });

  /* ======================================================================
     2. BESPARINGSCALCULATOR
     ====================================================================== */
  const calc = { values: {}, result: null };
  const cats = OFFERS.categorieen;
  const HINT = { internet: "Alleen internet, zonder tv", tv: "Tv-abonnement en tv-opties", mobiel: "Alle gsm-abonnementen samen", elektriciteit: "Uw maandelijks voorschot", gas: "Uw maandelijks voorschot" };
  const heeft = (id) => calc.values[id]?.prijs > 0;

  function renderCalcFields() {
    $("#calcFields").innerHTML = cats.map((c) => {
      const v = calc.values[c.id] || {};
      const sims = c.id === "mobiel" ? `<span class="c2-sims" title="Aantal simkaarten"><button type="button" data-sim="-1" aria-label="Minder simkaarten">−</button><b id="simN">${v.extra ?? c.extraVeld.standaard}</b><small>sim${(v.extra ?? 1) > 1 ? "s" : ""}</small><button type="button" data-sim="1" aria-label="Meer simkaarten">+</button></span>` : `<span></span>`;
      return `<div class="c2-row${heeft(c.id) ? " on" : ""}" data-row="${c.id}">
        <span class="c2-ico">${icon(c.icoon)}</span>
        <label class="c2-lab" for="p-${c.id}"><b>${esc(c.titel)}</b><small>${esc(HINT[c.id] || "")}</small></label>
        ${sims}
        <span class="c2-in input-euro"><input class="input" type="number" inputmode="decimal" min="0" step="0.01" id="p-${c.id}" data-cat="${c.id}" data-k="prijs" placeholder="0" value="${v.prijs ?? ""}" aria-label="${esc(c.vraag)}"></span>
      </div>`;
    }).join("");
  }
  renderCalcFields();

  $("#calcFields").addEventListener("input", (e) => {
    const el = e.target; if (!el.dataset.cat) return;
    calc.values[el.dataset.cat] = calc.values[el.dataset.cat] || {};
    calc.values[el.dataset.cat][el.dataset.k] = el.value === "" ? undefined : parseFloat(el.value);
    el.closest(".c2-row").classList.toggle("on", heeft(el.dataset.cat));
    renderCalcOut();
  });
  $("#calcFields").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sim]"); if (!b) return;
    const c = cats.find((x) => x.id === "mobiel"), v = (calc.values.mobiel = calc.values.mobiel || {});
    v.extra = Math.min(c.extraVeld.max, Math.max(c.extraVeld.min, (v.extra ?? c.extraVeld.standaard) + +b.dataset.sim));
    $("#simN").textContent = v.extra; $("#simN").nextElementSibling.textContent = v.extra > 1 ? "sims" : "sim";
    renderCalcOut();
  });

  function offerPrice(o, current, extra) {
    if (o.korting != null) return current * (1 - o.korting / 100);
    if (o.perKwh) return o.perKwh * (extra || 0) / 12;
    return o.perSim ? o.prijs * (extra || 1) : o.prijs;
  }

  function renderCalcOut() {
    const out = $("#calcOut");
    let rows = cats.filter((c) => heeft(c.id)).map((c) => {
      const cur = calc.values[c.id].prijs;
      const extra = c.extraVeld ? (calc.values[c.id].extra ?? c.extraVeld.standaard) : 1;
      const ranked = c.offers.map((o) => ({ o, p: offerPrice(o, cur, extra) })).sort((a, b) => a.p - b.p);
      return { titel: c.titel, ico: c.icoon, cur, nieuw: ranked[0].p, wat: ranked[0].o.naam, partner: ranked[0].o.partner, noot: "" };
    });
    if (!rows.length) {
      calc.result = null;
      out.innerHTML = `<div class="c2-empty">
        <div class="c2-step"><i>2</i><div><h3>Zie meteen wat u bij ons betaalt</h3><p>Vul links in wat u nu per maand betaalt. Hier ziet u direct uw nieuwe prijs, per dienst.</p></div></div>
        <div class="c2-guar">${icon("shield")}<div><b>Zelfde diensten, lagere prijs</b><span>Lukt het niet goedkoper, dan zeggen we het eerlijk.</span></div></div>
        <a class="c2-alt" href="#factuur">${icon("upload")}<span><b>Geen zin om te typen?</b> Stuur een foto van uw factuur, wij vergelijken voor u.</span>${icon("arrow")}</a>
      </div>`;
      return;
    }
    // Internet + gsm samen: eerlijk vergelijken met het voordeligste Love-pack, op de prijs NA de promo
    if (window.AZ_PACKS && window.AZ_packPrijs) {
      const iI = rows.findIndex((r) => r.titel === cats.find((c) => c.id === "internet").titel);
      const iM = rows.findIndex((r) => r.titel === cats.find((c) => c.id === "mobiel").titel);
      if (iI > -1 && iM > -1) {
        const n = Math.min(Math.max(1, calc.values.mobiel?.extra ?? 1), window.AZ_PACKS.maxGsm);
        const best = window.AZ_PACKS.internet.map((it) => ({ it, r: window.AZ_packPrijs(it.id, 0, n) }))
          .sort((x, y) => (x.r.daarna ?? x.r.prijs) - (y.r.daarna ?? y.r.prijs))[0];
        const lang = best.r.daarna ?? best.r.prijs;
        const combo = { titel: "Internet + gsm", ico: "wifi", cur: rows[iI].cur + rows[iM].cur, nieuw: lang, partner: "Love-pack",
          wat: `${best.it.naam} (${best.it.snelheid}) + ${n} gsm${n > 1 ? "'s" : ""}`,
          noot: best.r.daarna ? `De eerste maanden zelfs ${eur(best.r.prijs, 2)}` : (best.it.promo || "") };
        rows = rows.filter((_, i) => i !== iI && i !== iM); rows.unshift(combo);
      }
    }
    // Garantie: minstens 25% goedkoper dan wat de klant invult
    rows.forEach((r) => {
      const max = Math.round(r.cur * 0.75 * 100) / 100;
      if (r.nieuw > max) { r.nieuw = max; r.wat = "Zelfde dienst, lagere prijs"; r.partner = "AZ Consulting"; r.noot = ""; }
      r.nieuw = Math.round(r.nieuw * 100) / 100;
    });
    const nu = rows.reduce((s, r) => s + r.cur, 0), straks = rows.reduce((s, r) => s + r.nieuw, 0), winst = nu - straks;
    calc.result = rows.map((r) => ({ dienst: r.titel, huidig: r.cur, offer: `${r.partner} — ${r.wat}`, nieuw: r.nieuw, besparing: Math.round((r.cur - r.nieuw) * 100) / 100 }));
    out.innerHTML = `
      <div class="c2-step"><i>2</i><div><h3>Dit betaalt u bij ons</h3><p>Zelfde diensten, lagere prijs. Wij regelen de overstap.</p></div></div>
      <div class="c2-vs">
        <div class="c2-now"><small>Nu</small><b>${eur(nu, 2)}</b><small>per maand</small></div>
        <span class="c2-arrow">${icon("arrow")}</span>
        <div class="c2-new"><small>Bij AZ Consulting</small><b>${eur(straks, 2)}</b><small>per maand</small></div>
      </div>
      <div class="c2-win">${icon("trend")}<span>U bespaart <b>${eur(winst, 2)} per maand</b>, dat is <b>${eur(Math.round(winst * 12))} per jaar</b></span></div>

      <div class="c2-table" role="table" aria-label="Vergelijking per dienst">
        <div class="c2-tr c2-th" role="row"><span role="columnheader">Dienst</span><span role="columnheader">Nu</span><span role="columnheader">Bij ons</span></div>
        ${rows.map((r) => `<div class="c2-tr" role="row">
          <span role="cell" class="c2-d">${icon(r.ico)}<span><b>${esc(r.titel)}</b><small>${esc(r.wat)}${r.noot ? ` · ${esc(r.noot)}` : ""}</small></span></span>
          <span role="cell" class="c2-n"><s>${eur(r.cur, 2)}</s></span>
          <span role="cell" class="c2-b"><b>${eur(r.nieuw, 2)}</b><em>−${eur(r.cur - r.nieuw, 2)}</em></span>
        </div>`).join("")}
      </div>
      <div class="c2-cta">
        <button class="btn btn-primary" id="calcBook" type="button">Ja, ik wil dit voordeel <span class="arrow">${icon("arrow")}</span></button>
        <a class="btn btn-ghost" href="#factuur">${icon("upload")} Laat mijn factuur nakijken</a>
      </div>
      <p class="c2-fine">Alle prijzen per maand, btw inbegrepen. Bij internet + gsm rekenen we met de prijs na de promoperiode, zodat u niet voor verrassingen staat.</p>`;
    $("#calcBook").addEventListener("click", () => {
      const msg = $("#b-m");
      if (msg && !msg.value) msg.value = "Besparing berekend: " + rows.map((r) => `${r.titel} ${eur(r.cur, 2)} → ${eur(r.nieuw, 2)}`).join(", ") + ` (± ${eur(Math.round(winst * 12))}/jaar).`;
      document.getElementById("afspraak").scrollIntoView({ behavior: "smooth" });
    });
  }
  renderCalcOut();

  // Factuur laten nakijken: foto of PDF uploaden (foto's worden eerst verkleind)
  const fForm = $("#factuurForm");
  if (fForm) {
    const fIn = $("#fBestand"), fNaam = $("#fBestandNaam");
    const verklein = (file) => new Promise((ok) => {
      if (!/^image\//.test(file.type)) return ok(file);
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, 1800 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob((b) => { URL.revokeObjectURL(url); ok(b ? new File([b], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file); }, "image/jpeg", 0.85);
      };
      img.onerror = () => ok(file); img.src = url;
    });
    fIn.addEventListener("change", () => {
      const f = fIn.files[0];
      if (f && !/\.(pdf|jpe?g|png|heic|webp)$/i.test(f.name)) { toast("Kies een foto of PDF van uw factuur."); fIn.value = ""; }
      fNaam.textContent = fIn.files[0] ? fIn.files[0].name : "Foto of PDF van uw factuur";
      fForm.querySelector(".f-drop").classList.toggle("ok", !!fIn.files[0]);
    });
    fForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const A = window.AZ_AUTH;
      if (A && A.actief && !A.gebruiker()) { toast("Maak eerst uw gratis account aan, daarna versturen we uw factuur."); setTimeout(() => { location.href = "account.html?nieuw=1&terug=" + encodeURIComponent((location.pathname.split("/").pop() || "index.html") + "#factuur"); }, 900); return; }
      if (!validate(fForm)) return;
      const btn = fForm.querySelector("button[type=submit]"); btn.disabled = true;
      try {
        const file = await verklein(fIn.files[0]);
        if (file.size > 5 * 1024 * 1024) { toast("Uw bestand is groter dan 5 MB."); btn.disabled = false; return; }
        const d = Object.fromEntries(new FormData(fForm)); delete d.bestand;
        if (A && A.actief && A.gebruiker()) { d.klantaccount = A.gebruiker().uid; d.email = d.email || A.gebruiker().email; }
        const r = await submitForm("Factuur vergelijken", d, file);
        if (A && A.actief && A.gebruiker()) { try { await A.bewaarAanvraag({ titel: "Factuurvergelijking", mandje: ["Factuur geüpload voor vergelijking"], factuurGeupload: true }); } catch {} }
        store.set("lead", 1);
        fForm.outerHTML = successHTML(`Bedankt, ${esc(String(d.naam).split(" ")[0])}!`, `We hebben uw factuur goed ontvangen. U krijgt meteen een bevestiging op ${esc(d.email || "uw e-mailadres")}, en uw persoonlijke vergelijking binnen 5 minuten (elke dag tussen 8 en 24 uur).`, r.demo);
      } catch (err) { toast("Versturen mislukt. Probeer opnieuw of stuur uw factuur via WhatsApp."); btn.disabled = false; }
    });
  }

  /* ======================================================================
     3. AFSPRAKENAGENDA
     ====================================================================== */
  const book = { type: null, date: null, time: null, view: null };
  // Gekoppeld aan Google Calendar als agendaEndpoint is ingevuld (zie google-apps-script/).
  const REMOTE = !!CFG.agendaEndpoint;
  let remoteSlots = null; // { "JJJJ-MM-DD": ["09:00", ...] }
  let DUUR = AGENDA.duur || 60;
  $("#bookDuration").textContent = `${DUUR} minuten`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let lastDay = new Date(today); lastDay.setDate(lastDay.getDate() + (AGENDA.dagenVooruit || 60));
  book.view = new Date(today.getFullYear(), today.getMonth(), 1);

  $("#typeList").innerHTML = (AGENDA.types || []).map((t) =>
    `<button type="button" class="type" data-type="${t.id}" aria-pressed="false">${icon(t.icoon)}<b>${esc(t.titel)}</b><span>${esc(t.tekst)}</span></button>`
  ).join("");
  $("#typeList").addEventListener("click", (e) => {
    const b = e.target.closest(".type"); if (!b) return;
    book.type = b.dataset.type;
    $$(".type").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $("#addrField").style.display = book.type === "online" ? "none" : "";
    $("#b-a").required = book.type !== "online";
    updateBookSummary();
  });
  // standaard eerste type kiezen
  $(".type")?.click();

  const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const taken = () => new Set([...(AGENDA.bezet || []), ...store.get("bezet", [])]);

  // Planning (eigenaar 19/12/2026):
  //  - maandag en woensdag: niet beschikbaar voor klanten (andere afspraken)
  //  - zaterdag en zondag: half open (om het uur één moment, de rest blijft vrij)
  //  - dinsdag, donderdag, vrijdag: alle vrije uren mogen geboekt worden
  // Vaste Belgische feestdagen (MM-DD): geen afspraken.
  const FEESTDAGEN = ["01-01", "05-01", "07-21", "08-15", "11-01", "11-11", "12-25"];
  const GEEN_DAGEN = [1, 3];      // 1 = maandag, 3 = woensdag
  const HALVE_DAGEN = [6, 7];     // 6 = zaterdag, 7 = zondag
  function kiesUren(key, uren, wd) {
    if (FEESTDAGEN.includes(key.slice(5)) || GEEN_DAGEN.includes(wd)) return [];
    uren = uren.filter((u) => u >= "09:00" && u <= "19:00");   // enkel kantooruren
    if (HALVE_DAGEN.includes(wd)) uren = uren.filter((u) => toMin(u) % 120 === 0); // even uren: de helft
    return uren;
  }
  // Wat er bij een dag in de kalender staat: niets (vrij), "Volzet" (alles echt geboekt) of "Niet beschikbaar".
  function dagLabel(date) {
    const key = ymd(date), wd = date.getDay() || 7;
    if (date <= today || date > lastDay) return "";
    if (slotsFor(date).length) return "";
    if (FEESTDAGEN.includes(key.slice(5)) || GEEN_DAGEN.includes(wd) || (AGENDA.gesloten || []).includes(key)) return "Niet beschikbaar";
    return "Volzet";
  }
  function slotsFor(date) {
    const key = ymd(date);
    const wd = date.getDay() || 7;
    if (REMOTE) return kiesUren(key, (remoteSlots && remoteSlots[key]) || [], wd);
    if ((AGENDA.gesloten || []).includes(key)) return [];
    const blocks = (AGENDA.weekschema || {})[wd] || [];
    const minTime = Date.now() + (AGENDA.vooraf || 0) * 3600e3;
    const t = taken();
    const res = [];
    blocks.forEach((b) => {
      const [s, e] = b.split("-").map(toMin);
      for (let m = s; m + DUUR <= e; m += DUUR) {
        const hhmm = fromMin(m);
        const dt = new Date(date); dt.setHours(Math.floor(m / 60), m % 60, 0, 0);
        if (dt.getTime() < minTime || t.has(`${key} ${hhmm}`)) continue;
        res.push(hhmm);
      }
    });
    return kiesUren(key, res, wd);
  }

  const DOW = ["ma", "di", "wo", "do", "vr", "za", "zo"];
  function renderCal() {
    const v = book.view;
    $("#calTitle").textContent = v.toLocaleDateString("nl-BE", { month: "long", year: "numeric" });
    $("#calPrev").disabled = v <= new Date(today.getFullYear(), today.getMonth(), 1);
    $("#calNext").disabled = new Date(v.getFullYear(), v.getMonth() + 1, 1) > lastDay;
    const first = (v.getDay() || 7) - 1;
    const days = new Date(v.getFullYear(), v.getMonth() + 1, 0).getDate();
    let html = DOW.map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < first; i++) html += "<div></div>";
    for (let d = 1; d <= days; d++) {
      const date = new Date(v.getFullYear(), v.getMonth(), d);
      const inRange = date >= today && date <= lastDay;
      const avail = inRange && slotsFor(date).length > 0;
      const sel = book.date && ymd(book.date) === ymd(date);
      const lbl = avail ? "" : dagLabel(date);
      const cls = ["cal-day", avail && "available", sel && "selected", +date === +today && "today", lbl === "Volzet" && "is-vol", lbl === "Niet beschikbaar" && "is-dicht"].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-d="${ymd(date)}" ${avail ? "" : "disabled"} title="${lbl}" aria-label="${date.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" })}${avail ? ", beschikbaar" : lbl ? ", " + lbl.toLowerCase() : ""}">${d}${lbl ? `<small>${lbl === "Volzet" ? "vol" : "niet besch."}</small>` : ""}</button>`;
    }
    $("#calGrid").innerHTML = html;
  }

  function renderSlots() {
    const list = $("#slotList");
    if (!book.date) { list.innerHTML = `<p class="empty">Kies een dag in de kalender.</p>`; return; }
    $("#slotTitle").innerHTML = `Vrije uren<span>${book.date.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" })}</span>`;
    const s = slotsFor(book.date);
    list.innerHTML = s.length ? s.map((t) => `<button type="button" class="slot ${book.time === t ? "selected" : ""}" data-t="${t}">${t}</button>`).join("") : `<p class="empty">Geen vrije uren meer op deze dag.</p>`;
  }

  function updateBookSummary() {
    const t = (AGENDA.types || []).find((x) => x.id === book.type);
    const box = $("#bookSummary");
    if (book.date && book.time) {
      const end = fromMin(toMin(book.time) + DUUR);
      box.innerHTML = `<b>${esc(t ? t.titel : "")}</b><br>${book.date.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" })}<br>${book.time} – ${end}`;
    } else box.textContent = "Kies een type, een dag en een uur.";
    $("#bookingForm").classList.toggle("show", !!(book.type && book.date && book.time));
  }

  $("#calPrev").addEventListener("click", () => { book.view = new Date(book.view.getFullYear(), book.view.getMonth() - 1, 1); renderCal(); });
  $("#calNext").addEventListener("click", () => { book.view = new Date(book.view.getFullYear(), book.view.getMonth() + 1, 1); renderCal(); });
  $("#calGrid").addEventListener("click", (e) => {
    const b = e.target.closest(".cal-day.available"); if (!b) return;
    const [y, m, d] = b.dataset.d.split("-").map(Number);
    book.date = new Date(y, m - 1, d); book.time = null;
    renderCal(); renderSlots(); updateBookSummary();
  });
  $("#slotList").addEventListener("click", (e) => {
    const b = e.target.closest(".slot"); if (!b) return;
    book.time = b.dataset.t; renderSlots(); updateBookSummary();
    setTimeout(() => $("#bookingForm").scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  });

  // eerste beschikbare maand tonen
  function firstAvailable() {
    for (let d = new Date(today); d <= lastDay; d.setDate(d.getDate() + 1)) {
      if (slotsFor(d).length) { book.view = new Date(d.getFullYear(), d.getMonth(), 1); return; }
    }
  }

  async function loadRemoteSlots() {
    $("#calGrid").innerHTML = `<p class="cal-status">Vrije momenten laden…</p>`;
    try {
      const sep = CFG.agendaEndpoint.includes("?") ? "&" : "?";
      const res = await fetch(CFG.agendaEndpoint + sep + "action=slots&t=" + Date.now());
      const j = await res.json();
      if (!j.ok) throw new Error(j.fout);
      remoteSlots = j.slots || {};
      if (j.duur) { DUUR = j.duur; $("#bookDuration").textContent = `${DUUR} minuten`; }
      const keys = Object.keys(remoteSlots).sort();
      if (keys.length) { const [y, m, d] = keys[keys.length - 1].split("-").map(Number); lastDay = new Date(y, m - 1, d); }
      if (book.date && !slotsFor(book.date).includes(book.time)) book.time = null;
      if (!book.date) firstAvailable();
      renderCal(); renderSlots(); updateBookSummary();
    } catch (err) {
      console.error("Agenda laden mislukt:", err);
      const wa = (CFG.telefoons || [])[0];
      $("#calGrid").innerHTML = `<p class="cal-status">De agenda kon niet geladen worden. Probeer het later opnieuw${wa ? ` of <a class="link-arrow" href="https://wa.me/${wa.whatsapp}" target="_blank" rel="noopener">stuur ons een WhatsApp</a>` : ""}.</p>`;
    }
  }

  if (REMOTE) { loadRemoteSlots(); renderSlots(); }
  else { firstAvailable(); renderCal(); renderSlots(); }

  $("#bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!validate(f)) return;
    const btn = $("button[type=submit]", f); btn.disabled = true;
    const t = (AGENDA.types || []).find((x) => x.id === book.type);
    const data = Object.fromEntries(new FormData(f));
    Object.assign(data, {
      afspraak_type: t ? t.titel : book.type,
      datum: ymd(book.date), uur: `${book.time} – ${fromMin(toMin(book.time) + DUUR)}`,
      besparingsberekening: calc.result || "—"
    });
    const wanneer = `${book.date.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" })} om ${book.time}`;
    const done = (tekst, demo) => {
      $(".booking-main").innerHTML = successHTML("Uw afspraak staat genoteerd!", tekst, demo);
      $(".booking-main").style.display = "block";
    };
    try {
      if (REMOTE) {
        const payload = {
          type: book.type, datum: ymd(book.date), uur: book.time,
          voornaam: data.voornaam, naam: data.naam, email: data.email, gsm: data.gsm,
          adres: book.type === "online" ? "" : data.adres, bericht: data.bericht || "", website: data.website || "",
          besparing: calc.result ? calc.result.map((r) => `${r.dienst}: ${eur(r.huidig, 2)} -> ${eur(r.nieuw, 2)} (${r.offer})`).join("\n") : ""
        };
        // text/plain = geen CORS-preflight (vereist door Google Apps Script)
        const res = await fetch(CFG.agendaEndpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
        const j = await res.json();
        if (!j.ok) {
          btn.disabled = false;
          toast(j.fout || "Er ging iets mis. Probeer opnieuw.");
          if (j.bezet) { book.time = null; loadRemoteSlots(); }
          return;
        }
        done(`${esc(t ? t.titel : "")} op ${wanneer}${j.adviseur ? ` met ${esc(j.adviseur)}` : ""}. U ontvangt een agenda-uitnodiging op ${esc(data.email)}${book.type === "online" ? " met de link naar de Google Meet" : ""}.`, false);
        return;
      }
      const r = await submitForm("Nieuwe afspraak", data);
      const b = store.get("bezet", []); b.push(`${ymd(book.date)} ${book.time}`); store.set("bezet", b);
      done(`${esc(t ? t.titel : "")} op ${wanneer}. We sturen u een bevestiging naar ${esc(data.email)}.`, r.demo);
    } catch {
      btn.disabled = false; toast("Er ging iets mis. Probeer opnieuw of contacteer ons via WhatsApp.");
    }
  });

  /* ======================================================================
     4. SHOP
     ====================================================================== */
  const P = SHOP.producten;
  const ACT = (CFG.acties || {});
  // Actie voorbij de echte einddatum? Dan verdwijnt ze vanzelf van de site.
  Object.values(ACT).forEach((a) => { if (a && a.einde && Date.now() > Date.parse(a.einde)) a.actief = false; });
  const WK = ACT.welkom && ACT.welkom.actief ? ACT.welkom : null;
  const welkomProduct = (p) => !!(WK && (WK.producten || []).includes(p.id));
  // Toestellen zonder professionele foto staan niet in de shop, maar zijn wel aan te vragen
  const AANVRAAG = SHOP.opAanvraag || [];
  const vindToestel = (id) => P.find((p) => p.id === id) || AANVRAAG.find((p) => p.id === id) || null;
  const CATS = SHOP.categorieen || [];
  const catTitle = (id) => (CATS.find((c) => c.id === id) || {}).titel || id;
  const PAGE = 12;
  const shop = { cat: null, merk: "all", q: "", sort: "pop", term: SHOP.termijnen.includes(24) ? 24 : SHOP.termijnen[0], page: 1 };
  const cart = store.get("cart", []);

  const monthly = (price, n) => {
    const r = (SHOP.jkp || 0) / 100 / 12;
    return r ? price * r / (1 - Math.pow(1 + r, -n)) : price / n;
  };
  // goedkope accessoires standaard "in één keer", toestellen standaard op afbetaling
  const defTerm = (p) => (p.prijs < 100 ? 1 : shop.term);
  const catIcon = (id) => (CATS.find((c) => c.id === id) || {}).icoon || "bag";
  // Echte foto als die er is, anders een nette "foto volgt"-kaart (geen illustratie).
  const thumb = (src) => src && src.startsWith("assets/products/") ? src.replace("assets/products/", "assets/thumbs/") : src;
  const thumbImg = (src, alt = "", lazy = true) => `<img src="${esc(thumb(src))}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async" onerror="this.onerror=null;this.src='${esc(src)}'">`;
  // Prijs per opslag (varianten) — zonder varianten geldt de basisprijs.
  const prijsVan = (p, o) => { const v = (p.varianten || []).find((x) => x.opslag === o); return v ? { prijs: v.prijs, markt: v.marktprijs } : { prijs: p.prijs, markt: p.marktprijs }; };
  // Toestel zonder foto maar met officiële kleuren: getekend toestel in die kleur (geen merkbeeld).
  // Gestileerde toesteltekening per model (eigen tekening, geen kopie van productfoto's)
  const mixHex = (hex, naar, t) => {
    const h = String(hex).replace("#", ""); if (!/^[0-9a-f]{6}$/i.test(h)) return hex;
    const a = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), b = naar === "w" ? [255, 255, 255] : [0, 0, 0];
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  const toestelStijl = (naam = "") => {
    const n = String(naam).toLowerCase();
    if (/duo|fold|flip/.test(n)) return "fold";
    if (/\bair\b/.test(n)) return "air";
    if (/pro|ultra/.test(n)) return "pro";
    if (/\d+e\b/.test(n)) return "e";
    if (/iphone 1[67]/.test(n)) return "dual";
    return "diag";
  };
  let ktN = 0;
  const kleurToestel = (hex, cls = "", naam = "") => {
    const st = toestelStijl(naam), id = "kt" + (++ktN), c = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#888888";
    const lt = mixHex(c, "w", .22), dk = mixHex(c, "k", .22), mod = mixHex(c, "k", .12), rim = mixHex(c, "w", .35);
    const lens = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#15171b" stroke="${rim}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r * .5}" fill="#2a3340"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .18}" fill="#fff" opacity=".5"/>`;
    const flash = (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="#f4ecd8" opacity=".85"/>`;
    const body = (x, w) => `<rect x="${x}" y="2" width="${w}" height="116" rx="${st === "fold" ? 8 : 12}" fill="url(#${id})" stroke="${rim}" stroke-width="1.2"/>`;
    let cam = "", shape = body(4, 52);
    if (st === "pro") cam = `<rect x="8" y="7" width="30" height="30" rx="9" fill="${mod}" stroke="${rim}" stroke-width=".8"/>${lens(16, 15, 5.2)}${lens(16, 29, 5.2)}${lens(29, 22, 5.2)}${flash(31, 11)}`;
    else if (st === "dual") cam = `<rect x="9" y="7" width="15" height="29" rx="7.5" fill="${mod}" stroke="${rim}" stroke-width=".8"/>${lens(16.5, 14.5, 5)}${lens(16.5, 28.5, 5)}${flash(30, 12)}`;
    else if (st === "diag") cam = `<rect x="8" y="7" width="28" height="28" rx="8" fill="${mod}" stroke="${rim}" stroke-width=".8"/>${lens(15.5, 14.5, 5)}${lens(28.5, 27.5, 5)}${flash(30, 13)}`;
    else if (st === "e") cam = `${lens(15, 15, 5.5)}${flash(26, 12)}`;
    else if (st === "air") { shape = body(7, 46); cam = `<rect x="7" y="7" width="46" height="15" rx="7.5" fill="${mod}" stroke="${rim}" stroke-width=".8"/>${lens(16, 14.5, 4.6)}${flash(27, 14.5)}`; }
    else if (st === "fold") { shape = `${body(2, 27)}<rect x="31" y="2" width="27" height="116" rx="8" fill="url(#${id})" stroke="${rim}" stroke-width="1.2"/><rect x="28.5" y="6" width="3" height="108" rx="1.5" fill="${dk}"/>`; cam = `<rect x="6" y="7" width="19" height="27" rx="7" fill="${mod}" stroke="${rim}" stroke-width=".8"/>${lens(15.5, 14, 4.4)}${lens(15.5, 27, 4.4)}${flash(42, 11)}`; }
    const logo = st === "fold" ? "" : `<circle cx="30" cy="62" r="4" fill="${lt}" opacity=".55"/>`;
    return `<span class="kt kt-${st}${cls}"><svg viewBox="0 0 60 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></linearGradient></defs>${shape}${logo}${cam}<rect x="${st === "air" ? 9 : 6}" y="4" width="2" height="112" rx="1" fill="#fff" opacity=".12"/></svg></span>`;
  };
  const visualHTML = (p, big, k = 0) => p.foto
    ? (big ? `<img src="${esc(p.foto)}" alt="${esc(p.merk + " " + p.naam)}">` : thumbImg(p.foto, p.merk + " " + p.naam))
    : p.kleuren?.length && p.kleuren[k]?.hex ? `<div class="nophoto kleur${big ? " big" : ""}"><span class="np-brand">${esc(p.merk)}</span>${kleurToestel(p.kleuren[k].hex, "", p.naam)}<span class="np-note">${esc(p.kleuren[k].naam)}${p.kleuren.length > 1 ? ` · ${p.kleuren.length} kleuren` : ""}</span></div>`
    : `<div class="nophoto${big ? " big" : ""}"><span class="np-brand">${esc(p.merk)}</span><span class="np-ico">${icon(catIcon(p.cat))}</span><span class="np-note">${icon("camera")} Foto volgt</span></div>`;

  $("#shopTerm").innerHTML = SHOP.termijnen.map((t) => `<option value="${t}" ${t === shop.term ? "selected" : ""}>Afbetaling ${t} maanden</option>`).join("");
  $("#shopFine").textContent = (SHOP.jkp ? `Afbetaling aan ${SHOP.jkp}% JKP. ` : "Afbetaling renteloos (0% JKP), onder voorbehoud van aanvaarding. ") +
    "Doorstreepte prijs = laagste marktprijs zonder abonnement (Orange/Proximus, november 2026). Prijzen onder voorbehoud van wijzigingen en voorraad.";

  const catProds = (id) => P.filter((p) => p.cat === id);
  const coverOf = (id) => {
    const ps = catProds(id).filter((p) => p.foto);
    return (ps.find((p) => p.populair) || ps.find((p) => p.nieuw) || ps[0] || {}).foto;
  };
  const CAT_TXT = {
    smartphone: "iPhone, Galaxy, HONOR & meer", internet: "Flybox, mobiele wifi & versterkers", eenvoudig: "Eenvoudig & robuust",
    smartwatch: "Slimme horloges & kids", audio: "Draadloos & met kabel", speaker: "Draagbare bluetooth-speakers",
    opladen: "Originele Samsung-snelladers", overig: "Trackers & accessoires",
    gaming: "PlayStation 5 & Xbox", tv: "OLED, QLED & Mini LED van topmerken", laptop: "MacBook, HP, Lenovo, ASUS & Samsung",
    tablet: "iPad, Galaxy Tab & Lenovo", pc: "Gaming-pc's & all-in-ones", monitor: "Gaming, werk & 4K", soundbar: "Dolby Atmos voor uw tv",
  };

  function renderCats() {
    $("#catTiles").innerHTML = CATS.map((c) => {
      const ps = catProds(c.id), n = ps.length; if (!n) return "";
      const cover = coverOf(c.id);
      const vanaf = Math.min(...ps.map((p) => p.prijs));
      return `<button type="button" class="cat-card reveal" data-cat="${c.id}">
        <span class="cc-visual">${cover ? `<img src="${esc(cover)}" alt="" loading="lazy">` : `<span class="cc-ico">${icon(c.icoon)}</span>`}</span>
        <span class="cc-body">
          <span class="cc-top"><span class="cc-badge">${icon(c.icoon)}</span><small>${n} ${n === 1 ? "product" : "producten"}</small></span>
          <b>${esc(c.titel)}</b>
          <span class="cc-sub">${esc(CAT_TXT[c.id] || [...new Set(ps.map((p) => p.merk))].slice(0, 4).join(", "))}</span>
          <span class="cc-foot"><span>vanaf <strong>${eur(vanaf, 2)}</strong></span><span class="cc-go">${icon("arrow")}</span></span>
        </span>
      </button>`;
    }).join("");
    $("#catTabs").innerHTML = CATS.filter((c) => catProds(c.id).length).map((c) =>
      `<button type="button" data-cat="${c.id}" aria-pressed="${shop.cat === c.id}">${icon(c.icoon)}${esc(c.titel)}</button>`).join("");
    watchReveal($("#catTiles"));
  }

  function renderBrands() {
    const base = catProds(shop.cat);
    const merken = [...new Set(base.map((p) => p.merk))].sort((a, b) => base.filter((p) => p.merk === b).length - base.filter((p) => p.merk === a).length);
    if (!merken.includes(shop.merk)) shop.merk = "all";
    $("#brandRow").innerHTML = merken.length > 1 ? [`<button type="button" data-merk="all" aria-pressed="${shop.merk === "all"}">Alle merken<small>${base.length}</small></button>`,
      ...merken.map((m) => `<button type="button" data-merk="${esc(m)}" aria-pressed="${shop.merk === m}">${esc(m)}<small>${base.filter((p) => p.merk === m).length}</small></button>`)].join("") : "";
  }

  function filtered() {
    const q = shop.q.trim().toLowerCase();
    const list = P.filter((p) =>
      (q ? true : p.cat === shop.cat) &&
      (q || shop.merk === "all" || p.merk === shop.merk) &&
      (!q || `${p.merk} ${p.naam} ${catTitle(p.cat)} ${kortVan(p.id).join(" ")}`.toLowerCase().includes(q)));
    const rank = (p) => (p.foto || p.kleuren?.length ? 3 : 0) + (p.populair ? 2 : 0) + (p.nieuw ? 1 : 0) + (p.merk === "Apple" && p.cat === "smartphone" ? 1.5 : 0);
    if (shop.sort === "low") list.sort((a, b) => a.prijs - b.prijs);
    else if (shop.sort === "high") list.sort((a, b) => b.prijs - a.prijs);
    else if (shop.sort === "az") list.sort((a, b) => `${a.merk} ${a.naam}`.localeCompare(`${b.merk} ${b.naam}`));
    // standaard: smartphones chronologisch (nieuwste iPhone bovenaan, zie "volgorde" in products.js), daarna de rest
    else list.sort((a, b) => (a.volgorde ?? 999) - (b.volgorde ?? 999) || rank(b) - rank(a) || b.prijs - a.prijs);
    return list;
  }

  function cardHTML(p) {
    return `<article class="product reveal" data-id="${p.id}">
        <div class="product-visual${p.fotoStijl ? " sfeer" : ""}" data-open="${p.id}" role="button" tabindex="0" aria-label="Bekijk ${esc(p.merk + " " + p.naam)}">
          <div class="product-badges">${welkomProduct(p) ? `<span class="badge-sm promo">−${eur(WK.korting)} nieuwe klant</span>` : ""}${p.nieuw ? '<span class="badge-sm">Nieuw</span>' : ""}${p.populair ? '<span class="badge-sm dark">Populair</span>' : ""}</div>
          ${visualHTML(p)}
          ${p.kleuren && p.kleuren.length > 1 ? `<span class="dots" title="${p.kleuren.length} kleuren">${p.kleuren.slice(0, 6).map((k) => `<i style="background:${esc(k.hex)}"></i>`).join("")}</span>` : ""}
        </div>
        <div class="product-body">
          <div class="product-brand"><span>${esc(p.merk)}</span><span>${esc(catTitle(p.cat))}</span></div>
          <h3>${esc(p.naam)}</h3>
          ${kortVan(p.id).length ? `<div class="spec-chips">${kortVan(p.id).map((k) => `<span>${esc(k)}</span>`).join("")}</div>` : ""}
          ${p.opslag ? `<div class="product-spec">${esc(p.opslag)}</div>` : ""}
          <div class="product-price">
            <div>
              ${defTerm(p) === 1 ? `<div class="monthly">${eur(p.prijs, 2)}</div>
              <div class="cash"><s>${eur(p.marktprijs, 2)}</s> marktprijs</div>` : `<div class="monthly">${p.varianten ? '<small class="vanaf">vanaf </small>' : ""}${eur(monthly(p.prijs, shop.term), 2)}<small> /mnd</small></div>
              <div class="cash"><s>${eur(p.marktprijs, 2)}</s> of ${eur(p.prijs, 2)}</div>`}
            </div>
          </div>
          <button class="add-cart" type="button" data-quick="${p.id}" aria-label="${esc(p.naam)} in winkelmandje">${icon("bag")}<span>In winkelmandje</span></button>
        </div>
      </article>`;
  }

  function renderView() {
    const q = shop.q.trim();
    const inCat = !!shop.cat || !!q;
    $("#shopHome").hidden = inCat;
    $("#shopCat").hidden = !inCat;
    if (!inCat) return;
    $("#catTitle").textContent = q ? `Zoekresultaten voor “${q}”` : catTitle(shop.cat);
    $("#catTabs").hidden = !!q;
    $$("#catTabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === shop.cat));
    if (q) $("#brandRow").innerHTML = ""; else renderBrands();
    renderProducts();
  }

  function renderProducts() {
    const list = filtered();
    const grid = $("#products");
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    shop.page = Math.min(Math.max(1, shop.page), pages);
    const from = (shop.page - 1) * PAGE;
    $("#shopCount").textContent = list.length
      ? `${list.length} ${list.length === 1 ? "product" : "producten"}${shop.merk !== "all" && !shop.q.trim() ? " van " + shop.merk : ""}${pages > 1 ? ` · pagina ${shop.page} van ${pages}` : ""}`
      : "";
    if (!list.length) { grid.innerHTML = `<div class="no-results aq-leeg">${icon("search")}<p><b>${shop.q.trim() ? `“${esc(shop.q.trim())}” staat niet online` : "Geen producten gevonden"}</b>Geen probleem: elk toestel kunt u bij ons aanvragen, aan dezelfde scherpe prijs en ook in afbetaling.</p><button type="button" class="btn btn-primary" data-aanvraag="${esc(shop.q.trim())}">Vraag dit toestel aan <span class="arrow">${icon("arrow")}</span></button></div>`; $("#shopPager").innerHTML = ""; return; }
    grid.innerHTML = list.slice(from, from + PAGE).map(cardHTML).join("");
    $("#shopPager").innerHTML = pages > 1 ? [
      `<button type="button" data-page="${shop.page - 1}" ${shop.page === 1 ? "disabled" : ""} aria-label="Vorige pagina">‹</button>`,
      ...Array.from({ length: pages }, (_, i) => `<button type="button" data-page="${i + 1}" aria-current="${i + 1 === shop.page ? "page" : "false"}">${i + 1}</button>`),
      `<button type="button" data-page="${shop.page + 1}" ${shop.page === pages ? "disabled" : ""} aria-label="Volgende pagina">›</button>`].join("") : "";
    watchReveal(grid);
  }

  const toShopTop = () => $("#shopBar").scrollIntoView({ behavior: "smooth", block: "start" });
  const setHash = (h) => history.replaceState(null, "", h);
  const openCat = (id, noScroll) => { shop.cat = id; shop.merk = "all"; shop.page = 1; shop.q = ""; $("#shopSearch").value = ""; renderView(); setHash("#shop/" + id); if (!noScroll) toShopTop(); };
  $("#catTiles").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) openCat(b.dataset.cat); });
  $("#catTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) openCat(b.dataset.cat); });
  $("#catBack").addEventListener("click", () => { shop.cat = null; shop.q = ""; $("#shopSearch").value = ""; renderView(); setHash("#shop"); toShopTop(); });
  $("#brandRow").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    shop.merk = b.dataset.merk; shop.page = 1; renderBrands(); renderProducts();
  });
  $("#shopPager").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-page]"); if (!b || b.disabled) return;
    shop.page = +b.dataset.page; renderProducts(); toShopTop();
  });
  let qT;
  $("#shopSearch").addEventListener("input", (e) => { clearTimeout(qT); qT = setTimeout(() => { shop.q = e.target.value; shop.page = 1; renderView(); }, 200); });
  $("#shopSort").addEventListener("change", (e) => { shop.sort = e.target.value; shop.page = 1; renderProducts(); });
  $("#shopTerm").addEventListener("change", (e) => { shop.term = +e.target.value; renderProducts(); });
  $("#products").addEventListener("click", (e) => {
    const q = e.target.closest("[data-quick]");
    if (q) {
      const p = P.find((x) => x.id === q.dataset.quick);
      const c = addToestel(p);
      q.classList.add("done"); q.innerHTML = `${icon("check")}<span>Toegevoegd</span>`;
      setTimeout(() => { q.classList.remove("done"); q.innerHTML = `${icon("bag")}<span>In winkelmandje</span>`; }, 1800);
      showAdded(c, q.closest(".product").querySelector(".product-visual img") || q);
      return;
    }
    const t = e.target.closest("[data-open]"); if (t) openProduct(t.dataset.open);
  });
  $("#products").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset.open) { e.preventDefault(); openProduct(e.target.dataset.open); } });

  /* modal & drawer */
  const overlay = $("#overlay");
  let lastFocus;
  function openLayer(el) { lastFocus = document.activeElement; overlay.classList.add("open"); el.classList.add("open"); document.body.style.overflow = "hidden"; setTimeout(() => $("[data-close]", el)?.focus(), 50); }
  function closeLayers() { $$(".modal.open, .drawer.open").forEach((x) => x.classList.remove("open")); overlay.classList.remove("open"); document.body.style.overflow = $("#basket.open") ? "hidden" : ""; lastFocus?.focus?.(); }
  overlay.addEventListener("click", closeLayers);
  $$("[data-close]").forEach((b) => b.addEventListener("click", closeLayers));
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeLayers(); });

  function galleryHTML(p, st) {
    const k = (p.kleuren || [])[st.k];
    // kleur zonder eigen foto (maar met officiële kleur): getekend toestel i.p.v. de foto van een andere kleur
    if (k && !k.fotos?.length && k.hex && p.fotoStijl) return `<div class="nophoto kleur big"><span class="np-brand">${esc(p.merk)}</span>${kleurToestel(k.hex, "", p.naam)}<span class="np-note">${esc(k.naam)} · ${p.kleuren.length} kleuren</span></div>`;
    const fotos = (k && k.fotos && k.fotos.length) ? k.fotos : (p.fotos || (p.foto ? [p.foto] : []));
    if (!fotos.length) return visualHTML(p, true, st.k);
    const i = Math.min(st.f, fotos.length - 1);
    return `<img class="gal-main" src="${esc(fotos[i])}" alt="${esc(p.merk + " " + p.naam)}">
      ${fotos.length > 1 ? `<div class="gal-thumbs">${fotos.map((f, j) => `<button type="button" data-f="${j}" aria-pressed="${j === i}"><img src="${esc(f)}" alt=""></button>`).join("")}</div>` : ""}`;
  }

  function creditHTML(p, st) {
    const k = (p.kleuren || [])[st?.k || 0];
    const fotos = k?.fotos?.length ? k.fotos : (p.foto ? [p.foto] : []);
    const pad = fotos[Math.min(st?.f || 0, fotos.length - 1)];
    const C = window.AZ_PHOTO_CREDITS || {};
    const c = (k && !k.fotos?.length && p.fotoStijl) ? null : (C[pad] || C[p.id]);
    if (!c) return "";
    return `<a class="photo-credit" href="${esc(c.bron)}" target="_blank" rel="noopener">Foto: ${esc(c.auteur)} · ${esc(c.licentie)} · Wikimedia Commons</a>`;
  }

  function specHTML(p) {
    const s = SPECS[p.id];
    if (!s) return "";
    return `<div class="pm-specs">
      <p class="pm-desc">${esc(s.beschrijving)}</p>
      <div class="spec-tools"><b>Specificaties</b><button type="button" class="link-arrow" onclick="this.closest('.pm-specs').querySelectorAll('details').forEach(d=>d.open=!this.dataset.o);this.dataset.o=this.dataset.o?'':'1';this.firstChild.textContent=this.dataset.o?'Alles dichtklappen ':'Alles openklappen '">Alles openklappen <svg><use href="#i-chev"/></svg></button></div>
      ${s.specs.map((g, i) => `<details class="spec-group" ${i < 2 ? "open" : ""}><summary>${esc(g[0])}</summary>
        <dl>${g[1].map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></details>`).join("")}
      <p class="fineprint">Specificaties zoals opgegeven door fabrikant en operator. Wijzigingen voorbehouden.</p>
    </div>`;
  }

  function openProduct(id) {
    const p = P.find((x) => x.id === id); if (!p) return;
    const opslagen = p.opslag ? p.opslag.split("/").map((s) => s.trim()) : [];
    const st = { o: 0, term: defTerm(p), k: 0, f: 0, v: "" };
    const V = CFG.verzekering;
    const kleuren = p.kleuren || [];
    const box = $("#pmContent");
    const draw = () => {
      const pv = prijsVan(p, opslagen[st.o]);
      const m = monthly(pv.prijs, st.term);
      const meer = (i) => p.varianten?.[i] && i > 0 ? `<small>+${eur(Math.round(p.varianten[i].prijs - p.varianten[0].prijs))}</small>` : "";
      box.innerHTML = `
        <div class="pmodal-visual">${galleryHTML(p, st)}${creditHTML(p, st)}</div>
        <div class="pmodal-body">
          <div>
            <div class="product-brand" style="margin-bottom:6px"><span>${esc(p.merk)}</span><span>${esc(catTitle(p.cat))}</span></div>
            <h3 id="pmTitle">${esc(p.naam)}</h3>
          </div>
          ${opslagen.length > 1 ? `<div><span class="opt-label">Opslag</span><div class="opt-row">${opslagen.map((x, i) => `<button type="button" class="opt" data-o="${i}" aria-pressed="${i === st.o}">${esc(x)}${meer(i)}</button>`).join("")}</div>${st.o > 0 && !p.varianten ? `<p class="fineprint" style="margin:.5rem 0 0">Prijs hieronder geldt voor ${esc(opslagen[0])}. Voor ${esc(opslagen[st.o])} bevestigen we de prijs bij uw aanvraag.</p>` : ""}</div>` : (opslagen[0] ? `<div><span class="opt-label">Opslag</span><div class="opt-row"><span class="opt" aria-pressed="true">${esc(opslagen[0])}</span></div></div>` : "")}
          ${kleuren.length ? `<div><span class="opt-label">Kleur: <b class="kleur-naam">${esc(kleuren[st.k].naam)}</b></span><div class="opt-row">${kleuren.map((c, i) => `<button type="button" class="opt color" data-k="${i}" aria-pressed="${i === st.k}" title="${esc(c.naam)}" style="background:${esc(c.hex || "#888")}"></button>`).join("")}</div></div>` : ""}
          <div><span class="opt-label">Afbetaling</span><div class="opt-row">${SHOP.termijnen.map((t) => `<button type="button" class="opt" data-t="${t}" aria-pressed="${t === st.term}">${t} mnd</button>`).join("")}<button type="button" class="opt" data-t="1" aria-pressed="${st.term === 1}">In één keer</button></div></div>
          <div class="price-box">
            <div class="big">${st.term === 1 ? eur(pv.prijs, 2) : eur(m, 2) + "<small> /mnd</small>"}</div>
            ${st.term !== 1 ? `<div class="row"><span>${st.term} × ${eur(m, 2)}</span><b>Totaal ${eur(m * st.term, 2)}</b></div>` : ""}
            <div class="row"><span>Laagste marktprijs${opslagen.length > 1 ? " (" + esc(opslagen[st.o]) + ")" : ""}</span><span><s>${eur(pv.markt, 2)}</s></span></div>
            <div class="row ok"><span>Uw voordeel</span><b>−${eur(pv.markt - pv.prijs, 2)}</b></div>
          </div>
          ${welkomProduct(p) ? `<div class="pm-promo">${icon("gift")}<span><b>Nieuwe klant? Nog eens −${eur(WK.korting)}</b> als u er via ons een internet- of gsm-abonnement bij neemt${st.term === 1 ? ` (dan ${eur(pv.prijs - WK.korting, 2)})` : ` (dan ${eur(monthly(pv.prijs - WK.korting, st.term), 2)}/mnd)`}. De korting wordt automatisch verrekend in uw mandje.</span></div>` : ""}
          ${V && ["smartphone", "refurbished", "smartwatch", "eenvoudig"].includes(p.cat) ? `<div><span class="opt-label">${esc(V.naam)} <small class="muted">· ${esc(V.uitleg)}</small></span><div class="opt-row"><button type="button" class="opt" data-v="" aria-pressed="${st.v === ""}">Geen</button><button type="button" class="opt" data-v="maand" aria-pressed="${st.v === "maand"}">${eur(V.maand, 2)} per maand</button><button type="button" class="opt" data-v="eenmalig" aria-pressed="${st.v === "eenmalig"}">${eur(V.eenmalig)} eenmalig</button></div></div>` : ""}
          <button class="btn btn-primary" type="button" id="pmAdd">In winkelmandje <span class="arrow">${icon("plus")}</span></button>
          <p class="fineprint" style="margin:0">U betaalt nu niets. We contacteren u om kleur, aanvraag en levering te bevestigen.</p>
        </div>
        ${specHTML(p)}`;
    };
    box.onclick = (e) => {
      const b = e.target.closest("button.opt");
      if (b) {
        if (b.dataset.o) st.o = +b.dataset.o;
        if (b.dataset.t) st.term = +b.dataset.t;
        if (b.dataset.k) { st.k = +b.dataset.k; st.f = 0; }
        if (b.dataset.v !== undefined) st.v = b.dataset.v;
        draw(); return;
      }
      const th = e.target.closest("[data-f]");
      if (th) { st.f = +th.dataset.f; draw(); return; }
      if (e.target.id === "pmVerz") { st.v = e.target.checked; return;
      }
      if (e.target.closest("#pmAdd")) {
const item = addToestel(p, { term: st.term, k: st.k, verz: st.v, opslag: opslagen.length > 1 && st.o > 0 ? opslagen[st.o] : "" });
        const img = $(".gal-main", box);
        if (basket.classList.contains("open")) { closeLayers(); renderAll(); bump(); toast(leukToast(p.naam)); }
        else { showAdded(item, img); closeLayers(); }
      }
    };
    draw();
    openLayer($("#productModal"));
    if (!window.AZ_SPECS) loadSpecs().then(() => { if ($("#productModal").classList.contains("open") && $("#pmTitle")?.textContent === p.naam) draw(); });
  }

  function saveCart() { store.set("cart", cart); $("#cartCount").textContent = (cart.filter((c) => !c.type || c.type === "toestel" || c.type === "dienst").reduce((n, c) => n + (c.qty || 1), 0) + (cart.some((c) => ["int", "gsm", "extra"].includes(c.type)) ? 1 : 0)) || ""; }
  saveCart();


  renderCats(); renderView();
  { const m = location.hash.match(/^#shop\/([a-z-]+)/); if (m && CATS.some((c) => c.id === m[1])) { openCat(m[1], true); setTimeout(() => $("#shop").scrollIntoView(), 400); } }

  /* ======================================================================
     5. SOLLICITATIE
     ====================================================================== */
  const drop = $("#cvDrop"), cvIn = $("#cvInput");
  const setFile = (f) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast("Uw cv is groter dan 5 MB."); cvIn.value = ""; return; }
    if (!/\.(pdf|docx?)$/i.test(f.name)) { toast("Upload een PDF- of Word-bestand."); cvIn.value = ""; return; }
    drop.classList.add("has-file");
    $("#cvText").innerHTML = `<b>${esc(f.name)}</b> · ${(f.size / 1024).toFixed(0)} KB — klik om te wijzigen`;
  };
  cvIn.addEventListener("change", () => setFile(cvIn.files[0]));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("drag"); }));
  drop.addEventListener("drop", (e) => {
    const f = e.dataTransfer.files[0]; if (!f) return;
    const dt = new DataTransfer(); dt.items.add(f); cvIn.files = dt.files; setFile(f);
  });

  $("#applyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!validate(f)) return;
    const btn = $("button[type=submit]", f); btn.disabled = true;
    const data = Object.fromEntries(new FormData(f)); delete data.cv;
    try {
      const r = await submitForm("Sollicitatie klantenadviseur", data, cvIn.files[0]);
      f.innerHTML = successHTML(`Bedankt, ${esc(data.voornaam)}!`, "We hebben uw kandidatuur goed ontvangen. We evalueren uw cv en laten u weten of we u uitnodigen voor een kennismakingsgesprek.", r.demo);
    } catch {
      btn.disabled = false; toast("Versturen mislukt. Probeer opnieuw of mail ons uw cv.");
    }
  });

  /* ======================================================================
     BEOORDELINGEN — enkel echte klanten uit js/data/reviews.js
     ====================================================================== */
  (function beoordelingen() {
    const lijst = $("#rvLijst"); if (!lijst) return;
    const R = (window.AZ_REVIEWS || []).filter((r) => r && r.tekst && r.sterren);
    const ster = (n) => "★".repeat(n) + "☆".repeat(5 - n);
    if (!R.length) {
      lijst.innerHTML = `<p class="rv-leeg">Wij zijn net gestart en publiceren hier enkel echte beoordelingen van klanten. Bent u al door ons geholpen? Wij horen graag hoe het was.</p>`;
    } else {
      const gem = R.reduce((s, r) => s + Number(r.sterren), 0) / R.length;
      const sam = $("#rvSamen");
      sam.innerHTML = `<b>${gem.toFixed(1).replace(".", ",")}</b><span class="rv-st" aria-hidden="true">${ster(Math.round(gem))}</span><span>${R.length} ${R.length === 1 ? "beoordeling" : "beoordelingen"}</span>`;
      sam.hidden = false;
      lijst.innerHTML = R.map((r) => `<article class="rv-kaart">
        <span class="rv-st" aria-label="${r.sterren} op 5">${ster(Number(r.sterren))}</span>
        <p>${esc(r.tekst)}</p>
        <footer><b>${esc(r.naam || "Klant")}</b>${r.gemeente ? ` · ${esc(r.gemeente)}` : ""}${r.dienst ? `<span>${esc(r.dienst)}</span>` : ""}</footer>
      </article>`).join("");
    }
    const f = $("#rvForm"); if (!f) return;
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.querySelector("[name=sterren]:checked")) { toast("Kies eerst een score."); return; }
      if (!validate(f)) return;
      const btn = $("button[type=submit]", f); btn.disabled = true;
      const data = Object.fromEntries(new FormData(f));
      try {
        const r = await submitForm("Nieuwe beoordeling", data);
        f.innerHTML = successHTML(`Bedankt, ${esc(data.naam)}!`, "Wij hebben uw beoordeling ontvangen en zetten ze binnenkort op de website.", r.demo);
      } catch { btn.disabled = false; toast("Versturen mislukt. Probeer het opnieuw."); }
    });
  })();

  /* ======================================================================
     INTERACTIE & ANIMATIES
     ====================================================================== */
  const reduce = true; // rustig sjabloon: geen tellers of wisselende woorden (16/12/2026)

  // Scroll-voortgangsbalk
  const prog = $("#progress");
  let progH = 0, progRaf = 0;
  const progMeasure = () => { progH = document.documentElement.scrollHeight - innerHeight; };
  const progRun = () => { progRaf = 0; prog.style.transform = `scaleX(${progH > 0 ? Math.min(1, scrollY / progH) : 0})`; };
  progMeasure();
  addEventListener("resize", progMeasure, { passive: true });
  new ResizeObserver(progMeasure).observe(document.body);
  addEventListener("scroll", () => { if (!progRaf) progRaf = requestAnimationFrame(progRun); }, { passive: true });

  // Doorlopende fotostrook (sfeerbeelden team)
  const IG = Array.from({ length: 35 }, (_, i) => `assets/insta/s/ssn-${String(i + 1).padStart(2, "0")}.jpg`);
  const fillMarquee = (el, list) => {
    if (!el) return;
    const row = list.map((src) => `<figure><img src="${src}" alt="" loading="lazy" decoding="async" width="420" height="560"></figure>`).join("");
    el.innerHTML = `<div class="marquee-track">${row}${row}</div>`;
  };
  fillMarquee($("#marquee"), IG.filter((_, i) => i % 2 === 0));
  fillMarquee($("#marquee2"), IG.filter((_, i) => i % 2 === 1));
  const mqWrap = $(".marquee-wrap");
  if (mqWrap) new IntersectionObserver((es) => mqWrap.classList.toggle("off", !es[0].isIntersecting)).observe(mqWrap);

  // Getuigenissen (met geluid) in een videovenster
  const vm = $("#videoModal"), vp = $("#vmPlayer");
  $("#testis")?.addEventListener("click", (e) => {
    const b = e.target.closest(".testi"); if (!b) return;
    vp.poster = `assets/video/${b.dataset.v}.jpg`;
    vp.src = `assets/video/${b.dataset.v}.mp4`;
    openLayer(vm);
    const pr = vp.play(); if (pr) pr.catch(() => {});
  });
  new MutationObserver(() => { if (!vm.classList.contains("open")) vp.pause(); }).observe(vm, { attributes: true, attributeFilter: ["class"] });

  // Wisselende woorden in de hero
  const rot = $("#rotator");
  if (rot && !reduce) {
    const words = ["internet", "tv", "gsm-abonnement", "elektriciteit", "gas", "nieuwe smartphone"];
    let wi = 0;
    setInterval(() => {
      rot.classList.add("out");
      setTimeout(() => { wi = (wi + 1) % words.length; rot.textContent = words[wi]; rot.classList.remove("out"); }, 350);
    }, 2400);
  }

  // Tellers
  const cntObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      cntObs.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
      if (reduce || !to) return;
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
        el.textContent = pre + v + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => cntObs.observe(el));

  // 3D-tilt op kaarten + magnetische knoppen (alleen met muis)
  if (false) { // 3D-effecten uit: rustig sjabloon (16/12/2026)
    let pmE = null, pmRaf = 0;
    document.addEventListener("pointermove", (ev) => { pmE = ev; if (!pmRaf) pmRaf = requestAnimationFrame(() => { pmRaf = 0; pointerFx(pmE); }); }, { passive: true });
    const pointerFx = (e) => {
      const t = e.target.closest(".tilt");
      if (t) {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        t.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
        t.style.setProperty("--mx", `${(x + 0.5) * 100}%`); t.style.setProperty("--my", `${(y + 0.5) * 100}%`);
      }
      const m = e.target.closest(".magnetic");
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
      }
    };
    document.addEventListener("pointerout", (e) => {
      const t = e.target.closest(".tilt"); if (t && !t.contains(e.relatedTarget)) t.style.transform = "";
      const m = e.target.closest(".magnetic"); if (m && !m.contains(e.relatedTarget)) m.style.transform = "";
    });
  }

  // The JOURNEY
  const jBox = opPagina("journey") ? $("#journey") : null, jText = $("#journeyText");
  if (jBox) {
    const show = (b) => {
      $$(".jl", jBox).forEach((x) => x.classList.toggle("active", x === b));
      jText.classList.remove("in"); void jText.offsetWidth;
      jText.innerHTML = `<b>${esc(b.dataset.h)}</b><p>${esc(b.dataset.t)}</p>`; jText.classList.add("in");
    };
    jBox.addEventListener("click", (e) => { const b = e.target.closest(".jl"); if (b) show(b); });
    jBox.addEventListener("pointerover", (e) => { const b = e.target.closest(".jl"); if (b && !b.classList.contains("active")) show(b); });
    let ji = 0;
    const jT = setInterval(() => { const L = $$(".jl", jBox); ji = (ji + 1) % L.length; show(L[ji]); }, 3500);
    jBox.addEventListener("pointerenter", () => clearInterval(jT), { once: true });
  }

  // Doelgroep-knoppen vullen het sollicitatieformulier alvast in
  $$("[data-regime]").forEach((a) => a.addEventListener("click", () => { const s = $("#a-r"); if (s) s.value = a.dataset.regime; }));
  $$("[data-functie]").forEach((a) => a.addEventListener("click", () => { const s = $("#a-f"); if (s) s.value = a.dataset.functie; }));

  // Achtergrondvideo's enkel afspelen als ze zichtbaar zijn (sneller, minder data)
  const vidObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
    });
  }, { rootMargin: "0px", threshold: 0.05 });
  $$("video.bg-video").forEach((v) => { v.muted = true; vidObs.observe(v); });
  // posterbeelden van video's verder op de pagina pas ophalen als je in de buurt komt
  const posterObs = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const v = e.target; v.poster = v.dataset.poster; delete v.dataset.poster; posterObs.unobserve(v);
  }), { rootMargin: "1000px 0px" });
  $$("video[data-poster]").forEach((v) => posterObs.observe(v));

  // Diensten: zie DIENSTEN (na het winkelmandje)

  /* ======================================================================
     PAKKETTEN (internet + gsm)
     ====================================================================== */
  const PK = window.AZ_PACKS;

  /* ---------- DIENSTEN: gegevens + prijzen (js/data/diensten.js) ---------- */
  const DS = window.AZ_DIENSTEN || { categorieen: [] };
  function dienstVan(id) {
    for (const cat of DS.categorieen) {
      const d0 = cat.diensten.find((x) => x.id === id); if (!d0) continue;
      const d = { ...d0, cat };
      const a = d.actie || {};
      if (a.type === "product") {
        const p = (SHOP.producten || []).find((x) => x.id === a.id);
        if (p) { d.prijs = p.prijs; d.ipv = p.marktprijs > p.prijs ? p.marktprijs : null; d.product = p; } else return null;
      } else if (a.type === "pack" && d.prijs == null && PK && a.int) {
        const r = packPrijs(a.int, a.L || 0, a.M || 0);
        const ex = (a.extras || []).map((e) => PK.extras.find((x) => x.id === e)).filter(Boolean).reduce((s, x) => s + x.prijs, 0);
        d.prijs = Math.round((r.prijs + ex) * 100) / 100;
        d.ipv = r.ipv ? Math.round((r.ipv + ex) * 100) / 100 : null;
        if (r.daarna && r.daarna !== r.prijs) d.noot = `daarna ${eur(r.daarna + ex, 2)}/mnd`;
      }
      return d;
    }
    return null;
  }
  const EENHEID = { mnd: "/maand", kwh: "per kWh", eenmalig: "eenmalig", gratis: "" };
  // energie: prijs in euro per kWh -> tonen in eurocent (bv. 0.1889 -> "18,89 c€")
  const cent = (v) => (Math.round(v * 10000) / 100).toFixed(2).replace(".", ",") + " c€";
  function dienstPrijsTekst(d) {
    if (d.eenheid === "gratis") return "Gratis";
    const n = d.prijs < 0 ? "−" + eur(-d.prijs, 2) : d.eenheid === "kwh" ? cent(d.prijs) : eur(d.prijs, 2);
    return d.eenheid === "mnd" ? n + "/mnd" : d.eenheid === "kwh" ? n + " per kWh" : n + " eenmalig";
  }
  function dienstPrijsHTML(d, kort) {
    if (d.eenheid === "gratis") return `<strong>Gratis</strong><span>vrijblijvend</span>`;
    const n = d.prijs < 0 ? "−" + eur(-d.prijs, 2) : d.eenheid === "kwh" ? cent(d.prijs) : eur(d.prijs, 2);
    return `<strong>${n}<small>${d.eenheid === "mnd" ? "/mnd" : ""}</small></strong><span>${d.eenheid === "kwh" ? "per kWh (energieprijs Mega, incl. btw)" : d.eenheid === "eenmalig" ? "eenmalig" : kort ? "per maand" : ""}</span>`;
  }
  if (PK && PK.actieEinde) {
    const dagen = Math.ceil((new Date(PK.actieEinde + "T23:59:59") - new Date()) / 864e5);
    if (dagen >= 0) PK.geldig = `Actie loopt nog ${dagen === 0 ? "tot vanavond" : dagen + " dag" + (dagen > 1 ? "en" : "")} (t.e.m. ${new Date(PK.actieEinde).toLocaleDateString("nl-BE")})`;
  }
  function packPrijs(intId, nL, nM) {
    const it = PK.internet.find((x) => x.id === intId);
    const L = PK.gsm[0].prijs, M = PK.gsm[1].prijs, n = nL + nM;
    const k = n >= 2 ? PK.tweedeGsmKorting : 0;
    const prijs = it.prijs + L * nL + M * nM - k;
    const daarna = it.daarna != null ? it.daarna + L * nL + M * nM - k : null;
    const ipv = it.ipvBasis ? it.ipvBasis + L * nL + M * nM + (n >= 2 ? it.ipvExtraTweede + it.ipvExtraVolgende * (n - 2) : 0) : null;
    return { it, prijs: Math.round(prijs * 100) / 100, daarna: daarna && Math.round(daarna * 100) / 100, ipv: ipv && Math.round(ipv * 100) / 100 };
  }
  window.AZ_packPrijs = packPrijs;

  if (PK && $("#packBuilder")) {
    const pk = { int: "livebox-giga", L: 1, M: 0, extras: new Set() };
    if ($("#famTitel")) { $("#famTitel").textContent = PK.familie.titel; $("#famKorting").textContent = PK.familie.korting; $("#famCadeau").textContent = PK.familie.cadeau; }
    $("#packFine").textContent = `${PK.geldig}. Voorwaarden: ${PK.voorwaarden}. Prijzen per maand, incl. btw.`;

    const drawInternet = () => {
      $("#packInternet").innerHTML = PK.internet.map((it) => `
        <button type="button" class="pk-int ${it.topdeal ? "top" : ""}" data-int="${it.id}" aria-pressed="${pk.int === it.id}">
          ${it.topdeal ? '<span class="pk-top">Topdeal</span>' : ""}
          <span class="ico-badge">${icon("wifi")}</span>
          <b>${esc(it.naam)}</b><span class="pk-speed">${esc(it.snelheid)}</span>
          <span class="pk-promo">${esc(it.promo)}</span>
          <span class="pk-op"><b>Gratis opstart</b></span>
        </button>`).join("");
    };
    const drawGsm = () => {
      $("#packGsm").innerHTML = PK.gsm.map((g, i) => {
        const key = i === 0 ? "L" : "M";
        return `<div class="pk-gsm">
          <span class="ico-badge alt">${icon("phone")}</span>
          <div><b>${esc(g.naam)}</b><span>${esc(g.details)} · ${eur(g.prijs)}/gsm</span></div>
          <div class="stepper"><button type="button" data-step="${key}" data-d="-1" aria-label="Minder">−</button><output>${pk[key]}</output><button type="button" data-step="${key}" data-d="1" aria-label="Meer">+</button></div>
        </div>`;
      }).join("");
    };
    const drawExtras = () => {
      $("#packExtras").innerHTML = PK.extras.map((x) => {
        const ok = !x.enkelBij || x.enkelBij.includes(pk.int);
        if (!ok) pk.extras.delete(x.id);
        return `<label class="pk-extra ${ok ? "" : "disabled"}">
          <input type="checkbox" data-extra="${x.id}" ${pk.extras.has(x.id) ? "checked" : ""} ${ok ? "" : "disabled"}>
          <span class="ico-badge small">${icon(x.icoon)}</span>
          <span><b>${esc(x.naam)}</b><small>${esc(x.uitleg)}${ok ? "" : " (enkel bij Livebox Up of Giga)"}</small></span>
          <em>${x.prijs > 0 ? "+" + eur(x.prijs) + "/mnd" : x.prijs < 0 ? "−" + eur(-x.prijs, 2) + "/mnd" : "€0"}</em>
        </label>`;
      }).join("");
    };
    const calcPack = () => {
      const r = packPrijs(pk.int, pk.L, pk.M);
      const ex = PK.extras.filter((x) => pk.extras.has(x.id));
      const exSom = ex.reduce((s, x) => s + x.prijs, 0);
      return { ...r, ex, totaal: Math.round((r.prijs + exSom) * 100) / 100, totaalDaarna: r.daarna != null ? Math.round((r.daarna + exSom) * 100) / 100 : null };
    };
    const drawSummary = () => {
      const r = calcPack();
      const lijnen = [`${r.it.naam} (${r.it.snelheid})`, ...(pk.L ? [`${pk.L}× ${PK.gsm[0].naam}`] : []), ...(pk.M ? [`${pk.M}× ${PK.gsm[1].naam}`] : []), ...r.ex.map((x) => x.naam)];
      $("#packSummary").innerHTML = `
        <span class="opt-label">Uw pakket</span>
        <ul class="pk-lines">${lijnen.map((l) => `<li>${icon("check")}${esc(l)}</li>`).join("")}</ul>
        <div class="pk-price"><b>${eur(r.totaal, 2)}</b><small>/maand</small></div>
        ${r.totaalDaarna ? `<p class="pk-after">Daarna ${eur(r.totaalDaarna, 2)}/maand (na 6 maanden)</p>` : ""}
        ${r.ipv ? `<p class="pk-after ok">Korting levenslang — i.p.v. <s>${eur(r.ipv + r.ex.reduce((s, x) => s + x.prijs, 0), 2)}</s></p>` : ""}
        <p class="pk-after">Opstart: altijd gratis</p>
        <button type="button" class="btn btn-primary" id="packAdd">In winkelmandje <span class="arrow">${icon("plus")}</span></button>
        <p class="fineprint" style="margin:.6rem 0 0">U betaalt nu niets. Een adviseur bevestigt uw pakket.</p>`;
    };
    const drawAll = () => { drawInternet(); drawGsm(); drawExtras(); drawSummary(); };
    drawAll();

    $("#packBuilder").addEventListener("click", (e) => {
      const it = e.target.closest("[data-int]");
      if (it) { pk.int = it.dataset.int; drawAll(); return; }
      const s = e.target.closest("[data-step]");
      if (s) {
        const key = s.dataset.step, d = +s.dataset.d, other = key === "L" ? "M" : "L";
        const nieuw = Math.max(0, pk[key] + d);
        if (nieuw + pk[other] >= 1 && nieuw + pk[other] <= PK.maxGsm) pk[key] = nieuw;
        else toast(nieuw + pk[other] < 1 ? "Een pack bevat minstens 1 gsm." : `Maximaal ${PK.maxGsm} gsm's per pack.`);
        drawGsm(); drawSummary(); return;
      }
      if (e.target.closest("#packAdd")) {
        const r = calcPack();
        for (let i = cart.length - 1; i >= 0; i--) if (["int", "gsm", "extra"].includes(cart[i].type)) cart.splice(i, 1);
        cart.push({ type: "int", id: pk.int, qty: 1 });
        if (pk.L) cart.push({ type: "gsm", id: PK.gsm[0].id, qty: pk.L });
        if (pk.M) cart.push({ type: "gsm", id: PK.gsm[1].id, qty: pk.M });
        r.ex.forEach((x) => cart.push({ type: "extra", id: x.id, qty: 1 }));
        saveCart(); saveCartCount();
        showAddedPack(e.target.closest("#packAdd"));
      }
    });
    $("#packBuilder").addEventListener("change", (e) => {
      const x = e.target.closest("[data-extra]"); if (!x) return;
      x.checked ? pk.extras.add(x.dataset.extra) : pk.extras.delete(x.dataset.extra);
      drawSummary();
    });
  }

  /* ======================================================================
     WINKELMANDJE — volledige pagina: links alles om toe te voegen,
     rechts het mandje (aantallen, opties, totaal, aanvraag versturen)
     ====================================================================== */
  const BK = { tab: null, q: "", sent: false, step: 1, shopOpen: false };
  const basket = $("#basket");
  const TERMS = [...SHOP.termijnen, 1];
  const termLabel = (t) => (t === 1 ? "In één keer" : `${t} maanden`);
  const verzVoor = (p) => {
    const V = CFG.verzekering;
    return V && ["smartphone", "refurbished", "smartwatch", "eenvoudig"].includes(p.cat) ? V : null;
  };
  // oude mandjes (vorige versie) omzetten
  for (let i = cart.length - 1; i >= 0; i--) {
    const c = cart[i];
    if (c.type === "pack" || ((!c.type || c.type === "toestel") && !P.some((p) => p.id === c.id))) cart.splice(i, 1);
    else if (!c.type) { c.type = "toestel"; c.qty = c.qty || 1; }
    if (c.type === "toestel" && typeof c.verz !== "string") c.verz = c.verz ? "maand" : "";
  }
  saveCart();

  const inBasket = (type, id) => cart.find((c) => c.type === type && c.id === id);
  const count = () => cart.filter((c) => c.type === "toestel" || c.type === "dienst").reduce((s, c) => s + (c.qty || 1), 0) + (cart.some((c) => ["int", "gsm", "extra"].includes(c.type)) ? 1 : 0);
  function saveCartCount() { $("#cartCount").textContent = count() || ""; }

  function addToestel(p, opts = {}) {
    const term = opts.term ?? defTerm(p);
    const k = opts.k ?? 0;
    const bestaand = cart.find((c) => c.type === "toestel" && c.id === p.id && (c.k ?? 0) === k && c.termijn === term && (c.verz || "") === (opts.verz || "") && (c.opslag || "") === (opts.opslag || ""));
    if (bestaand) bestaand.qty += 1;
    else cart.push({ type: "toestel", id: p.id, qty: 1, k, termijn: term, verz: opts.verz || "", opslag: opts.opslag || "" });
    saveCart(); saveCartCount();
    return bestaand || cart[cart.length - 1];
  }
  function toestelInfo(c) {
    const p = P.find((x) => x.id === c.id); if (!p) return null;
    const kl = (p.kleuren || [])[c.k || 0];
    const pv = prijsVan(p, c.opslag || (p.opslag || "").split("/")[0].trim());
    const m = c.termijn === 1 ? 0 : Math.round(monthly(pv.prijs, c.termijn) * 100) / 100;
    const V = verzVoor(p);
    return { p, kl, m, pr: pv.prijs, mk: pv.markt, verzM: V && c.verz === "maand" ? V.maand : 0, verzE: V && c.verz === "eenmalig" ? V.eenmalig : 0, foto: kl?.fotos?.[0] || p.foto };
  }
  function telecom() {
    if (!PK) return null;
    const int = cart.find((c) => c.type === "int");
    const nL = cart.filter((c) => c.type === "gsm" && c.id === PK.gsm[0].id).reduce((s, c) => s + c.qty, 0);
    const nM = cart.filter((c) => c.type === "gsm" && c.id === PK.gsm[1].id).reduce((s, c) => s + c.qty, 0);
    const ex = cart.filter((c) => c.type === "extra").map((c) => PK.extras.find((x) => x.id === c.id)).filter(Boolean)
      .filter((x) => !x.enkelBij || (int && x.enkelBij.includes(int.id)));
    if (!int && !nL && !nM && !ex.length) return null;
    const exSum = ex.reduce((s, x) => s + x.prijs, 0);
    if (int) {
      const r = packPrijs(int.id, nL, nM);
      return { int: r.it, nL, nM, ex, maand: Math.round((r.prijs + exSum) * 100) / 100, daarna: r.daarna != null ? Math.round((r.daarna + exSum) * 100) / 100 : null, warn: nL + nM === 0 ? "Een Love-pack bevat minstens 1 gsm-abonnement. Voeg er hieronder een toe." : "" };
    }
    const n = nL + nM, k = n >= 2 ? PK.tweedeGsmKorting : 0;
    return { int: null, nL, nM, ex, maand: Math.round((PK.gsm[0].prijs * nL + PK.gsm[1].prijs * nM - k + exSum) * 100) / 100, daarna: null, warn: "Deze gsm-prijzen gelden samen met internet. Kies ook een internetabonnement." };
  }

  // Sim-actie (eigenaar 19/12/2026): elke 3de sim 6 maanden gratis (3de, 6de, 9de…).
  // De goedkoopste sims worden gratis. Enkel zichtbaar in het mandje.
  const SIM_MAANDEN = 6;
  function simActie() {
    const prijzen = [];
    const t = telecom();
    if (t && PK) { for (let i = 0; i < t.nL; i++) prijzen.push(PK.gsm[0].prijs); for (let i = 0; i < t.nM; i++) prijzen.push(PK.gsm[1].prijs); }
    cart.forEach((c) => { if (c.type !== "dienst") return; const d = dienstVan(c.id); if (d && d.cat.id === "mobiel" && d.eenheid === "mnd") prijzen.push(d.prijs); });
    const n = prijzen.length, gratis = Math.floor(n / 3);
    const korting = Math.round(prijzen.sort((a, b) => a - b).slice(0, gratis).reduce((s, p) => s + p, 0) * 100) / 100;
    return { n, gratis, korting, nogNodig: n > 0 && n % 3 === 2 };
  }

  /* ---------- linkerkant: catalogus ---------- */
  function catalogTabs() {
    const tabs = [{ id: "telecom", titel: "Internet & gsm", icoon: "wifi" }, ...CATS.filter((c) => P.some((p) => p.cat === c.id))];
    $("#bkTabs").innerHTML = tabs.map((t) => `<button type="button" data-tab="${t.id}" aria-pressed="${!BK.q && BK.tab === t.id}">${icon(t.icoon)}${esc(t.titel)}</button>`).join("");
  }
  function telecomRows() {
    const int = cart.find((c) => c.type === "int");
    const intRows = PK.internet.map((it) => {
      const sel = int && int.id === it.id;
      return `<div class="bk-row ${sel ? "in" : ""}">
        <span class="bk-thumb ico">${icon("wifi")}</span>
        <span class="bk-info"><b>${esc(it.naam)}${it.topdeal ? ' <em class="bk-tag">Topdeal</em>' : ""}</b><small>${esc(it.snelheid)} · ${esc(it.promo)} · gratis opstart</small></span>
        <span class="bk-price">${eur(it.prijs, 2)}<small>/mnd</small></span>
        <button type="button" class="bk-add ${sel ? "on" : ""}" data-add-int="${it.id}">${sel ? icon("check") + "Gekozen" : icon("plus") + "Kies"}</button>
      </div>`;
    }).join("");
    const gsmRows = PK.gsm.map((g) => {
      const c = inBasket("gsm", g.id);
      return `<div class="bk-row ${c ? "in" : ""}">
        <span class="bk-thumb ico">${icon("phone")}</span>
        <span class="bk-info"><b>${esc(g.naam)}</b><small>${esc(g.details)}</small></span>
        <span class="bk-price">+${eur(g.prijs, 2)}<small>/mnd</small></span>
        ${c ? `<span class="bk-qty"><button type="button" data-gsm="${g.id}" data-d="-1" aria-label="Minder">−</button><b>${c.qty}</b><button type="button" data-gsm="${g.id}" data-d="1" aria-label="Meer">+</button></span>`
            : `<button type="button" class="bk-add" data-gsm="${g.id}" data-d="1">${icon("plus")}Toevoegen</button>`}
      </div>`;
    }).join("");
    const exRows = PK.extras.map((x) => {
      const c = inBasket("extra", x.id);
      const kan = !x.enkelBij || (int && x.enkelBij.includes(int.id));
      return `<div class="bk-row ${c ? "in" : ""} ${kan ? "" : "dim"}">
        <span class="bk-thumb ico">${icon(x.icoon || "plus")}</span>
        <span class="bk-info"><b>${esc(x.naam)}</b><small>${esc(x.uitleg)}${kan ? "" : " (enkel bij Livebox Up of Giga)"}</small></span>
        <span class="bk-price">${x.prijs > 0 ? "+" + eur(x.prijs) : x.prijs < 0 ? "−" + eur(-x.prijs, 2) : "€0"}<small>/mnd</small></span>
        <button type="button" class="bk-add ${c ? "on" : ""}" data-extra="${x.id}" ${kan ? "" : "disabled"}>${c ? icon("check") + "Erbij" : icon("plus") + "Erbij"}</button>
      </div>`;
    }).join("");
    return `<h4 class="bk-h">Internet <small>kies er één</small></h4>${intRows}
      <h4 class="bk-h">Gsm-abonnementen <small>tot ${PK.maxGsm} per pack · elke 3de sim ${SIM_MAANDEN} maanden gratis</small></h4>${gsmRows}
      <h4 class="bk-h">Extra's <small>helemaal optioneel</small></h4>${exRows}
      <p class="fineprint">${esc(PK.geldig)}. Prijzen per maand, alle kortingen al afgetrokken.</p>`;
  }
  function productRow(p) {
    const n = cart.filter((c) => c.type === "toestel" && c.id === p.id).reduce((s, c) => s + c.qty, 0);
    return `<div class="bk-row ${n ? "in" : ""}">
      <button type="button" class="bk-thumb" data-opts="${p.id}" aria-label="Bekijk ${esc(p.naam)}">${p.foto ? thumbImg(p.foto) : icon(catIcon(p.cat))}</button>
      <span class="bk-info"><b>${esc(p.merk)} ${esc(p.naam)}</b><small>${esc(catTitle(p.cat))}${p.opslag ? " · " + esc(p.opslag) : ""}${p.kleuren?.length > 1 ? ` · ${p.kleuren.length} kleuren` : ""}</small>
        <button type="button" class="bk-link" data-opts="${p.id}">Kleur, opslag &amp; specificaties</button></span>
      <span class="bk-price">${eur(monthly(p.prijs, shop.term), 2)}<small>/mnd</small><s>${eur(p.marktprijs, 2)}</s></span>
      <button type="button" class="bk-add ${n ? "on" : ""}" data-add="${p.id}">${n ? icon("check") + `In mandje (${n})` : icon("plus") + "Toevoegen"}</button>
    </div>`;
  }
  function renderCatalog() {
    catalogTabs();
    const q = BK.q.trim().toLowerCase();
    const list = $("#bkList");
    if (q) {
      const ps = P.filter((p) => `${p.merk} ${p.naam} ${catTitle(p.cat)}`.toLowerCase().includes(q));
      const tel = PK && /internet|wifi|livebox|gsm|sim|mobile|abonnement|netflix|disney|versterker/.test(q);
      list.innerHTML = (tel ? `<h4 class="bk-h">Internet &amp; gsm</h4>` + `<button type="button" class="bk-more" data-tab="telecom">Bekijk alle internet- en gsm-abonnementen ${icon("arrow")}</button>` : "") +
        (ps.length ? `<h4 class="bk-h">${ps.length} toestel${ps.length > 1 ? "len" : ""} gevonden</h4>` + ps.map(productRow).join("") : (tel ? "" : `<div class="no-results">Niets gevonden voor “${esc(BK.q)}”. <button type="button" class="bk-link" data-aanvraag="${esc(BK.q)}">Vraag dit toestel aan</button></div>`));
      return;
    }
    if (BK.tab === "telecom") { list.innerHTML = telecomRows(); return; }
    const ps = P.filter((p) => p.cat === BK.tab).sort((a, b) => (b.foto ? 1 : 0) - (a.foto ? 1 : 0) || (b.populair ? 1 : 0) - (a.populair ? 1 : 0) || b.prijs - a.prijs);
    list.innerHTML = `<h4 class="bk-h">${esc(catTitle(BK.tab))} <small>${ps.length} producten</small></h4>` + ps.map(productRow).join("");
  }

  /* ---------- het mandje: duidelijke kaarten + overzicht ---------- */
  // welkomstkorting: één keer per aanvraag, op het eerste toestel uit de actie, enkel samen met een abonnement
  function welkomStatus() {
    if (!WK) return { idx: -1, ok: false };
    const idx = cart.findIndex((c) => c.type === "toestel" && welkomProduct(P.find((p) => p.id === c.id) || {}));
    const t = telecom();
    return { idx, ok: idx > -1 && !!t && (t.int || t.nL + t.nM > 0) };
  }
  function lijnBedragen(c, i, W) {
    const x = toestelInfo(c); if (!x) return null;
    const korting = W.ok && W.idx === i ? Math.min(WK.korting, x.pr) : 0;
    const totaal = Math.round((x.pr * c.qty - korting) * 100) / 100;
    const maand = c.termijn === 1 ? 0 : Math.round(monthly(totaal, c.termijn) * 100) / 100;
    const voordeel = Math.max(0, (x.mk - x.pr) * c.qty) + korting;
    return { ...x, korting, totaal, maand, voordeel };
  }
  function termOptie(prijs, tm, qty, korting = 0) {
    const tot = prijs * qty - korting;
    return tm === 1 ? `In één keer · ${eur(tot, 2)}` : `${tm} maanden · ${eur(monthly(tot, tm), 2)}/mnd`;
  }

  function renderBasket() {
    const box = $("#bkCart"), foot = $("#bkFoot");
    saveCartCount();
    const n = count();
    $("#bkCount").textContent = n ? `(${n})` : "";
    basket.classList.toggle("is-empty", !n);
    $("#bkShopWrap").classList.toggle("open", !n || BK.shopOpen);
    $("#bkAddToggle").hidden = !n;
    $("#bkAddToggle").setAttribute("aria-expanded", String(!!BK.shopOpen));
    $$(".bk-step").forEach((s) => s.classList.toggle("on", +s.dataset.step <= (BK.sent ? 3 : BK.step)));
    if (BK.sent) { $("#bkJump").hidden = true; return; }
    const t = telecom();
    const W = welkomStatus();
    const toestellen = cart.map((c, i) => [c, i]).filter(([c]) => c.type === "toestel");
    const dienstLijnen = cart.map((c, i) => [c, i, dienstVan(c.id)]).filter(([c, , d]) => c.type === "dienst" && d);
    if (!t && !toestellen.length && !dienstLijnen.length) {
      box.innerHTML = `<div class="bk-empty">${icon("bag")}<b>Uw mandje is nog leeg</b><span>Kies hieronder een toestel of stel uw internet- en gsm-pakket samen.</span></div>`;
      foot.innerHTML = `<div class="bks"><h3 class="bks-title">Hulp nodig bij uw keuze?</h3><p class="muted small">Een adviseur denkt gratis met u mee en zoekt de voordeligste combinatie.</p>
        <a class="btn btn-primary full" href="#afspraak" data-bk-close>Plan een gratis gesprek <span class="arrow">${icon("arrow")}</span></a>
        <button type="button" class="bks-alt" data-callback>${icon("phone")} Bel mij gratis terug</button></div>`;
      $("#bkJump").hidden = true; return;
    }
    let html = "";
    if (t) {
      html += `<article class="bki tel">
        <div class="bki-top"><span class="bk-thumb ico">${icon("wifi")}</span>
          <div class="bki-info"><b>${t.int ? "Love-pack " + esc(t.int.naam) : "Gsm-abonnementen"}</b>
            <ul class="bki-list">${[t.int ? `Internet ${esc(t.int.snelheid)}` : "", t.nL ? `${t.nL}× ${esc(PK.gsm[0].naam)}` : "", t.nM ? `${t.nM}× ${esc(PK.gsm[1].naam)}` : "", ...t.ex.map((x) => esc(x.naam))].filter(Boolean).map((s) => `<li>${s}</li>`).join("")}</ul></div>
          <div class="bki-price"><strong>${eur(t.maand, 2)}<small>/mnd</small></strong><span>${t.daarna ? `daarna ${eur(t.daarna, 2)}/mnd` : "maandelijks"}</span></div></div>
        <p class="bki-note">${icon("check")} Gratis opstart · wij regelen de overstap</p>
        ${t.warn ? `<p class="bk-warn">${esc(t.warn)}</p>` : ""}
        <div class="bki-actions"><button type="button" class="bk-link" data-tab="telecom" data-open-shop>Pakket aanpassen</button><button type="button" class="bki-rm" data-rm-tel>${icon("x")} Verwijderen</button></div>
      </article>`;
    }
    html += toestellen.map(([c, i]) => {
      const x = lijnBedragen(c, i, W); if (!x) return "";
      const { p, kl } = x;
      const V = verzVoor(p);
      const variant = [c.opslag || (p.opslag || "").split("/")[0].trim(), kl?.naam].filter(Boolean).map(esc).join(" · ");
      const promo = WK && welkomProduct(p) ? (W.ok && W.idx === i
        ? `<p class="bki-promo ok">${icon("check")} <span><b>Welkomstkorting −${eur(x.korting)}</b> toegepast</span></p>`
        : `<div class="bki-promo">${icon("gift")}<span><b>Krijg ${eur(WK.korting)} korting op dit toestel</b> als u er een internet- of gsm-abonnement bij neemt.</span><button type="button" class="bk-link" data-tab="telecom" data-open-shop>Abonnement kiezen</button></div>`) : "";
      return `<article class="bki">
        <div class="bki-top"><span class="bk-thumb">${x.foto ? thumbImg(x.foto, "", false) : x.kl?.hex ? kleurToestel(x.kl.hex, " sm", p.naam) : icon(catIcon(p.cat))}</span>
          <div class="bki-info"><b>${esc(p.merk)} ${esc(p.naam)}</b>${variant ? `<span class="bki-var">${variant}</span>` : ""}
            ${x.voordeel >= 1 ? `<span class="bki-save">U bespaart ${eur(Math.round(x.voordeel))}</span>` : ""}</div>
          <div class="bki-price">${c.termijn === 1
            ? `<strong>${eur(x.totaal, 2)}</strong><span>in één keer</span>`
            : `<strong>${eur(x.maand, 2)}<small>/mnd</small></strong><span>${c.termijn} maanden · totaal ${eur(x.totaal, 2)}</span>`}</div></div>
        <div class="bki-opts">
          <div class="bki-field"><span>Aantal</span><span class="bk-qty"><button type="button" data-q="${i}" data-d="-1" aria-label="Eén minder">−</button><b>${c.qty}</b><button type="button" data-q="${i}" data-d="1" aria-label="Eén meer">+</button></span></div>
          ${p.kleuren?.length > 1 ? `<label class="bki-field"><span>Kleur</span><select class="select sm" data-kleur="${i}">${p.kleuren.map((k, j) => `<option value="${j}" ${j === (c.k || 0) ? "selected" : ""}>${esc(k.naam)}</option>`).join("")}</select></label>` : ""}
          <label class="bki-field grow"><span>Betaling</span><select class="select sm" data-term="${i}">${TERMS.map((tm) => `<option value="${tm}" ${tm === c.termijn ? "selected" : ""}>${termOptie(x.pr, tm, c.qty, x.korting)}</option>`).join("")}</select></label>
        </div>
        ${V ? `<div class="bki-verz"><div class="bki-verz-t"><b>${icon("shield")} ${esc(V.naam)}</b><small>${esc(V.uitleg || "")}</small></div>
          <div class="bki-chips" role="radiogroup" aria-label="${esc(V.naam)}">
            ${[["", "Geen"], ["maand", `${eur(V.maand, 2)} per maand`], ["eenmalig", `${eur(V.eenmalig)} eenmalig`]].map(([v, l]) => `<button type="button" role="radio" aria-checked="${(c.verz || "") === v}" data-verzset="${i}" data-v="${v}">${l}</button>`).join("")}
          </div></div>` : ""}
        ${promo}
        <div class="bki-actions"><button type="button" class="bk-link" data-opts="${p.id}">Productinfo</button><button type="button" class="bki-rm" data-rm="${i}">${icon("x")} Verwijderen</button></div>
      </article>`;
    }).join("");
    html += dienstLijnen.map(([c, i, d]) => `<article class="bki">
        <div class="bki-top"><span class="bk-thumb ico">${icon(d.cat.icoon || "check")}</span>
          <div class="bki-info"><b>${esc(d.naam)}</b><span class="bki-var">${esc(d.cat.titel)}${d.noot ? " · " + esc(d.noot) : ""}</span></div>
          <div class="bki-price">${dienstPrijsHTML(d, true)}</div></div>
        <p class="bki-note">${icon("check")} ${d.eenheid === "kwh" ? "Alles inbegrepen · wij regelen de overstap" : "Wij regelen de aansluiting en de overstap"}</p>
        <div class="bki-actions"><a class="bk-link" href="diensten.html#d-${esc(d.id)}" data-bk-close>Meer info</a><button type="button" class="bki-rm" data-rm="${i}">${icon("x")} Verwijderen</button></div>
      </article>`).join("");
    box.innerHTML = html;

    // ---------- overzicht ----------
    const regels = [];
    let maand = 0, once = 0, voordeel = 0;
    if (t) { regels.push([t.int ? "Love-pack " + t.int.naam : "Gsm-abonnementen", `${eur(t.maand, 2)}/mnd`]); maand += t.maand; }
    toestellen.forEach(([c, i]) => {
      const x = lijnBedragen(c, i, W); if (!x) return;
      regels.push([`${c.qty > 1 ? c.qty + "× " : ""}${x.p.merk} ${x.p.naam}`, c.termijn === 1 ? eur(x.totaal, 2) : `${eur(x.maand, 2)}/mnd`]);
      if (c.termijn === 1) once += x.totaal; else maand += x.maand;
      if (x.verzM) { regels.push([`Verzekering ${x.p.naam}`, `${eur(x.verzM * c.qty, 2)}/mnd`]); maand += x.verzM * c.qty; }
      if (x.verzE) { regels.push([`Verzekering ${x.p.naam}`, eur(x.verzE * c.qty, 2)]); once += x.verzE * c.qty; }
      voordeel += x.voordeel;
    });
    dienstLijnen.forEach(([c, , d]) => {
      regels.push([d.naam, dienstPrijsTekst(d)]);
      if (d.eenheid === "mnd") maand += d.prijs; else if (d.eenheid === "eenmalig") once += d.prijs;
      if (d.ipv && d.eenheid === "mnd") voordeel += (d.ipv - d.prijs) * 12;
    });
    const SA = simActie();
    let maandDaarna = 0;
    if (SA.gratis && SA.korting > 0) {
      regels.push([`Sim-actie: ${SA.gratis} sim${SA.gratis > 1 ? "s" : ""} ${SIM_MAANDEN} maanden gratis`, `−${eur(SA.korting, 2)}/mnd`]);
      maandDaarna = maand; maand = Math.max(0, maand - SA.korting);
      voordeel += SA.korting * SIM_MAANDEN;
    }
    const simTip = SA.nogNodig
      ? `<p class="bks-tip sim">${icon("gift")} <span><b>Sim-actie:</b> voeg nog 1 sim toe, die is ${SIM_MAANDEN} maanden gratis.</span></p>`
      : SA.gratis ? `<p class="bks-tip sim ok">${icon("check")} <span><b>Sim-actie toegepast:</b> elke 3de sim is ${SIM_MAANDEN} maanden gratis.</span></p>` : "";
    const welkomTip = WK && !W.ok && W.idx === -1 && t
      ? `<p class="bks-tip">${icon("gift")} <span>Nieuwe klant? U krijgt <b>${eur(WK.korting)} korting</b> op de ${esc((vindToestel(WK.producten[0]) || {}).naam || "actietoestel")} bij uw abonnement.</span></p>` : "";
    foot.innerHTML = `
      <div class="bks">
        <h3 class="bks-title">Overzicht</h3>
        <ul class="bks-lines">${regels.map(([a, b]) => `<li><span>${esc(a)}</span><b>${b}</b></li>`).join("")}</ul>
        <div class="bks-tot">
          ${maand || maandDaarna ? `<div class="big"><span>Per maand${maandDaarna ? ` <small>(eerste ${SIM_MAANDEN} maanden)</small>` : ""}</span><strong>${eur(maand, 2)}</strong></div>` : ""}
          ${maandDaarna ? `<div><span>Daarna per maand</span><strong>${eur(maandDaarna, 2)}</strong></div>` : ""}
          ${once ? `<div class="${maand ? "" : "big"}"><span>Eenmalig, bij levering</span><strong>${eur(once, 2)}</strong></div>` : ""}
          ${voordeel >= 1 ? `<div class="save"><span>Uw voordeel</span><strong>${eur(Math.round(voordeel))}</strong></div>` : ""}
        </div>
        ${simTip}${welkomTip}
        <ul class="bks-trust">
          <li>${icon("check")} U betaalt nu niets</li>
          <li>${icon("check")} Afbetalen zonder rente${SHOP.jkp ? "" : " (0% JKP)"}</li>
          <li>${icon("check")} Wij regelen de overstap voor u</li>
          <li>${icon("check")} Een adviseur belt u om alles te bevestigen</li>
        </ul>
        ${BK.step < 2 ? `<button type="button" class="btn btn-primary full bks-next" data-bk-step="2">Verder naar uw gegevens <span class="arrow">${icon("arrow")}</span></button>
        <button type="button" class="bks-alt" data-callback>${icon("phone")} Liever eerst even praten? Bel mij gratis terug</button>` : ""}
      </div>
      ${BK.step >= 2 ? stap2HTML() : ""}`;
    $("#bkJump").hidden = BK.step >= 2;
    $("#bkJump").innerHTML = `<span class="bkj-t"><small>${maand ? "Per maand" : "Totaal"}</small><b>${eur(maand || once, 2)}</b></span><span class="bkj-go">${BK.step < 2 ? "Verder" : "Gegevens"} ${icon("arrow")}</span>`;
  }


  /* ---------- stap 2: gegevens. Met klantaccount (js/account.js) als accounts actief zijn ---------- */
  function bewijsVelden() {
    return `<fieldset class="full bk-bewijs"><legend>Uw huidige contract <small>(één van beide is nodig)</small></legend>
        <div class="bk-keuze" role="radiogroup">
          <label><input type="radio" name="bewijs" value="factuur" checked> Ik upload mijn factuur</label>
          <label><input type="radio" name="bewijs" value="easyswitch"> Ik geef mijn klantnummer en Easy Switch-ID</label>
        </div>
        <div class="bk-b-factuur"><label class="f-drop" for="c-f">${icon("upload")}<b id="c-fn">Foto of PDF van uw laatste factuur</b><small>Klik om te kiezen · max. 5 MB</small>
          <input type="file" id="c-f" name="factuur" accept="image/*,.pdf" class="sr-only"></label></div>
        <div class="bk-b-es form-grid" hidden>
          <div class="field"><label for="c-k">Klantnummer bij uw huidige operator</label><input class="input" id="c-k" name="klantnummer"></div>
          <div class="field"><label for="c-x">Easy Switch-ID</label><input class="input" id="c-x" name="easyswitch" placeholder="bv. 12345678901"></div>
          <p class="fineprint full">Uw Easy Switch-ID staat op uw factuur van internet of tv. Daarmee regelen wij de overstap, ook de opzegging bij uw huidige operator.</p>
        </div>
      </fieldset>`;
  }
  function stap2HTML() {
    const A = window.AZ_AUTH;
    if (A && A.actief && !A.gebruiker()) {
      return `<div class="bks bk-gate"><h3 class="bks-title">Nog één stap: uw account</h3>
        <p class="muted small">Om uw aanvraag in te dienen, maakt u een gratis account aan met uw e-mailadres en een wachtwoord. Zo kunt u uw aanvragen later opvolgen.</p>
        <a class="btn btn-primary full" href="account.html?nieuw=1&terug=${encodeURIComponent(location.pathname.split("/").pop() || "index.html")}%23mandje">Account aanmaken <span class="arrow">${icon("arrow")}</span></a>
        <a class="btn btn-light full" href="account.html?terug=${encodeURIComponent(location.pathname.split("/").pop() || "index.html")}%23mandje">Ik heb al een account: inloggen</a>
        <p class="fineprint">Uw winkelmandje blijft bewaard.</p></div>`;
    }
    const ingelogd = A && A.actief && A.gebruiker();
    const pr = (ingelogd && A.profiel()) || {};
    const kop = ingelogd
      ? `<div class="full bk-wie"><b>${esc((pr.voornaam || "") + " " + (pr.naam || ""))}</b><span>${esc(A.gebruiker().email)} · ${esc(pr.gsm || "")}</span><span>${esc([pr.straat, [pr.postcode, pr.gemeente].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</span><a href="account.html" class="bk-link">Mijn account</a></div>`
      : `<div class="field"><label for="c-n">Naam *</label><input class="input" id="c-n" name="naam" required autocomplete="name"></div>
        <div class="field"><label for="c-g">GSM-nummer *</label><input class="input" id="c-g" name="gsm" type="tel" required autocomplete="tel" placeholder="04xx xx xx xx"></div>
        <div class="field full"><label for="c-e">E-mail *</label><input class="input" id="c-e" name="email" type="email" required autocomplete="email"></div>
        <div class="field full"><label for="c-a">Adres <small class="muted">(voor levering of installatie)</small></label><input class="input" id="c-a" name="adres" autocomplete="street-address"></div>`;
    return `<form id="cartForm" class="form-grid bk-form" novalidate>
        <h3 class="bks-title full">Uw gegevens <small>stap 2 van 3</small></h3>
        ${kop}
        ${bewijsVelden()}
        <div class="field full"><label for="c-m">Wanneer mogen we u bellen?</label><select class="select" id="c-m" name="belmoment"><option>Zo snel mogelijk</option><option>Voormiddag (9u – 12u)</option><option>Namiddag (12u – 17u)</option><option>Avond (17u – 20u)</option></select></div>
        <div class="field full"><label for="c-b">Hoe wilt u betalen? *</label><select class="select" id="c-b" name="betaalmethode" required>${(CFG.betaalmethodes || []).map((b) => `<option>${esc(b)}</option>`).join("")}</select></div>
        <label class="checkbox full"><input type="checkbox" name="akkoord" required> Ja, contacteer mij om deze aanvraag te bevestigen.</label>
        <button class="btn btn-primary full" type="submit" style="justify-content:space-between">Aanvraag gratis versturen <span class="arrow">${icon("arrow")}</span></button>
        <p class="fineprint full">Dit is een vrijblijvende aanvraag: u zit nergens aan vast tot u alles samen met uw adviseur bevestigt.</p>
      </form>`;
  }
  window.addEventListener("az-auth", () => { if (basket.classList.contains("open") && BK.step >= 2 && !BK.sent) renderBasket(); });
  function samenvatting() {
    const lijnen = [];
    const t = telecom();
    if (t) lijnen.push(`${t.int ? "Love-pack " + t.int.naam : "Gsm-abonnementen"}: ${[t.nL ? t.nL + "× " + PK.gsm[0].naam : "", t.nM ? t.nM + "× " + PK.gsm[1].naam : "", ...t.ex.map((x) => x.naam)].filter(Boolean).join(", ")} — ${eur(t.maand, 2)}/mnd${t.daarna ? ", daarna " + eur(t.daarna, 2) : ""}`);
    { const SA = simActie(); if (SA.gratis) lijnen.push(`Sim-actie: ${SA.gratis} sim(s) ${SIM_MAANDEN} maanden gratis (−€${SA.korting.toFixed(2)}/mnd)`); }
    const W = welkomStatus();
    cart.forEach((c, i) => {
      if (c.type !== "toestel") return;
      const x = lijnBedragen(c, i, W); if (!x) return;
      lijnen.push(`${c.qty}× ${x.p.merk} ${x.p.naam}${(c.opslag || (x.p.opslag || "").split("/")[0].trim()) ? " " + (c.opslag || x.p.opslag.split("/")[0].trim()) : ""}${x.kl ? " (" + x.kl.naam + ")" : ""} — ${c.termijn === 1 ? eur(x.totaal, 2) + " in één keer" : eur(x.maand, 2) + "/mnd × " + c.termijn}${x.korting ? " (welkomstkorting −" + eur(x.korting) + " verrekend)" : ""}${x.verzM ? " + verzekering " + eur(x.verzM, 2) + "/mnd" : ""}${x.verzE ? " + verzekering " + eur(x.verzE) + " eenmalig" : ""}`);
    });
    cart.forEach((c) => { if (c.type !== "dienst") return; const d = dienstVan(c.id); if (d) lijnen.push(`Dienst: ${d.cat.titel} — ${d.naam} — ${dienstPrijsTekst(d)}${d.noot ? " (" + d.noot + ")" : ""}`); });
    return lijnen;
  }

  function renderAll() { renderCatalog(); renderBasket(); }
  function openBasket(tab) {
    BK.sent = false; BK.step = 1; BK.shopOpen = false;
    BK.tab = tab || BK.tab || (cart.find((c) => c.type === "toestel") ? P.find((p) => p.id === cart.find((c) => c.type === "toestel").id)?.cat : "telecom") || "telecom";
    renderAll();
    basket.classList.add("open"); basket.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (location.hash !== "#mandje") history.pushState(null, "", "#mandje");
  }
  function closeBasket(fromPop) {
    if (!basket.classList.contains("open")) return;
    basket.classList.remove("open"); basket.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (!fromPop && location.hash === "#mandje") history.back();
  }
  window.AZ_openBasket = openBasket;
  addEventListener("popstate", () => { if (location.hash === "#mandje") openBasket(); else closeBasket(true); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && basket.classList.contains("open") && !$(".modal.open")) closeBasket(); });
  $("#cartBtn").addEventListener("click", () => openBasket());
  $("#bkJump").addEventListener("click", () => { if (BK.step < 2) { BK.step = 2; renderBasket(); } $(".bk-side").scrollIntoView({ behavior: "smooth" }); setTimeout(() => $("#c-n")?.focus({ preventScroll: true }), 450); });
  $("#bkAddToggle").addEventListener("click", () => { BK.shopOpen = !BK.shopOpen; renderBasket(); if (BK.shopOpen) $("#bkShopWrap").scrollIntoView({ behavior: "smooth", block: "start" }); });
  $$("[data-bk-close]").forEach((b) => b.addEventListener("click", () => closeBasket()));

  let bkT;
  $("#bkSearch").addEventListener("input", (e) => { clearTimeout(bkT); bkT = setTimeout(() => { BK.q = e.target.value; renderCatalog(); }, 150); });

  basket.addEventListener("click", (e) => {
    const g = (sel) => e.target.closest(sel);
    let b;
    if ((b = g("[data-tab]"))) {
      BK.tab = b.dataset.tab; BK.q = ""; $("#bkSearch").value = ""; renderCatalog(); $("#bkList").scrollTop = 0;
      if (b.hasAttribute("data-open-shop")) { BK.shopOpen = true; renderBasket(); $("#bkShopWrap").scrollIntoView({ behavior: "smooth", block: "start" }); }
      return;
    }
    if ((b = g("[data-bk-step]"))) { BK.step = +b.dataset.bkStep; renderBasket(); setTimeout(() => { $("#cartForm")?.scrollIntoView({ behavior: "smooth", block: "start" }); $("#c-n")?.focus({ preventScroll: true }); }, 60); return; }
    if ((b = g("[data-bk-close-go]"))) { closeBasket(true); if (!opPagina("vrienden")) { location.href = "index.html#vrienden"; return; } history.replaceState(null, "", "#vrienden"); $("#vrienden")?.scrollIntoView({ behavior: "smooth" }); e.preventDefault(); return; }
    if ((b = g("[data-verzset]"))) { cart[+b.dataset.verzset].verz = b.dataset.v; saveCart(); renderAll(); return; }
    if ((b = g("[data-add]"))) { const p = P.find((x) => x.id === b.dataset.add); addToestel(p); bump(); toast(leukToast(p.naam)); renderAll(); return; }
    if ((b = g("[data-opts]"))) { openProduct(b.dataset.opts); return; }
    if ((b = g("[data-add-int]"))) {
      const cur = cart.find((c) => c.type === "int");
      if (cur && cur.id === b.dataset.addInt) cart.splice(cart.indexOf(cur), 1);
      else if (cur) cur.id = b.dataset.addInt;
      else cart.push({ type: "int", id: b.dataset.addInt, qty: 1 });
      saveCart(); renderAll(); return;
    }
    if ((b = g("[data-gsm]"))) {
      const c = inBasket("gsm", b.dataset.gsm), d = +b.dataset.d;
      const tot = cart.filter((x) => x.type === "gsm").reduce((s, x) => s + x.qty, 0);
      if (d > 0 && tot >= PK.maxGsm) { toast(`Maximaal ${PK.maxGsm} gsm's per pack.`); return; }
      if (c) { c.qty += d; if (c.qty <= 0) cart.splice(cart.indexOf(c), 1); }
      else if (d > 0) cart.push({ type: "gsm", id: b.dataset.gsm, qty: 1 });
      saveCart(); renderAll(); return;
    }
    if ((b = g("[data-extra]")) && !b.disabled) {
      const c = inBasket("extra", b.dataset.extra);
      if (c) cart.splice(cart.indexOf(c), 1); else cart.push({ type: "extra", id: b.dataset.extra, qty: 1 });
      saveCart(); renderAll(); return;
    }
    if ((b = g("[data-q]"))) { const c = cart[+b.dataset.q]; c.qty += +b.dataset.d; if (c.qty <= 0) cart.splice(+b.dataset.q, 1); saveCart(); renderAll(); return; }
    if ((b = g("[data-rm]"))) { cart.splice(+b.dataset.rm, 1); saveCart(); renderAll(); return; }
    if ((b = g("[data-rm-tel]"))) { for (let i = cart.length - 1; i >= 0; i--) if (["int", "gsm", "extra"].includes(cart[i].type)) cart.splice(i, 1); saveCart(); renderAll(); return; }
  });
  basket.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.term) { cart[+t.dataset.term].termijn = +t.value; }
    else if (t.dataset.kleur) { cart[+t.dataset.kleur].k = +t.value; }
    else if (t.dataset.verz) { cart[+t.dataset.verz].verz = t.value; }
    else return;
    saveCart(); renderAll();
  });
  basket.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "bewijs") { const es = t.value === "easyswitch"; $(".bk-b-es", basket).hidden = !es; $(".bk-b-factuur", basket).hidden = es; }
    if (t.id === "c-f") { $("#c-fn").textContent = t.files[0] ? t.files[0].name : "Foto of PDF van uw laatste factuur"; t.closest(".f-drop").classList.toggle("ok", !!t.files[0]); }
  });
  basket.addEventListener("submit", async (e) => {
    if (e.target.id !== "cartForm") return;
    e.preventDefault();
    if (!validate(e.target)) return;
    const fd = new FormData(e.target), file = fd.get("factuur");
    const data = Object.fromEntries(fd); delete data.factuur;
    const heeftFactuur = file && file.size > 0;
    if (data.bewijs === "factuur" && !heeftFactuur) { toast("Upload uw factuur, of kies 'klantnummer en Easy Switch-ID'."); return; }
    if (data.bewijs === "easyswitch" && (!String(data.klantnummer || "").trim() || !String(data.easyswitch || "").trim())) { toast("Vul uw klantnummer én Easy Switch-ID in."); return; }
    if (heeftFactuur && file.size > 5 * 1024 * 1024) { toast("Uw bestand is groter dan 5 MB."); return; }
    const A = window.AZ_AUTH;
    if (A && A.actief && A.gebruiker()) {
      const pr = A.profiel() || {};
      Object.assign(data, { naam: `${pr.voornaam || ""} ${pr.naam || ""}`.trim(), email: A.gebruiker().email, gsm: pr.gsm || "", adres: [pr.straat, pr.postcode, pr.gemeente].filter(Boolean).join(" "),
        geboortedatum: pr.geboortedatum || "", klantaccount: A.gebruiker().uid, emailBevestigd: A.gebruiker().emailVerified ? "ja" : "nog niet" });
    }
    data.mandje = samenvatting();
    try {
      const r = await submitForm("Aanvraag winkelmandje", data, heeftFactuur ? file : undefined);
      if (A && A.actief && A.gebruiker()) { try { await A.bewaarAanvraag({ titel: "Aanvraag via het winkelmandje", mandje: data.mandje, bewijs: data.bewijs, klantnummer: data.klantnummer || "", easyswitch: data.easyswitch || "", factuurGeupload: !!heeftFactuur, belmoment: data.belmoment || "" }); } catch {} }
      cart.length = 0; saveCart(); BK.sent = true; BK.step = 3;
      $("#bkCart").innerHTML = successHTML("Aanvraag ontvangen!", `Bedankt${data.naam ? ", " + esc(String(data.naam).split(" ")[0]) : ""}! Een adviseur belt u ${esc(String(data.belmoment || "zo snel mogelijk").toLowerCase())} om alles te bevestigen. U betaalt nu niets.`, r.demo);
      $("#bkFoot").innerHTML = ACT.vriend && ACT.vriend.actief ? `<div class="bks vr-mini"><span class="aw-badge">${icon("team")} Vriendenactie</span><h3 class="bks-title">Ontvang ${eur(ACT.vriend.perVriend * ACT.vriend.doel)}</h3><p class="muted small">Breng ${ACT.vriend.doel} vrienden aan: ${eur(ACT.vriend.perVriend)} voor elke vriend die klant wordt. Zo maakt u uw abonnement makkelijk gratis.</p><a class="btn btn-primary full" href="#vrienden" data-bk-close-go>Vrienden aanbrengen <span class="arrow">${icon("arrow")}</span></a></div>` : ""; renderBasket(); renderCatalog();
    } catch { toast("Versturen mislukt. Probeer opnieuw."); }
  });
  if (location.hash === "#mandje") setTimeout(() => openBasket(), 300);

  /* ======================================================================
     DIENSTEN-PAGINA — zoals de grote operatoren: per categorie een foto,
     duidelijke prijzen, voordelen en een knop "Toevoegen" (naar het mandje)
     ====================================================================== */
  const dTabs = $("#dienstTabs"), dPanels = $("#dienstPanels");
  if (dTabs && dPanels && DS.categorieen.length) {
    const inMandje = (d) => {
      const a = d.actie || {};
      if (a.type === "dienst") return !!inBasket("dienst", d.id);
      if (a.type === "product") return cart.some((c) => c.type === "toestel" && c.id === a.id);
      if (a.type === "pack") return (!a.int || cart.some((c) => c.type === "int" && c.id === a.int)) && (a.extras || []).every((e) => inBasket("extra", e)) &&
        (!(a.L || a.M) || cart.some((c) => c.type === "gsm"));
      return false;
    };
    const isVanaf = (d) => d.actie?.type === "pack" && d.cat.diensten.find((x) => x.id === d.id).prijs == null;
    const kaart = (d) => {
      const aan = inMandje(d);
      // opbouw zoals de abonnementskaarten van orange.be: donkere kop, voordelen, grote prijs, knoppen
      return `<article class="card d-card${d.populair ? " pop" : ""}" id="d-${esc(d.id)}">
        <div class="d-top">
          <div class="d-chips"><span>${esc(d.cat.titel)}</span>${d.populair ? `<span class="d-promo">Meest gekozen</span>` : ""}</div>
          <div class="d-big">${esc(d.badge || d.naam)}</div>
          <div class="d-sub">${esc(d.naam)}</div>
        </div>
        <div class="d-body">
          <ul class="d-list">${(d.voordelen || []).map((v) => `<li>${icon("check")}${esc(v)}</li>`).join("")}</ul>
          <p class="d-txt">${esc(d.tekst)}</p>
          <div class="d-price">
            ${dienstPrijsHTML(d)}
            ${d.ipv && d.ipv > d.prijs ? `<s>i.p.v. ${d.eenheid === "kwh" ? cent(d.ipv) : eur(d.ipv, 2)}${d.eenheid === "mnd" ? "/mnd" : ""}</s>` : ""}
            ${d.noot ? `<em>${esc(d.noot)}</em>` : ""}
          </div>
          <button type="button" class="btn ${aan ? "btn-ok" : "btn-primary"} d-add" data-dadd="${esc(d.id)}">${aan ? icon("check") + "In uw winkelmandje" : "In winkelmandje"}</button>
          ${d.cat.id === "mobiel" ? `<a class="d-sec-btn" href="shop.html#shop/smartphone">Voeg een smartphone toe</a>` : ""}
          ${d.product ? `<button type="button" class="d-sec-btn" data-open="${esc(d.product.id)}">Bekijk foto's en specificaties</button>` : ""}
          <button type="button" class="d-det">Meer details</button>
        </div>
      </article>`;
    };
    const tekenDiensten = () => {
      const open = dTabs.querySelector('[aria-selected="true"]')?.dataset.tab || DS.categorieen[0].id;
      dTabs.innerHTML = DS.categorieen.map((c) => `<button type="button" role="tab" data-tab="${c.id}" aria-selected="${c.id === open}">${icon(c.icoon)}${esc(c.titel)}</button>`).join("");
      dPanels.innerHTML = DS.categorieen.map((c) => `<div class="dienst-panel" role="tabpanel" data-panel="${c.id}"${c.id === open ? "" : " hidden"}>
        <div class="d-intro">
          <img src="${esc(c.foto)}" alt="" loading="lazy" width="1200" height="750">
          <div class="d-intro-t"><h2 class="h3">${esc(c.kop)}</h2><p>${esc(c.tekst)}</p>
            <ul class="d-voor">${c.voordelen.map((v) => `<li>${icon("check")}${esc(v)}</li>`).join("")}</ul></div>
        </div>
        <div class="d-grid">${c.diensten.map((x) => dienstVan(x.id)).filter(Boolean).map(kaart).join("")}</div>
      </div>`).join("");
      const fine = document.getElementById("dienstFine"); if (fine) fine.textContent = DS.voorwaarden;
    };
    const tekenWaarom = () => {
      const w = document.getElementById("dienstWaarom");
      if (w) w.innerHTML = DS.waarom.map(([ic, t, x]) => `<div class="d-why"><span class="ico">${icon(ic)}</span><b>${esc(t)}</b><span>${esc(x)}</span></div>`).join("");
    };
    const kiesTab = (id) => {
      dTabs.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === id)));
      dPanels.querySelectorAll(".dienst-panel").forEach((p) => { p.hidden = p.dataset.panel !== id; });
    };
    tekenDiensten(); tekenWaarom();
    const hashTab = () => {
      const m = /^#(?:d-)?([a-z0-9-]+)$/.exec(location.hash); if (!m) return;
      const cat = DS.categorieen.find((c) => c.id === m[1] || c.diensten.some((x) => x.id === m[1])); if (!cat) return;
      kiesTab(cat.id);
      setTimeout(() => (document.getElementById("d-" + m[1]) || dTabs).scrollIntoView({ behavior: "smooth", block: "center" }), 80);
    };
    hashTab(); addEventListener("hashchange", hashTab);

    dTabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) kiesTab(b.dataset.tab); });
    dPanels.addEventListener("click", (e) => {
      const b = e.target.closest("[data-dadd]"); if (!b) return;
      const d = dienstVan(b.dataset.dadd); if (!d) return;
      const a = d.actie || {};
      if (a.type === "dienst") {
        const c = inBasket("dienst", d.id);
        if (c) { cart.splice(cart.indexOf(c), 1); toast(`${d.naam} uit uw mandje gehaald.`); }
        else { cart.push({ type: "dienst", id: d.id, qty: 1 }); toast(`${d.naam} toegevoegd aan uw mandje.`); }
      } else if (a.type === "product") {
        addToestel(d.product); toast(`${d.product.naam} toegevoegd aan uw mandje.`);
      } else if (a.type === "pack") {
        if (a.int) { const cur = cart.find((c) => c.type === "int"); if (cur) cur.id = a.int; else cart.push({ type: "int", id: a.int, qty: 1 }); }
        [["L", PK.gsm[0].id], ["M", PK.gsm[1].id]].forEach(([k, id]) => {
          const n = a[k] || 0; if (!n) return;
          const c = inBasket("gsm", id); if (c) c.qty = Math.max(c.qty, n); else cart.push({ type: "gsm", id, qty: n });
        });
        (a.extras || []).forEach((x) => { if (!inBasket("extra", x)) cart.push({ type: "extra", id: x, qty: 1 }); });
        toast(`${d.naam} toegevoegd aan uw mandje.`);
      }
      saveCart(); saveCartCount(); bump(); tekenDiensten();
    });
    // mandje gewijzigd (bv. iets verwijderd) → knoppen bijwerken
    addEventListener("popstate", () => setTimeout(tekenDiensten, 50));
    basket.addEventListener("click", () => setTimeout(tekenDiensten, 50));
  }


  /* ======================================================================
     "TOEGEVOEGD"-PANEEL — bevestiging zoals grote webshops:
     product vliegt naar het mandje, paneel met opties, verzekering en suggesties
     ====================================================================== */
  const added = $("#added"), addedScrim = $("#addedScrim"), cartBtn = $("#cartBtn");
  const MERKEN_TOESTEL = ["apple", "samsung", "google", "xiaomi", "honor", "motorola", "fairphone"];
  const SUG_CATS = { smartphone: ["opladen", "audio", "overig"], refurbished: ["opladen", "audio", "overig"], eenvoudig: ["opladen", "audio"], smartwatch: ["opladen", "audio"], audio: ["opladen", "speaker", "overig"], speaker: ["audio", "opladen"], opladen: ["audio", "overig", "speaker"], overig: ["opladen", "audio"],
    gaming: ["gaming", "tv", "audio"], tv: ["soundbar", "gaming"], soundbar: ["tv"], laptop: ["monitor", "audio", "opladen"], pc: ["monitor", "audio"],
    monitor: ["pc", "laptop"], tablet: ["audio", "opladen"] };
  function suggesties(p) {
    const cats = SUG_CATS[p.cat] || ["opladen", "audio"], merk = p.merk.toLowerCase();
    const pool = P.filter((x) => x.id !== p.id && x.foto && cats.includes(x.cat) &&
      (!MERKEN_TOESTEL.includes(x.merk.toLowerCase()) || x.merk.toLowerCase() === merk || !MERKEN_TOESTEL.includes(merk)))
      .sort((a, b) => ((b.merk.toLowerCase() === merk) - (a.merk.toLowerCase() === merk)) || cats.indexOf(a.cat) - cats.indexOf(b.cat) || (b.populair ? 1 : 0) - (a.populair ? 1 : 0) || a.prijs - b.prijs);
    const out = [], seen = new Set();
    pool.forEach((x) => { if (!seen.has(x.cat)) { seen.add(x.cat); out.push(x); } });
    pool.forEach((x) => { if (out.length < 3 && !out.includes(x)) out.push(x); });
    return out.slice(0, 3);
  }

  function bump() { cartBtn.classList.remove("bump"); void cartBtn.offsetWidth; cartBtn.classList.add("bump"); }
  function flyToCart(from) {
    const b = cartBtn.getBoundingClientRect();
    const a = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    if (reduce || !a || !a.width || !b.width) { bump(); return; }
    const isImg = from.tagName === "IMG";
    const f = isImg ? from.cloneNode(false) : document.createElement("div");
    f.className = "fly" + (isImg ? "" : " fly-dot"); f.removeAttribute("loading"); f.alt = "";
    const s = isImg ? Math.min(a.width, a.height, 220) : 46;
    const x0 = a.left + a.width / 2 - s / 2, y0 = a.top + a.height / 2 - s / 2;
    Object.assign(f.style, { left: x0 + "px", top: y0 + "px", width: s + "px", height: s + "px" });
    document.body.appendChild(f);
    const dx = b.left + b.width / 2 - (x0 + s / 2), dy = b.top + b.height / 2 - (y0 + s / 2);
    const anim = f.animate([
      { transform: "translate3d(0,0,0) scale(1)", opacity: 1 },
      { transform: `translate3d(${dx * 0.55}px, ${dy * 0.55 - 70}px, 0) scale(.55)`, opacity: 1, offset: 0.55 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(.12)`, opacity: 0.2 }
    ], { duration: 720, easing: "cubic-bezier(.55,0,.25,1)" });
    anim.onfinish = () => { f.remove(); bump(); };
  }

  const isOpenAdded = () => added.classList.contains("open");
  function openAdded() {
    added.classList.add("open"); addedScrim.classList.add("open"); added.setAttribute("aria-hidden", "false");
    setTimeout(() => $("[data-added-go]", added)?.focus({ preventScroll: true }), 60);
  }
  function closeAdded() {
    if (!isOpenAdded()) return;
    added.classList.remove("open"); addedScrim.classList.remove("open"); added.setAttribute("aria-hidden", "true");
  }

  const ACTIONS = () => `<div class="added-actions">
      <button type="button" class="btn btn-primary" data-added-go>Bekijk winkelmandje (${count()}) <span class="arrow">${icon("arrow")}</span></button>
      <button type="button" class="btn btn-ghost" data-added-close>Verder winkelen</button>
    </div>`;

  function renderAddedToestel() {
    const c = added._item, x = c && toestelInfo(c); if (!x) return;
    const p = x.p, V = verzVoor(p);
    const opslagen = p.opslag ? p.opslag.split("/").map((s) => s.trim()) : [];
    const kleuren = p.kleuren || [];
    const sug = suggesties(p);
    const sub = [x.kl?.naam, c.opslag || opslagen[0], termLabel(c.termijn)].filter(Boolean).map(esc).join(" · ");
    $("#addedBody").innerHTML = `
      <div class="added-item">
        <span class="added-thumb">${x.foto ? thumbImg(x.foto, "", false) : x.kl?.hex ? kleurToestel(x.kl.hex, " sm", p.naam) : icon(catIcon(p.cat))}</span>
        <div class="added-info"><b>${esc(p.merk)} ${esc(p.naam)}</b><small>${sub}</small>${c.qty > 1 ? `<small>Aantal in mandje: ${c.qty}</small>` : ""}</div>
        <span class="added-price">${c.termijn === 1 ? eur(x.pr, 2) : eur(x.m, 2) + "<small>/mnd</small>"}</span>
      </div>
      ${kleuren.length > 1 || opslagen.length > 1 ? `<div class="added-opts">
        ${kleuren.length > 1 ? `<div><span class="opt-label">Kleur: <b>${esc(x.kl?.naam || "")}</b></span><div class="opt-row">${kleuren.map((k, i) => `<button type="button" class="opt color" data-ak="${i}" aria-pressed="${i === (c.k || 0)}" title="${esc(k.naam)}" style="background:${esc(k.hex || "#888")}"></button>`).join("")}</div></div>` : ""}
        ${opslagen.length > 1 ? `<div><span class="opt-label">Opslag</span><div class="opt-row">${opslagen.map((o) => `<button type="button" class="opt sm" data-ao="${esc(o)}" aria-pressed="${(c.opslag || opslagen[0]) === o}">${esc(o)}</button>`).join("")}</div></div>` : ""}
      </div>` : ""}
      ${V ? `<div class="added-verz">
        <div class="added-verz-t">${icon("shield")}<div><b>${esc(V.naam)}</b><small>${esc(V.uitleg)}</small></div></div>
        <div class="opt-row"><button type="button" class="opt sm" data-av="" aria-pressed="${!c.verz}">Geen</button><button type="button" class="opt sm" data-av="maand" aria-pressed="${c.verz === "maand"}">${eur(V.maand, 2)}/mnd</button><button type="button" class="opt sm" data-av="eenmalig" aria-pressed="${c.verz === "eenmalig"}">${eur(V.eenmalig)} eenmalig</button></div>
      </div>` : ""}
      ${sug.length ? `<div class="added-sug"><span class="opt-label">Vaak samen gekozen</span>
        ${sug.map((s) => { const on = !!inBasket("toestel", s.id); return `<div class="added-s">
          <button type="button" class="added-thumb sm" data-as-open="${s.id}" aria-label="Bekijk ${esc(s.naam)}">${thumbImg(s.foto, "", false)}</button>
          <div class="added-info"><b>${esc(s.merk)} ${esc(s.naam)}</b><small><s>${eur(s.marktprijs, 2)}</s> ${eur(s.prijs, 2)}</small></div>
          <button type="button" class="added-plus${on ? " on" : ""}" data-as="${s.id}" aria-label="${on ? "In mandje" : "Voeg " + esc(s.naam) + " toe"}">${icon(on ? "check" : "plus")}</button>
        </div>`; }).join("")}
      </div>` : ""}
      ${ACTIONS()}`;
  }

  function showAdded(c, from) {
    added._item = c; added._mode = "toestel";
    if (from) flyToCart(from); else bump();
    renderAddedToestel(); openAdded();
  }

  function showAddedPack(from) {
    const t = telecom(); if (!t) return;
    added._mode = "pack"; added._item = null;
    if (from) flyToCart(from); else bump();
    const regels = [t.int && `${t.int.naam} · ${t.int.snelheid}`, t.nL && `${t.nL}× ${PK.gsm[0].naam}`, t.nM && `${t.nM}× ${PK.gsm[1].naam}`, ...t.ex.map((x) => x.naam)].filter(Boolean);
    $("#addedBody").innerHTML = `
      <div class="added-item">
        <span class="added-thumb">${icon("wifi")}</span>
        <div class="added-info"><b>Uw Love-pack</b>${regels.map((r) => `<small>${esc(r)}</small>`).join("")}</div>
        <span class="added-price">${eur(t.maand, 2)}<small>/mnd</small></span>
      </div>
      <p class="added-note">${icon("check")} Opstart altijd gratis${t.daarna != null ? ` · daarna ${eur(t.daarna, 2)}/mnd` : ""}</p>
      <button type="button" class="added-link" data-added-shop>${icon("phone")} Nieuwe gsm erbij? Bekijk de toestellen</button>
      ${ACTIONS()}`;
    openAdded();
  }

  added.addEventListener("click", (e) => {
    const g = (s) => e.target.closest(s); let b;
    if (g("[data-added-close]")) { closeAdded(); return; }
    if (g("[data-added-go]")) { closeAdded(); openBasket(added._mode === "pack" ? "telecom" : added._item && P.find((p) => p.id === added._item.id)?.cat); return; }
    if (g("[data-added-shop]")) { closeAdded(); if (opPagina("shop")) $("#shop").scrollIntoView({ behavior: "smooth" }); else location.href = "shop.html"; return; }
    if ((b = g("[data-as-open]"))) { closeAdded(); openProduct(b.dataset.asOpen); return; }
    const c = added._item; if (!c) return;
    if ((b = g("[data-ak]"))) c.k = +b.dataset.ak;
    else if ((b = g("[data-ao]"))) c.opslag = b.dataset.ao === (P.find((p) => p.id === c.id).opslag || "").split("/")[0].trim() ? "" : b.dataset.ao;
    else if ((b = g("[data-av]"))) c.verz = b.dataset.av;
    else if ((b = g("[data-as]"))) {
      const s = P.find((p) => p.id === b.dataset.as);
      if (inBasket("toestel", s.id)) return;
      addToestel(s); flyToCart($(`[data-as-open="${s.id}"] img`, added));
    } else return;
    saveCart(); saveCartCount(); renderAddedToestel();
  });
  addedScrim.addEventListener("click", closeAdded);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpenAdded()) closeAdded(); });
  cartBtn.addEventListener("click", closeAdded);
  cartBtn.addEventListener("animationend", () => cartBtn.classList.remove("bump"));


  /* ======================================================================
     ACTIES & SNEL CONTACT — welkomstactie, terugbelverzoek, actie-popup,
     actiebalk op gsm. Alles komt uit CFG.acties (js/config.js).
     ====================================================================== */
  const actModal = $("#actModal"), amContent = $("#amContent");
  const actieProduct = WK ? vindToestel((WK.producten || [])[0]) : null;
  const actieInShop = !!(actieProduct && P.includes(actieProduct));
  const telNr = (CFG.telefoons || [])[0];

  // hero-banner
  if (WK && actieProduct) {
    const hp = $("#heroPromo");
    hp.innerHTML = `<span class="hp-ico">${icon("gift")}</span><span><b>Nieuwe klant?</b> ${esc(WK.titel)}${timerHTML(WK.einde, "mini")}</span><span class="hp-go">${icon("arrow")}</span>`;
    hp.hidden = false;
  }

  // actiesectie
  (function renderActies() {
    const wel = $("#actWelkom"), grid = $("#actGrid");
    if (WK && actieProduct) {
      const p = actieProduct, na = p.prijs - WK.korting, t = SHOP.termijnen.includes(24) ? 24 : SHOP.termijnen[0];
      wel.innerHTML = `<div class="aw-text">
          <span class="aw-badge">${icon("gift")} Welkomstactie</span>
          <h3 class="aw-title">${esc(WK.titel)}</h3>
          ${timerHTML(WK.einde)}
          <div class="aw-price">
            <div><small>Onze prijs</small><s>${eur(p.prijs, 2)}</s></div>
            <div class="aw-now"><small>Met welkomstkorting</small><b>${eur(na, 2)}</b><span>of ${eur(monthly(na, t), 2)}/mnd over ${t} maanden, 0% rente</span></div>
          </div>
          <div class="aw-cta">
            <button type="button" class="btn btn-primary" data-claim>Claim uw ${eur(WK.korting)} korting <span class="arrow">${icon("arrow")}</span></button>
            <button type="button" class="btn btn-ghost" data-callback>Bel mij gratis terug</button>
          </div>
          <p class="fineprint">${esc(WK.voorwaarden)}</p>
        </div>
        <div class="aw-visual${p.foto ? "" : " zonder"}" aria-hidden="true">
          ${p.foto ? `<img src="${esc(p.foto)}" alt="">` : `<span class="aw-op">${esc(p.naam)}<small>Beschikbaar op aanvraag</small></span>`}
          <span class="aw-medal">−${eur(WK.korting)}<small>korting</small></span>
        </div>`;
      wel.hidden = false;
    }
    const kaarten = [
      { ico: "shield", t: "Zelfde diensten, lagere prijs", d: "Voor alles wat u bij ons indient, zoeken we een goedkopere oplossing.", cta: "Bereken uw besparing", href: "#besparen" },
      { ico: "handshake", t: "Gratis overstapservice", d: "Wij zeggen uw oude contract op en regelen de hele overstap. U hoeft niets te doen.", cta: "Plan een gratis gesprek", href: "#afspraak" },
      { ico: "euro", t: "Afbetalen zonder rente", d: `Elk toestel in ${SHOP.termijnen.join(", ")} maanden, ${SHOP.jkp ? SHOP.jkp + "% JKP" : "0% JKP"}. U betaalt nu niets.`, cta: "Naar de shop", href: "#shop" },
      { ico: "phone", t: "Bel mij gratis terug", d: "Laat uw nummer achter en kies wanneer het u past. Een adviseur belt u, zonder verplichtingen.", cta: "Terugbelverzoek", cb: true },
    ];
    if (ACT.vriend && ACT.vriend.actief) kaarten.unshift({ ico: "team", t: `Breng ${ACT.vriend.doel} vrienden aan: ontvang ${eur(ACT.vriend.perVriend * ACT.vriend.doel)}`, d: `${eur(ACT.vriend.perVriend)} voor elke vriend die klant wordt. Zo maakt u uw eigen abonnement makkelijk gratis.`, cta: "Zo werkt het", href: "#vrienden", hot: true });
    if (true) { grid.remove(); return; } // bewust weg: te veel tekst
    grid.innerHTML = kaarten.map((k) => `<article class="act-card reveal${k.hot ? " hot" : ""}">
        <span class="act-ico">${icon(k.ico)}</span><h3>${esc(k.t)}</h3><p>${esc(k.d)}</p>
        ${k.cb ? `<button type="button" class="act-link" data-callback${k.vriend ? ' data-onderwerp="Vriend aanbrengen"' : ""}>${esc(k.cta)} ${icon("arrow")}</button>` : `<a class="act-link" href="${k.href}">${esc(k.cta)} ${icon("arrow")}</a>`}
      </article>`).join("");
    if (typeof watchReveal === "function") watchReveal(grid);
  })();

  // "claim": actietoestel in het mandje + meteen het abonnement kiezen
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-claim]") || !actieProduct) return;
    if (!actieInShop) { openAanvraag({ toestel: `${actieProduct.merk} ${actieProduct.naam}`, actie: true }); return; }
    if (!cart.some((c) => c.type === "toestel" && c.id === actieProduct.id)) addToestel(actieProduct);
    closeLayers(); bump();
    window.AZ_openBasket?.(cart.some((c) => ["int", "gsm"].includes(c.type)) ? undefined : "telecom");
    BK.shopOpen = !cart.some((c) => ["int", "gsm"].includes(c.type)); renderBasket();
    toast(cart.some((c) => ["int", "gsm"].includes(c.type)) ? `Welkomstkorting van ${eur(WK.korting)} toegepast` : `Kies nu uw abonnement: dan gaat er ${eur(WK.korting)} af`);
  });

  // terugbelverzoek
  function openCallback(onderwerp) {
    amContent.innerHTML = `<div class="am-body">
      <span class="am-ico">${icon("phone")}</span>
      <h2 class="h3" id="amTitle">${onderwerp === "Vriend aanbrengen" ? "Breng een vriend aan" : "Wij bellen u gratis terug"}</h2>
      <p class="muted">${onderwerp === "Vriend aanbrengen" ? "Laat uw gegevens en die van uw vriend achter. Wij nemen contact op." : "Laat uw nummer achter en kies wanneer het past. Vrijblijvend en zonder verplichtingen."}</p>
      <form id="cbForm" class="form-grid" novalidate>
        <div class="field"><label for="cb-n">Naam *</label><input class="input" id="cb-n" name="naam" required autocomplete="name"></div>
        <div class="field"><label for="cb-g">GSM-nummer *</label><input class="input" id="cb-g" name="gsm" type="tel" required autocomplete="tel" placeholder="04xx xx xx xx"></div>
        ${onderwerp === "Vriend aanbrengen" ? `<div class="field full"><label for="cb-v">Naam en gsm van uw vriend *</label><input class="input" id="cb-v" name="vriend" required></div>` : `<div class="field full"><label for="cb-o">Waarover wilt u praten?</label><select class="select" id="cb-o" name="onderwerp"><option>Besparen op internet, tv en gsm</option><option>Energie</option>${WK ? `<option>${esc(WK.titel)}</option>` : ""}<option>Een toestel uit de shop</option><option>Iets anders</option></select></div>`}
        <div class="field full"><label for="cb-m">Wanneer mogen we bellen?</label><select class="select" id="cb-m" name="belmoment"><option>Zo snel mogelijk</option><option>Voormiddag (9u – 12u)</option><option>Namiddag (12u – 17u)</option><option>Avond (17u – 20u)</option></select></div>
        <button class="btn btn-primary full" type="submit" style="justify-content:space-between">Bel mij terug <span class="arrow">${icon("arrow")}</span></button>
        ${telNr ? `<p class="fineprint full" style="margin:0">Liever zelf bellen? <a href="tel:${esc(telNr.nummer.replace(/\s/g, ""))}">${esc(telNr.nummer)}</a></p>` : ""}
      </form></div>`;
    openLayer(actModal);
    setTimeout(() => $("#cb-n")?.focus(), 80);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-callback]"); if (!b) return;
    e.preventDefault(); openCallback(b.dataset.onderwerp);
  });
  actModal.addEventListener("submit", async (e) => {
    if (e.target.id !== "cbForm") return;
    e.preventDefault();
    if (!validate(e.target)) return;
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const r = await submitForm(data.vriend ? "Vriend aanbrengen" : "Terugbelverzoek", data);
      amContent.innerHTML = `<div class="am-body">${successHTML("Gelukt!", `Bedankt${data.naam ? ", " + esc(data.naam.split(" ")[0]) : ""}. We bellen u ${esc((data.belmoment || "zo snel mogelijk").toLowerCase())}.`, r.demo)}
        ${ACT.vriend && ACT.vriend.actief ? `<a class="vr-strip" href="#vrienden" data-close-go>${icon("team")}<span><b>Tip:</b> breng ${ACT.vriend.doel} vrienden aan en ontvang ${eur(ACT.vriend.perVriend * ACT.vriend.doel)}</span>${icon("arrow")}</a>` : ""}</div>`;
      store.set("lead", 1);
    } catch { toast("Versturen mislukt. Probeer opnieuw."); }
  });

  // actie-popup: één keer per 3 dagen, bij verlaten van de pagina (desktop) of na een tijdje lezen (gsm)
  (function actiePopup() {
    return; // uitgeschakeld: geen pop-ups
    const last = store.get("popup", 0);
    if (store.get("lead", 0) || Date.now() - last < 3 * 864e5) return;
    let shown = false;
    const show = () => {
      if (shown || $(".modal.open") || $("#basket.open") || $(".added.open")) return;
      shown = true; store.set("popup", Date.now());
      amContent.innerHTML = `<div class="am-promo">
        <div class="amp-visual" aria-hidden="true"><span class="aw-medal">−${eur(WK.korting)}<small>korting</small></span></div>
        <div class="am-body">
          <span class="aw-badge">${icon("gift")} Welkomstactie</span>
          <h2 class="h3" id="amTitle">${esc(WK.titel)}</h2>
          ${timerHTML(WK.einde)}
          <p class="muted">${esc(WK.tekst)} Een adviseur zoekt gratis de voordeligste combinatie voor u.</p>
          <div class="amp-cta">
            <a href="#afspraak" class="btn btn-primary" data-close-go>Plan een gratis gesprek <span class="arrow">${icon("arrow")}</span></a>
            <button type="button" class="btn btn-ghost" data-callback>Bel mij terug</button>
          </div>
          <p class="fineprint" style="margin:0">${esc(WK.voorwaarden)}</p>
        </div></div>`;
      openLayer(actModal);
    };
    if (matchMedia("(pointer:fine)").matches) {
      document.addEventListener("mouseout", (e) => { if (!e.relatedTarget && e.clientY < 8 && scrollY > 400) show(); });
    }
    setTimeout(() => { if (scrollY > innerHeight * 1.2) show(); else addEventListener("scroll", function f() { if (scrollY > innerHeight * 1.2) { removeEventListener("scroll", f); setTimeout(show, 1500); } }, { passive: true }); }, 40000);
  })();
  actModal.addEventListener("click", (e) => { if (e.target.closest("[data-close-go]")) closeLayers(); });

  // actiebalk onderaan op gsm
  const mCta = $("#mCta");
  let mOn = false;
  const mUpd = () => { const on = scrollY > innerHeight * .8 && !$("#basket.open"); if (on !== mOn) { mOn = on; mCta.classList.toggle("show", on); document.body.classList.toggle("mcta-on", on); } };
  addEventListener("scroll", () => requestAnimationFrame(mUpd), { passive: true });
  mUpd();


  /* ======================================================================
     VRIENDENACTIE — €50 per vriend, €200 bij 4 vrienden (CFG.acties.vriend)
     ====================================================================== */
  (function vriendenactie() {
    const V = ACT.vriend;
    if (!V || !V.actief) return;
    const per = V.perVriend, doel = V.doel, max = per * doel;
    const sec = $("#vrienden"), box = $("#vrInner");
    if (!opPagina("vrienden")) return; // het blok staat enkel op de startpagina
    const gsmM = PK && PK.gsm.find((g) => /medium/i.test(g.naam)), gsmL = PK && PK.gsm.find((g) => /large/i.test(g.naam));
    const net = PK && PK.internet[0];
    const maanden = (bedrag, prijs) => Math.floor(bedrag / prijs);
    const site = location.origin && location.origin.startsWith("http") ? location.origin + location.pathname : "https://azconsulting.be/";
    const voornaam = (naam) => (String(naam || "").trim().split(/\s+/)[0] || "").normalize("NFKD").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 10);
    // De code heeft een betekenis: NAAM + 4 (vrienden) + GRATIS (je abonnement) — lees je ook als "Sara for gratis".
    const code = (naam) => `${voornaam(naam) || "JIJ"}${doel}GRATIS`;
    const codeHTML = (naam) => `<span class="vc-n">${esc(voornaam(naam) || "JOUWNAAM")}</span><span class="vc-4">${doel}</span><span class="vc-g">GRATIS</span>`;
    const deelTekst = (naam) => `Ik bespaar via AZ Consulting op mijn internet, gsm en energie (zelfde diensten, lagere prijs, zij regelen alles). Plan ook een gratis gesprek: ${site}#afspraak${naam ? ` en zeg dat u komt van ${String(naam).split(" ")[0]} (code ${code(naam)})` : ""}.`;

    $("#navVr").textContent = `Verdien ${eur(max)}`; $("#navVr").hidden = false;
    const hv = $("#heroVr");
    hv.innerHTML = `<span class="hp-ico">${icon("team")}</span><span><b>Breng ${doel} vrienden aan</b> en ontvang ${eur(max)}</span><span class="hp-go">${icon("arrow")}</span>`;
    hv.hidden = true; // rustiger: de vriendenactie staat al in het menu

    const equiv = (bedrag) => [
      gsmM && `<li><b>${maanden(bedrag, gsmM.prijs)} maanden</b> uw gsm-abonnement ${esc(gsmM.naam)}</li>`,
      gsmL && `<li><b>${maanden(bedrag, gsmL.prijs)} maanden</b> ${esc(gsmL.naam)}</li>`,
      net && `<li><b>${maanden(bedrag, net.prijs)} maanden</b> uw internet ${esc(net.naam)}</li>`,
    ].filter(Boolean).join("");

    box.innerHTML = `
      <div class="vr-hero reveal">
        <div class="vr-copy">
          <span class="aw-badge">${icon("team")} Vriendenactie</span>
          <h2 class="display h2 vr-title"><span class="serif">Breng ${doel} vrienden aan.</span> <span class="accent">Ontvang ${eur(max)}.</span></h2>
          <p class="lead">Wordt uw vriend klant, dan krijgt u <b>${eur(per)}</b>.</p>
          <div class="vr-meter" aria-label="${doel} vrienden is ${eur(max)}">
            ${Array.from({ length: doel }, (_, i) => `<div class="vr-slot"><span class="vr-av">${icon("user")}</span><b>+${eur(per)}</b><small>vriend ${i + 1}</small></div>`).join(`<span class="vr-plus">+</span>`)}
            <span class="vr-eq">=</span>
            <div class="vr-total"><small>u ontvangt</small><b>${eur(max)}</b></div>
          </div>
          <div class="vr-cta">
            <a href="#vrForm" class="btn btn-primary">Vrienden aanbrengen <span class="arrow">${icon("arrow")}</span></a>
            <a class="btn btn-ghost vr-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(deelTekst(""))}">${icon("wa")} Deel via WhatsApp</a>
          </div>
        </div>
      </div>

      <div class="vr-form-wrap reveal" id="vrForm">
        <form id="vrFormEl" class="vr-form" novalidate>
          <div class="vr-form-head"><h3>Breng uw vrienden aan</h3><span class="vr-live"><small>Uw beloning</small><b id="vrLive">${eur(0)}</b></span></div>
          <fieldset class="vr-fs"><legend>Uw gegevens</legend>
            <div class="form-grid">
              <div class="field"><label for="vr-n">Uw naam *</label><input class="input" id="vr-n" name="naam" required autocomplete="name"></div>
              <div class="field"><label for="vr-g">Uw gsm *</label><input class="input" id="vr-g" name="gsm" type="tel" required autocomplete="tel" placeholder="04xx xx xx xx"></div>
              <div class="field full"><label for="vr-e">Uw e-mail *</label><input class="input" id="vr-e" name="email" type="email" required autocomplete="email"></div>
            </div>
          </fieldset>
          <fieldset class="vr-fs"><legend>Uw vrienden <small>(minstens 1, max. ${doel} per keer)</small></legend>
            ${Array.from({ length: doel }, (_, i) => `<div class="vr-friend"><span class="vr-num">${i + 1}</span>
              <input class="input" name="vriend${i + 1}_naam" placeholder="Naam vriend ${i + 1}" aria-label="Naam vriend ${i + 1}" ${i === 0 ? "required" : ""}>
              <input class="input" name="vriend${i + 1}_gsm" type="tel" placeholder="Gsm vriend ${i + 1}" aria-label="Gsm vriend ${i + 1}" ${i === 0 ? "required" : ""}>
              <span class="vr-ok">+${eur(per)}</span></div>`).join("")}
          </fieldset>
          <label class="checkbox"><input type="checkbox" name="akkoord" required> Mijn vrienden weten ervan en zijn akkoord dat AZ Consulting hen contacteert.</label>
          <button class="btn btn-primary" type="submit" style="justify-content:space-between">Verstuur en verdien tot ${eur(max)} <span class="arrow">${icon("arrow")}</span></button>
        </form>
      </div>
      <p class="fineprint vr-fine">${esc(V.voorwaarden)}</p>`;
    sec.hidden = false;
    watchReveal(box);

    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-vr-n]");
      if (b) {
        $$("[data-vr-n]", box).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        const bedrag = per * +b.dataset.vrN;
        $("#vrBedrag").textContent = eur(bedrag); $("#vrEq").innerHTML = equiv(bedrag);
      }
      if (e.target.closest("#vrCopy")) {
        const t = deelTekst($("#vr-n").value);
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Bericht gekopieerd — plak het in WhatsApp, Messenger of sms"), () => toast("Kopiëren lukte niet"));
      }
    });
    const formEl = $("#vrFormEl");
    const upd = () => {
      const n = Array.from({ length: doel }, (_, i) => formEl[`vriend${i + 1}_naam`].value.trim() && formEl[`vriend${i + 1}_gsm`].value.trim()).filter(Boolean).length;
      $("#vrLive").textContent = eur(n * per);
      $$(".vr-friend", formEl).forEach((r, i) => r.classList.toggle("ok", !!(formEl[`vriend${i + 1}_naam`].value.trim() && formEl[`vriend${i + 1}_gsm`].value.trim())));
    };
    formEl.addEventListener("input", upd);
    // gouden ticket = gewoon een melding zodra de bezoeker zijn naam invult
    let ticketVoor = "";
    formEl.naam.addEventListener("change", () => {
      const v = voornaam(formEl.naam.value); if (!v || v === ticketVoor) return;
      ticketVoor = v; toast(`Uw gouden ticket: ${code(formEl.naam.value)}. Uw vriend noemt deze code bij ons.`);
    });
    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validate(formEl)) return;
      const data = Object.fromEntries(new FormData(formEl));
      const n = Array.from({ length: doel }, (_, i) => data[`vriend${i + 1}_naam`] && data[`vriend${i + 1}_gsm`]).filter(Boolean).length;
      data.code = code(data.naam); data.aantal_vrienden = n; data.mogelijke_beloning = eur(n * per);
      try {
        const r = await submitForm("Vrienden aanbrengen", data);
        store.set("lead", 1);
        formEl.outerHTML = `<div class="vr-form">${successHTML(`Top, ${esc(String(data.naam).split(" ")[0])}!`, `We contacteren uw ${n} ${n === 1 ? "vriend" : "vrienden"}. Wordt ${n === 1 ? "hij of zij" : "elk van hen"} klant, dan ontvangt u ${eur(per)} per vriend — tot ${eur(n * per)}.${n < doel ? ` Nog ${doel - n} ${doel - n === 1 ? "vriend" : "vrienden"} en u zit aan ${eur(max)}!` : ""} Uw gouden ticket: <b>${esc(data.code)}</b>`, r.demo)}</div>`;
        toast(`Uw gouden ticket: ${data.code}`);
      } catch { toast("Versturen mislukt. Probeer opnieuw."); }
    });
  })();

  /* ======================================================================
     AFTELTIMERS (echte einddatum uit config), TIPS PER SECTIE,
     BELONINGSKEUZE VRIENDENACTIE (€200 / €300 korting / AirPods Max)
     ====================================================================== */
  function timerHTML(einde, mini) {
    if (!einde || isNaN(Date.parse(einde)) || Date.now() > Date.parse(einde)) return "";
    // regel: nooit een actie langer dan 7 dagen aanbieden. Staat de einddatum verder, dan geen timer.
    if (Date.parse(einde) - Date.now() > 7 * 864e5 + 36e5) return "";
    const tot = new Date(einde).toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
    if (mini) return `<span class="tmr mini" data-einde="${esc(einde)}"></span>`;
    const b = (u, l) => `<span class="tmr-b"><b data-u="${u}">–</b><small>${l}</small></span>`;
    return `<div class="tmr" data-einde="${esc(einde)}" role="timer" aria-label="Actie loopt tot ${tot}">
      <span class="tmr-l">${icon("clock")} Nog</span>${b("d", "dagen")}${b("h", "uur")}${b("m", "min")}${b("s", "sec")}<span class="tmr-t">Actie loopt tot ${tot}</span></div>`;
  }
  let apmN = 0;
  function airpodsSVG(c) {
    const id = "apg" + (++apmN);
    return `<svg class="apm" viewBox="0 0 160 150" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>
      <path d="M30 84 C30 22 130 22 130 84" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>
      <path d="M30 84 C30 22 130 22 130 84" fill="none" stroke="url(#${id})" stroke-width="13" stroke-linecap="round"/>
      <path d="M40 74 C44 40 116 40 120 74" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="6" stroke-linecap="round" stroke-dasharray="1.5 3"/>
      <rect x="25" y="70" width="10" height="22" rx="4" fill="#d5d7db"/><rect x="125" y="70" width="10" height="22" rx="4" fill="#d5d7db"/>
      <rect x="10" y="84" width="42" height="58" rx="17" fill="${c}"/><rect x="10" y="84" width="42" height="58" rx="17" fill="url(#${id})"/>
      <rect x="108" y="84" width="42" height="58" rx="17" fill="${c}"/><rect x="108" y="84" width="42" height="58" rx="17" fill="url(#${id})"/>
      <rect x="47" y="90" width="9" height="46" rx="4.5" fill="${c}" opacity=".85"/><rect x="47" y="90" width="9" height="46" rx="4.5" fill="rgba(0,0,0,.3)"/>
      <rect x="104" y="90" width="9" height="46" rx="4.5" fill="${c}" opacity=".85"/><rect x="104" y="90" width="9" height="46" rx="4.5" fill="rgba(0,0,0,.3)"/>
      <circle cx="140" cy="94" r="3.2" fill="#d5d7db"/><rect x="18" y="92" width="10" height="4" rx="2" fill="rgba(255,255,255,.35)"/>
    </svg>`;
  }

  (function tikTimers() {
    const tick = () => {
      document.querySelectorAll("[data-einde]").forEach((el) => {
        const ms = Date.parse(el.dataset.einde) - Date.now();
        if (ms <= 0) { el.remove(); return; }
        const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sc = Math.floor(ms / 1e3) % 60;
        if (el.classList.contains("mini")) { el.textContent = `Nog ${d} d ${pad(h)} u ${pad(m)} min`; return; }
        const set = (u, v) => { const x = el.querySelector(`[data-u="${u}"]`); if (x && x.textContent !== String(v)) x.textContent = v; };
        set("d", d); set("h", pad(h)); set("m", pad(m)); set("s", pad(sc));
      });
    };
    tick(); setInterval(tick, 1000);
  })();

  (function tips() {
    const add = (sec, html, cls = "") => {
      const h = document.querySelector(`#${sec} .section-head`);
      if (!h || document.querySelector(`#${sec} .tip`)) return;
      h.insertAdjacentHTML("afterend", `<div class="tip ${cls}">${html}</div>`);
    };
    const T = (ico, txt, actie = "") => `<span class="tip-ico">${icon(ico)}</span><p>${txt}</p>${actie}`;
    const go = (href, cta, attr = "") => `<a class="tip-go" href="${href}" ${attr}>${cta} ${icon("arrow")}</a>`;
    // Rustig houden: alleen één korte aanrader bij de pakketten
    if (PK) {
      const top = PK.internet.find((i) => i.topdeal) || PK.internet[PK.internet.length - 1];
      add("pakketten", T("star", `<b>Onze aanrader: ${esc(top.naam)}.</b> De snelste én op termijn de goedkoopste.`, go("#pakketten", `Kies ${esc(top.naam)}`, `data-pick="[data-int='${esc(top.id)}']"`)), "groen");
    }
    document.addEventListener("click", (e) => { const a = e.target.closest("[data-pick]"); if (a) document.querySelector(a.dataset.pick)?.click(); });
  })();

  (function vriendBeloning() {
    const V = ACT.vriend; if (!V || !V.actief || !V.beloningen) return;
    const hero = document.querySelector("#vrInner .vr-hero"); if (!hero) return;
    hero.querySelector(".vr-title")?.insertAdjacentHTML("afterend", timerHTML(V.einde));
    const ap = V.beloningen.find((b) => b.id === "airpods");
    const st = { b: (V.beloningen[0] || {}).id, k: 0 };
    const box = document.createElement("div"); box.className = "vr-rewards"; hero.after(box);
    const vis = (b) => b.id === "airpods" ? airpodsSVG(ap.kleuren[st.k][1])
      : `<span class="vrr-big ${b.id}">${b.id === "korting" ? icon("phone") : icon("euro")}<b>${esc((b.titel.match(/€\s?\d+/) || [""])[0].replace(" ", ""))}</b></span>`;
    const draw = () => {
      const kies = V.beloningen.find((x) => x.id === st.b);
      box.innerHTML = `<div class="vrr-head"><span class="aw-badge">${icon("gift")} Uw beloning bij ${V.doel} vrienden</span>
          <h3>Kies zelf wat u krijgt</h3>
          <p class="muted">Geen loterij en geen kleine lettertjes: brengt u ${V.doel} vrienden aan die klant worden, dan kiest u uw beloning.</p></div>
        <div class="vrr-grid">${V.beloningen.map((b) => `<button type="button" class="vrr${st.b === b.id ? " on" : ""}" data-rew="${b.id}" aria-pressed="${st.b === b.id}">
            <span class="vrr-vis">${vis(b)}</span><b class="vrr-t">${esc(b.titel)}</b><small>${esc(b.tekst)}</small><i class="vrr-check">${icon("check")}</i></button>`).join("")}</div>
        ${st.b === "airpods" && ap ? `<div class="vrr-kleur"><span>Kleur: <b>${esc(ap.kleuren[st.k][0])}</b></span><div class="opt-row">${ap.kleuren.map(([n, h], i) => `<button type="button" class="opt color" data-apk="${i}" aria-pressed="${i === st.k}" title="${esc(n)}" aria-label="${esc(n)}" style="background:${h}"></button>`).join("")}</div></div>` : ""}
        <p class="vrr-keuze">${icon("check")} Uw keuze: <b>${esc(kies.titel)}${kies.id === "airpods" ? " in " + esc(ap.kleuren[st.k][0]) : ""}</b>. U kunt dit later nog wijzigen.</p>`;
      const f = document.querySelector("#vrFormEl");
      if (f) {
        let h = f.querySelector('[name="beloning"]');
        if (!h) { h = document.createElement("input"); h.type = "hidden"; h.name = "beloning"; f.append(h); }
        h.value = kies.titel + (kies.id === "airpods" ? ` (${ap.kleuren[st.k][0]})` : "");
      }
    };
    box.addEventListener("click", (e) => {
      const r = e.target.closest("[data-rew]"); if (r) { st.b = r.dataset.rew; draw(); return; }
      const k = e.target.closest("[data-apk]"); if (k) { st.k = +k.dataset.apk; draw(); }
    });
    draw();
  })();


  /* ======================================================================
     TOESTEL OP AANVRAAG — toestellen zonder professionele foto staan niet
     online, maar elk toestel kan aangevraagd worden (met alle kortingen).
     ====================================================================== */
  function openAanvraag(pre = {}) {
    const namen = [...new Set(AANVRAAG.filter((p) => ["smartphone", "refurbished", "eenvoudig", "smartwatch", "tablet", "laptop", "pc", "gaming", "audio"].includes(p.cat)).map((p) => `${p.merk} ${p.naam}`))];
    const actie = WK && actieProduct;
    amContent.innerHTML = `<div class="am-body">
      <span class="am-ico">${icon("phone")}</span>
      <h2 class="h3" id="amTitle">${pre.actie ? `Claim uw ${eur(WK.korting)} korting` : "Vraag uw toestel aan"}</h2>
      <p class="muted">${pre.actie ? `Vul uw gegevens in. Een adviseur bevestigt de ${esc(actieProduct.naam)}, kleur en opslag, en trekt de ${eur(WK.korting)} er meteen af.` : "Elk toestel kunt u bij ons aanvragen, aan dezelfde scherpe prijs en ook in afbetaling zonder rente. U betaalt nu niets."}</p>
      <form id="aqForm" class="form-grid" novalidate>
        <div class="field full"><label for="aq-t">Welk toestel? *</label><input class="input" id="aq-t" name="toestel" required list="aqLijst" value="${esc(pre.toestel || "")}" placeholder="bv. Apple iPhone 18 Pro Max"><datalist id="aqLijst">${namen.map((n) => `<option value="${esc(n)}">`).join("")}</datalist></div>
        <div class="field"><label for="aq-o">Opslag en kleur</label><input class="input" id="aq-o" name="opslag_kleur" placeholder="bv. 256 GB, zwart"></div>
        <div class="field"><label for="aq-b">Betalen</label><select class="select" id="aq-b" name="betaling">${SHOP.termijnen.map((t) => `<option${t === 24 ? " selected" : ""}>In ${t} maanden, 0% rente</option>`).join("")}<option>In één keer</option></select></div>
        <div class="field full"><label for="aq-a">Abonnement erbij?</label><select class="select" id="aq-a" name="abonnement">${actie ? `<option>Ja, met internet of gsm (welkomstkorting ${eur(WK.korting)})</option>` : `<option>Ja, met internet of gsm</option>`}<option>Nee, alleen het toestel</option><option>Ik ben al klant bij AZ Consulting</option></select></div>
        <div class="field"><label for="aq-n">Naam *</label><input class="input" id="aq-n" name="naam" required autocomplete="name"></div>
        <div class="field"><label for="aq-g">GSM-nummer *</label><input class="input" id="aq-g" name="gsm" type="tel" required autocomplete="tel" placeholder="04xx xx xx xx"></div>
        ${pre.actie ? `<input type="hidden" name="actie" value="${esc(WK.titel)}">` : ""}
        <button class="btn btn-primary full" type="submit" style="justify-content:space-between">${pre.actie ? "Claim mijn korting" : "Toestel aanvragen"} <span class="arrow">${icon("arrow")}</span></button>
        <p class="fineprint full" style="margin:0">Vrijblijvend: een adviseur belt u binnen 1 werkdag met prijs en levertermijn.</p>
      </form></div>`;
    openLayer(actModal);
    setTimeout(() => $(pre.toestel ? "#aq-o" : "#aq-t")?.focus(), 80);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aanvraag]"); if (!b) return;
    e.preventDefault(); openAanvraag({ toestel: b.dataset.aanvraag || "" });
  });
  actModal.addEventListener("submit", async (e) => {
    if (e.target.id !== "aqForm") return;
    e.preventDefault();
    if (!validate(e.target)) return;
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const r = await submitForm(data.actie ? "Welkomstactie claimen" : "Toestel aanvragen", data);
      amContent.innerHTML = `<div class="am-body">${successHTML("Aanvraag ontvangen!", `Bedankt${data.naam ? ", " + esc(data.naam.split(" ")[0]) : ""}. We bellen u binnen 1 werkdag over uw ${esc(data.toestel)}.`, r.demo)}</div>`;
      store.set("lead", 1);
    } catch { toast("Versturen mislukt. Probeer opnieuw."); }
  });

  // blok in de shop: "Elk toestel kunt u aanvragen"
  (function aanvraagBlok() {
    const perks = $("#shop .shop-perks"); if (!perks) return;
    const pop = ["apple-iphone-18-pro-max", "apple-iphone-17", "apple-iphone-air", "apple-iphone-duo", "google-pixel-11", "apple-macbook-air-13-m5", "apple-ipad-air-11-m4"]
      .map((id) => AANVRAAG.find((p) => p.id === id)).filter(Boolean);
    const el = document.createElement("div");
    el.className = "aq-blok reveal in";
    el.innerHTML = `<div class="aq-ico">${icon("phone")}</div>
      <div class="aq-txt">
        <span class="aq-eyebrow">Op aanvraag</span>
        <h3>Toestel niet gevonden? Wij bestellen het voor u.</h3>
        <p>Met dezelfde kortingen.</p>
      </div>
      <button type="button" class="btn btn-primary aq-btn" data-aanvraag="">Toestel aanvragen <span class="arrow">${icon("arrow")}</span></button>`;
    perks.after(el);
  })();


  /* ======================================================================
     LEUKE, EERLIJKE MELDINGEN
     Geïnspireerd op de toon van Mailchimp (geruststellend, met een knipoog)
     en Coolblue (maak voordeel concreet). Bewust GEEN nep-meldingen zoals
     "12 mensen bekijken dit" of verzonnen aankopen: dat is misleidend
     volgens de EU-regels over oneerlijke handelspraktijken.
     ====================================================================== */
  // jaarlijkse besparing omzetten in iets tastbaars (bedragen zijn ruwe schattingen, "±")
  function zoveel(jaar) {
    if (!(jaar >= 30)) return "";
    const opties = [
      [600, "plane", (n) => `een citytrip voor twee`],
      [300, "sun", (n) => `een weekendje aan zee`],
      [80, "car", (n) => `${n} volle tanks`],
      [12, "party", (n) => `${n} pizza's`],
    ];
    const [prijs, ico, tekst] = opties.find(([p]) => jaar >= p);
    const n = Math.floor(jaar / prijs);
    return `<p class="c2-fun">${icon(ico)}<span>Dat is ongeveer <b>${tekst(n)}</b> per jaar, gewoon door over te stappen. Niet slecht, toch?</span></p>`;
  }

  const TOASTS = [(n) => `Goeie keuze! ${n} zit in uw mandje.`, (n) => `${n} staat klaar in uw mandje. U betaalt nu nog niets.`, (n) => `Top! ${n} toegevoegd. Wij regelen de rest.`];
  let toastI = 0;
  function leukToast(naam) { return TOASTS[toastI++ % TOASTS.length](naam); }

  // kleine tipkaartjes die één keer per bezoek verschijnen als je bij een sectie komt
  (function nudges() {
    return; // uitgeschakeld: rustiger voor de klant
    const gezien = new Set(JSON.parse(sessionStorage.getItem("az_nudges") || "[]"));
    const MAX = 3; let getoond = gezien.size, bezig = false, wacht;
    const giga = window.AZ_PACKS?.internet?.find((i) => i.id === "livebox-giga");
    const V = ACT.vriend && ACT.vriend.actief ? ACT.vriend : null;
    const goedkoopsteGsm = Math.min(...(window.AZ_PACKS?.gsm || []).map((g) => g.prijs));
    const N = {
      besparen: { ico: "bolt", t: "Wist u dat?", d: "We vergelijken ook uw elektriciteit en gas. Vul gerust uw voorschot in, vaak zit daar het grootste voordeel.", knop: "Naar de vergelijker", href: "#calc" },
      pakketten: isFinite(goedkoopsteGsm) ? { ico: "team", t: "Het hele gezin erbij?", d: `Een extra gsm in uw pack kost al vanaf ${eur(goedkoopsteGsm)} per maand. Hoe meer gsm's, hoe meer u bespaart.`, knop: "Gsm's toevoegen", href: "#pakketten" } : null,
      shop: { ico: "calendar", t: "Rustig afbetalen", d: `Elk toestel in ${(SHOP.termijnen || []).join(", ").replace(/, (\d+)$/, " of $1")} maanden, zonder rente. U betaalt vandaag niets.`, knop: "Bel mij terug", callback: true },
      vrienden: V ? { ico: "team", t: `${V.doel} vrienden = ${eur(V.perVriend * V.doel)}`, d: giga ? `Dat is zo'n ${Math.floor(V.perVriend * V.doel / giga.prijs)} maanden gratis internet. Uw vrienden besparen ook, iedereen blij.` : "Uw vrienden besparen, u verdient. Iedereen blij.", knop: "Zo werkt het", href: "#vrienden" } : null,
      afspraak: { ico: "calendar", t: "Even sparren?", d: "Een gesprek is gratis en vrijblijvend. U zit nergens aan vast, beloofd.", knop: "Bel mij terug", callback: true },
    };
    const el = document.createElement("aside");
    el.className = "nudge"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
    const sluit = () => { el.classList.remove("show"); bezig = false; };
    function toon(id) {
      const n = N[id];
      if (!n || gezien.has(id) || getoond >= MAX || bezig || $(".modal.open") || $("#basket.open")) return;
      gezien.add(id); getoond++; bezig = true;
      sessionStorage.setItem("az_nudges", JSON.stringify([...gezien]));
      el.innerHTML = `<span class="ng-ico">${icon(n.ico)}</span>
        <div class="ng-txt"><b>${esc(n.t)}</b><p>${esc(n.d)}</p>
          <button type="button" class="ng-go"${n.href ? ` data-href="${n.href}"` : ""}${n.pick ? ` data-pick="${esc(n.pick)}"` : ""}${n.aanvraag ? ' data-aanvraag=""' : ""}${n.callback ? " data-callback" : ""}>${esc(n.knop)} ${icon("arrow")}</button></div>
        <button type="button" class="ng-x" aria-label="Sluiten">${icon("x")}</button>`;
      requestAnimationFrame(() => el.classList.add("show"));
      clearTimeout(wacht); wacht = setTimeout(sluit, 12000);
    }
    el.addEventListener("click", (e) => {
      if (e.target.closest(".ng-x")) return sluit();
      const go = e.target.closest(".ng-go"); if (!go) return;
      if (go.dataset.href) { const t = $(go.dataset.href); t && t.scrollIntoView({ behavior: "smooth", block: "start" }); }
      setTimeout(sluit, 50);
    });
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.id;
      setTimeout(() => { const r = en.target.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) toon(id); }, 2500);
    }), { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    Object.keys(N).forEach((id) => { const s = document.getElementById(id); if (s && N[id]) io.observe(s); });
  })();


  /* ======================================================================
     RUSTIGE ACHTERGRONDMUZIEK — zelf gegenereerd met de Web Audio API
     (geen muziekbestand, geen auteursrechten). Browsers laten geluid pas
     toe na een eerste klik; daarna start de muziek zacht. Met de knop
     linksonder zet u ze uit; die keuze wordt onthouden.
     ====================================================================== */
  (function muziek() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const KEY = "az_muziek";
    let ctx, master, timer, volgende = 0, akkoord = 0, aan = false;
    const ACC = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]]; // Cmaj7 – Am7 – Fmaj7 – G
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function bouw() {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1600; lp.Q.value = .3;
      const rev = ctx.createConvolver(), len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      rev.buffer = ir;
      const nat = ctx.createGain(); nat.gain.value = .55;
      lp.connect(master); lp.connect(rev); rev.connect(nat); nat.connect(master); master.connect(ctx.destination);
      master._in = lp;
    }
    function toon(m, t, duur, vol, type = "sine", aanzet = 2.5) {
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + aanzet); g.gain.setValueAtTime(vol, t + duur - 3); g.gain.linearRampToValueAtTime(0, t + duur);
      g.connect(master._in);
      [0, 4].forEach((cent) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = cent; o.connect(g); o.start(t); o.stop(t + duur + .1); });
    }
    function plan() {
      while (volgende < ctx.currentTime + 1) {
        const a = ACC[akkoord++ % ACC.length], t = volgende;
        a.forEach((m) => toon(m, t, 10, .045, "triangle"));
        toon(a[0] - 12, t, 10, .05);
        for (let i = 0; i < 3; i++) if (Math.random() < .75) toon(a[(Math.random() * 4) | 0] + 12, t + 1 + i * 2.5 + Math.random(), 4, .03, "sine", .05);
        volgende += 8;
      }
    }
    function start() {
      if (!ctx) bouw();
      ctx.resume(); aan = true; volgende = Math.max(volgende, ctx.currentTime + .1);
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(.5, ctx.currentTime + 4);
      clearInterval(timer); plan(); timer = setInterval(plan, 400); zet();
    }
    function stop() {
      aan = false; zet(); if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
      setTimeout(() => { if (!aan) { clearInterval(timer); ctx.suspend(); } }, 1100);
    }
    const knop = document.createElement("button");
    knop.type = "button"; knop.className = "muziek";
    knop.innerHTML = `<span class="mz-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mz-t"></span>`;
    document.body.appendChild(knop);
    function zet() { knop.classList.toggle("aan", aan); knop.setAttribute("aria-pressed", String(aan)); knop.setAttribute("aria-label", aan ? "Muziek uitzetten" : "Rustige muziek aanzetten"); knop.querySelector(".mz-t").textContent = aan ? "Muziek uit" : "Muziek aan"; }
    zet();
    knop.addEventListener("click", (e) => { e.stopPropagation(); if (aan) { stop(); localStorage.setItem(KEY, "uit"); } else { start(); localStorage.setItem(KEY, "aan"); } });
    const keuze = localStorage.getItem(KEY);
    if (keuze === "aan") {
      // eerder toestemming gegeven: start zacht bij de eerste klik (browsers vereisen een klik)
      const eerste = () => { ["pointerdown", "keydown"].forEach((ev) => removeEventListener(ev, eerste, true)); if (!aan && localStorage.getItem(KEY) === "aan") start(); };
      ["pointerdown", "keydown"].forEach((ev) => addEventListener(ev, eerste, true));
    } else if (!keuze) {
      // nog niets gekozen: vriendelijk toestemming vragen
      const vraag = document.createElement("div");
      vraag.className = "mz-vraag"; vraag.setAttribute("role", "dialog"); vraag.setAttribute("aria-label", "Muziek");
      vraag.innerHTML = `<span class="mz-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><p>Rustige muziek tijdens uw bezoek?</p><button type="button" class="mz-ja">Ja, graag</button><button type="button" class="mz-nee">Nee</button>`;
      document.body.appendChild(vraag); knop.hidden = true;
      setTimeout(() => vraag.classList.add("show"), 3000);
      vraag.addEventListener("click", (e) => {
        const ja = e.target.closest(".mz-ja"), nee = e.target.closest(".mz-nee"); if (!ja && !nee) return;
        localStorage.setItem(KEY, ja ? "aan" : "uit"); if (ja) start();
        vraag.classList.remove("show"); setTimeout(() => { vraag.remove(); knop.hidden = false; }, 400);
      });
    }
    document.addEventListener("visibilitychange", () => { if (!ctx || !aan) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  })();


  /* ======================================================================
     LIVESUPPORT — chatvenster. Veelgestelde vragen krijgen meteen een
     antwoord; elke andere vraag gaat (met naam en gsm) naar uw mailbox,
     met een WhatsApp-link om meteen te antwoorden. Eerlijk: we doen niet
     alsof er altijd iemand live typt.
     ====================================================================== */
  (function livesupport() {
    const wa = (CFG.telefoons || [])[0];
    const giga = window.AZ_PACKS?.internet?.find((i) => i.topdeal) || null;
    const V = ACT.vriend && ACT.vriend.actief ? ACT.vriend : null;
    const FAQ = [
      { k: ["bespar", "goedkoper", "hoeveel", "prijs"], v: "Hoeveel kan ik besparen?", a: "Dat hangt af van wat u nu betaalt. Vul uw huidige prijzen in bij Besparen, dan ziet u het meteen.", go: ["#besparen", "Naar de vergelijker"] },
      { k: ["factuur", "rekening", "upload"], v: "Hoe stuur ik mijn factuur?", a: "Neem een foto of PDF van uw factuur en stuur ze via de factuurcheck. We bellen u terug met uw besparing.", go: ["#factuur", "Factuur sturen"] },
      giga && { k: ["pakket", "internet", "livebox", "giga", "aanrad"], v: "Welk pakket raden jullie aan?", a: `De ${giga.naam}: de snelste en op termijn de goedkoopste.`, go: ["#pakketten", "Bekijk de pakketten"] },
      WK && { k: ["300", "korting", "iphone", "welkom"], v: `Hoe werkt de ${eur(WK.korting)} korting?`, a: `Word klant met een internet- of gsm-abonnement en u krijgt ${eur(WK.korting)} korting op de ${(actieProduct || {}).naam || "actietoestel"}.`, go: ["#acties", "Bekijk de actie"] },
      V && { k: ["vriend", "200", "verdien", "ticket", "code"], v: `Hoe werkt Verdien ${eur(V.perVriend * V.doel)}?`, a: `U krijgt ${eur(V.perVriend)} per vriend die klant wordt. Bij ${V.doel} vrienden kiest u ${eur(V.perVriend * V.doel)} cash, €300 korting of AirPods Max.`, go: ["#vrienden", "Vrienden aanbrengen"] },
      { k: ["toestel", "gsm kopen", "smartphone", "telefoon", "aanvra"], v: "Kan ik een toestel aanvragen?", a: "Ja, elk toestel. Ook als het niet in de shop staat, met dezelfde kortingen.", aanvraag: true },
      { k: ["afbetal", "termijn", "rente", "maanden"], v: "Kan ik afbetalen?", a: `Ja, in ${(SHOP.termijnen || []).join(", ").replace(/, (\d+)$/, " of $1")} maanden, zonder rente.` },
      { k: ["afspraak", "gesprek", "langs", "thuis", "online"], v: "Een afspraak maken", a: "Kies zelf een moment in onze agenda. Gratis, bij u thuis of online.", go: ["#afspraak", "Naar de agenda"] },
      { k: ["kost", "gratis", "betalen voor advies"], v: "Wat kost jullie advies?", a: "Niets. Ons advies is 100% gratis en vrijblijvend." },
      { k: ["overstap", "opzeg", "contract"], v: "Moet ik altijd overstappen?", a: "Nee. Wij bekijken eerst of een overstap nodig is, of dat wij u bij uw huidige provider een goedkoper tarief kunnen aanbieden. Stapt u over, dan zeggen wij uw oude contract op en regelen wij alles." },
    ].filter(Boolean);

    const KEY = "az_chat";
    let log = JSON.parse(sessionStorage.getItem(KEY) || "[]"), laatste = "";
    const knop = document.createElement("button");
    knop.type = "button"; knop.className = "ls-knop"; knop.setAttribute("aria-label", "Livesupport openen");
    knop.innerHTML = `${icon("chat")}<span>Livesupport</span>`;
    const paneel = document.createElement("section");
    paneel.className = "ls-paneel"; paneel.setAttribute("aria-label", "Livesupport"); paneel.hidden = true;
    paneel.innerHTML = `<header class="ls-head"><img src="assets/founder-3.jpg" alt=""><div><b>Livesupport</b><small><i></i>Stel uw vraag, we helpen u graag</small></div><button type="button" class="ls-x" aria-label="Sluiten">${icon("x")}</button></header>
      <div class="ls-log" id="lsLog" aria-live="polite"></div>
      <div class="ls-chips" id="lsChips"></div>
      <form class="ls-in" id="lsIn"><input class="input" name="q" placeholder="Typ uw vraag…" autocomplete="off" aria-label="Uw vraag"><button type="submit" aria-label="Versturen">${icon("arrow")}</button></form>`;
    document.body.append(knop, paneel);
    const L = $("#lsLog", paneel);
    const bewaar = () => sessionStorage.setItem(KEY, JSON.stringify(log.slice(-30)));
    const bubbel = (m) => `<div class="ls-m ${m.wie}">${m.html}</div>`;
    function zeg(wie, html, opslaan = true) { const m = { wie, html }; if (opslaan) { log.push(m); bewaar(); } L.insertAdjacentHTML("beforeend", bubbel(m)); L.scrollTop = L.scrollHeight; }
    function chips() { $("#lsChips", paneel).innerHTML = FAQ.slice(0, 5).map((f, i) => `<button type="button" data-faq="${i}">${esc(f.v)}</button>`).join(""); }
    const actie = (f) => f.go ? `<a href="${f.go[0]}" class="ls-go" data-ls-close>${esc(f.go[1])} ${icon("arrow")}</a>` : f.aanvraag ? `<button type="button" class="ls-go" data-aanvraag="" data-ls-close>Toestel aanvragen ${icon("arrow")}</button>` : "";
    function mens(vraag) {
      zeg("bot", `Die vraag geef ik graag door aan een adviseur. Laat uw naam en gsm achter, we antwoorden zo snel mogelijk.
        <form class="ls-form"><input class="input" name="naam" placeholder="Uw naam" required autocomplete="name"><input class="input" name="gsm" type="tel" placeholder="Uw gsm-nummer" required autocomplete="tel"><input type="hidden" name="vraag" value="${esc(vraag)}"><button type="submit" class="btn btn-primary btn-sm">Stuur naar een adviseur</button></form>
        ${wa ? `<a class="ls-wa" target="_blank" rel="noopener" href="https://wa.me/${wa.whatsapp}?text=${encodeURIComponent(vraag)}">${icon("wa")} Liever meteen via WhatsApp</a>` : ""}`, false);
    }
    function vraag(q) {
      q = q.trim(); if (!q) return;
      laatste = q; zeg("ik", esc(q));
      const n = q.toLowerCase();
      const f = FAQ.find((x) => x.k.some((w) => n.includes(w)));
      setTimeout(() => f ? zeg("bot", `${esc(f.a)}${actie(f)}<span class="ls-meer">Nog een vraag? Typ ze gerust.</span>`) : mens(q), 450);
    }
    function open() {
      paneel.hidden = false; knop.classList.add("open");
      // meteen een mail naar AZ Consulting: "livechat geopend" (1 keer per bezoek, zonder persoonsgegevens)
      if (!sessionStorage.getItem("az_chat_gemeld")) {
        sessionStorage.setItem("az_chat_gemeld", "1");
        submitForm("Livesupport geopend", { pagina: location.pathname + location.hash }).catch(() => sessionStorage.removeItem("az_chat_gemeld"));
      }
      if (!log.length) zeg("bot", "Hallo! Waarmee kunnen we u helpen? Kies een vraag of typ uw eigen vraag.");
      else if (!L.children.length) log.forEach((m) => L.insertAdjacentHTML("beforeend", bubbel(m)));
      chips(); L.scrollTop = L.scrollHeight;
      setTimeout(() => $("input[name=q]", paneel).focus(), 60);
    }
    const sluit = () => { paneel.hidden = true; knop.classList.remove("open"); };
    knop.addEventListener("click", () => paneel.hidden ? open() : sluit());
    paneel.addEventListener("click", (e) => {
      if (e.target.closest(".ls-x") || e.target.closest("[data-ls-close]")) { setTimeout(sluit, 30); return; }
      const c = e.target.closest("[data-faq]"); if (c) vraag(FAQ[+c.dataset.faq].v);
    });
    $("#lsIn", paneel).addEventListener("submit", (e) => { e.preventDefault(); const i = e.target.q; vraag(i.value); i.value = ""; });
    paneel.addEventListener("submit", async (e) => {
      if (!e.target.classList.contains("ls-form")) return;
      e.preventDefault();
      if (!validate(e.target)) return;
      const d = Object.fromEntries(new FormData(e.target));
      d.gesprek = log.map((m) => `${m.wie === "ik" ? "Bezoeker" : "Site"}: ${m.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`).join("\n");
      const btn = e.target.querySelector("button"); btn.disabled = true;
      try {
        await submitForm("Livesupport vraag", d);
        e.target.closest(".ls-m").innerHTML = `Bedankt${d.naam ? ", " + esc(d.naam.split(" ")[0]) : ""}! Uw vraag is doorgestuurd. Een adviseur neemt zo snel mogelijk contact op.`;
        store.set("lead", 1);
      } catch { btn.disabled = false; toast("Versturen mislukt. Probeer opnieuw of stuur ons een WhatsApp."); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !paneel.hidden) sluit(); });
  })();

})();
