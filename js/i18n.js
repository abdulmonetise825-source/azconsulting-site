/* ==========================================================================
   AZ Consulting — talen: Nederlands (standaard), Frans, Duits, Arabisch
   - De site is geschreven in het Nederlands. Voor FR/DE/AR vertaalt dit script
     elke zichtbare tekst met de woordenlijsten in js/i18n/*.js.
   - Getallen en prijzen blijven altijd juist: in de lijsten staat {n} voor elk getal.
   - Arabisch wordt van rechts naar links getoond.
   - Nieuwe tekst op de site? Voeg een regel toe in js/i18n/ (["nl", "fr", "de", "ar"]).
   ========================================================================== */
(function () {
  "use strict";
  var TALEN = [["nl", "NL", "Nederlands"], ["fr", "FR", "Français"], ["de", "DE", "Deutsch"], ["ar", "ع", "العربية"]];
  var BESTANDEN = ["ui", "home", "diensten", "shop", "vacature", "afspraak", "juridisch"];
  var VERSIE = "5";
  var q = new URLSearchParams(location.search).get("lang");
  var taal = (q || localStorage.getItem("az_taal") || "nl").toLowerCase();
  if (!TALEN.some(function (t) { return t[0] === taal; })) taal = "nl";
  if (q) try { localStorage.setItem("az_taal", taal); } catch (e) {}
  var html = document.documentElement;
  html.setAttribute("lang", taal === "nl" ? "nl-BE" : taal);
  if (taal === "ar") {
    html.setAttribute("dir", "rtl");
    var f = document.createElement("link"); f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap";
    document.head.appendChild(f);
  }
  window.AZ_TAAL = taal;
  window.AZ_LOCALE = { nl: "nl-BE", fr: "fr-BE", de: "de-BE", ar: "ar" }[taal];

  // ---------- taalkeuze (in de kop en in het gsm-menu) ----------
  function kies(t) { try { localStorage.setItem("az_taal", t); } catch (e) {} var u = new URL(location.href); u.searchParams.delete("lang"); location.href = u.toString(); }
  function knoppen() {
    if (document.querySelector(".az-taal")) return;
    var wrap = document.createElement("div");
    wrap.className = "az-taal"; wrap.setAttribute("role", "group"); wrap.setAttribute("aria-label", "Taal / Langue / Sprache / اللغة");
    wrap.setAttribute("data-i18n-skip", "");
    TALEN.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = t[1]; b.title = t[2]; b.lang = t[0];
      b.setAttribute("aria-label", t[2]); b.setAttribute("aria-pressed", String(t[0] === taal));
      b.addEventListener("click", function () { if (t[0] !== taal) kies(t[0]); });
      wrap.appendChild(b);
    });
    var plek = document.querySelector("#nav .az-actions") || document.querySelector("#nav .nav-actions") || document.querySelector("#nav");
    if (plek) plek.insertBefore(wrap, plek.firstChild); else document.body.insertBefore(wrap, document.body.firstChild);
    var stijl = document.createElement("style");
    stijl.textContent = ".az-taal{display:inline-flex;gap:2px;padding:3px;border-radius:999px;border:1px solid rgba(127,127,127,.35);margin-inline-end:10px;flex:none}" +
      ".az-taal button{min-width:34px;height:30px;padding:0 8px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;font-size:.78rem;font-weight:700;cursor:pointer;opacity:.75}" +
      ".az-taal button[aria-pressed=true]{background:var(--az-gold,#c9973a);color:#14110d;opacity:1}.az-taal button:hover{opacity:1}" +
      "@media(max-width:760px){.az-taal{margin-inline-end:4px}.az-taal button{min-width:30px;padding:0 6px;font-size:.72rem}}" +
      "body:not(.az-head-scrolled) .az-on-dark .az-taal{color:inherit}" +
      "html[lang=ar] body,html[lang=ar] .h1,html[lang=ar] .h2,html[lang=ar] h1,html[lang=ar] h2,html[lang=ar] h3,html[lang=ar] .display{font-family:\"Segoe UI\",Tahoma,\"Noto Sans Arabic\",\"Geeza Pro\",Arial,sans-serif;letter-spacing:0}" +
      "html[lang=ar] em,html[lang=ar] i{font-style:normal}html[lang=ar] .eyebrow{letter-spacing:0}";
    document.head.appendChild(stijl);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", knoppen); else knoppen();
  if (taal === "nl") return;

  // ---------- woordenlijst laden ----------
  html.classList.add("i18n-wacht");
  var s0 = document.createElement("style");
  s0.textContent = "html.i18n-wacht body{opacity:0}html body{transition:opacity .15s}";
  document.head.appendChild(s0);
  var vrijgeven = setTimeout(function () { html.classList.remove("i18n-wacht"); }, 2500);
  window.AZ_T = window.AZ_T || [];
  var kolom = { fr: 1, de: 2, ar: 3 }[taal];
  var LIJST = null, open = BESTANDEN.length;
  BESTANDEN.forEach(function (b) {
    var sc = document.createElement("script");
    sc.src = "js/i18n/" + b + ".js?v=" + VERSIE;
    sc.onload = sc.onerror = function () { if (--open === 0) klaar(); };
    document.head.appendChild(sc);
  });

  var norm = function (s) { return s.replace(/\s+/g, " ").trim(); };
  var GETAL = /\d+(?:[.,]\d+)*/g;
  function vertaal(tekst) {
    var t = norm(tekst); if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return null;
    var nums = t.match(GETAL) || [];
    var sleutel = t.replace(GETAL, "{n}");
    var v = LIJST[sleutel];
    if (v == null) v = regels(sleutel);
    if (v == null) return null;
    var i = 0;
    return v.replace(/\{n\}/g, function () { return nums[i++] || ""; });
  }
  // patronen voor teksten met een productnaam of datum erin
  var DAGEN = ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"];
  var MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  var NAAM = {
    fr: { d: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"], m: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], dk: ["lu", "ma", "me", "je", "ve", "sa", "di"] },
    de: { d: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], m: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], dk: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] },
    ar: { d: ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"], m: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"], dk: ["ن", "ث", "ر", "خ", "ج", "س", "ح"] }
  }[taal];
  var PATRONEN = {
    fr: [[/^Bekijk (.+)$/, "Voir $1"], [/^(.+) in winkelmandje$/, "$1 au panier"], [/^Vanaf (.+)$/, "À partir de $1"]],
    de: [[/^Bekijk (.+)$/, "$1 ansehen"], [/^(.+) in winkelmandje$/, "$1 im Warenkorb"], [/^Vanaf (.+)$/, "Ab $1"]],
    ar: [[/^Bekijk (.+)$/, "عرض $1"], [/^(.+) in winkelmandje$/, "$1 في السلة"], [/^Vanaf (.+)$/, "ابتداءً من $1"]]
  }[taal];
  var DK = ["ma", "di", "wo", "do", "vr", "za", "zo"];
  function regels(k) {
    var i = DK.indexOf(k); if (i > -1) return NAAM.dk[i];
    var dm = k.match(/^(maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag) \{n\} (\w+)(, (beschikbaar|niet beschikbaar|volzet))?$/);
    if (dm && MAANDEN.indexOf(dm[2]) > -1) {
      var st = dm[4] ? ", " + (LIJST[dm[4][0].toUpperCase() + dm[4].slice(1)] || dm[4]).toLowerCase() : "";
      return NAAM.d[DAGEN.indexOf(dm[1])] + " {n} " + NAAM.m[MAANDEN.indexOf(dm[2])] + st;
    }
    var mj = k.match(/^(\w+) \{n\}$/);
    if (mj && MAANDEN.indexOf(mj[1]) > -1) return NAAM.m[MAANDEN.indexOf(mj[1])] + " {n}";
    for (var p = 0; p < PATRONEN.length; p++) {
      var m = k.match(PATRONEN[p][0]);
      if (m) { var binnen = LIJST[m[1]] != null ? LIJST[m[1]] : m[1]; return PATRONEN[p][1].replace("$1", binnen); }
    }
    return null;
  }

  var ATTR = ["placeholder", "aria-label", "title", "alt"];
  var bezig = false;
  function doeKnoop(n) {
    if (n.nodeType === 3) {
      var p = n.parentElement;
      if (!p || p.closest("script,style,noscript,code,[data-i18n-skip]")) return;
      if (n.__az === n.nodeValue) return;
      var v = vertaal(n.nodeValue);
      if (v != null) {
        var lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0];
        n.nodeValue = lead + v + tail;
      }
      n.__az = n.nodeValue;
      return;
    }
    if (n.nodeType !== 1 || n.closest("[data-i18n-skip]")) return;
    ATTR.forEach(function (a) {
      var w = n.getAttribute(a); if (!w || n["__az_" + a] === w) return;
      var v = vertaal(w); if (v != null) n.setAttribute(a, v);
      n["__az_" + a] = n.getAttribute(a);
    });
    if (n.tagName === "INPUT" && (n.type === "submit" || n.type === "button") && n.value) { var vv = vertaal(n.value); if (vv != null) n.value = vv; }
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var k; while ((k = w.nextNode())) {
      if (k.nodeType === 3) doeKnoop(k);
      else ATTR.forEach(function (a) {
        var x = k.getAttribute(a); if (!x || k["__az_" + a] === x || k.closest("[data-i18n-skip]")) return;
        var v = vertaal(x); if (v != null) k.setAttribute(a, v);
        k["__az_" + a] = k.getAttribute(a);
      });
    }
  }
  function klaar() {
    LIJST = {};
    window.AZ_T.forEach(function (r) { if (r && r[kolom]) LIJST[r[0]] = r[kolom]; });
    window.AZ_t = function (s) { var v = vertaal(s); return v == null ? s : v; };
    var start = function () {
      var t = document.title, tv = vertaal(t); if (tv) document.title = tv;
      doeKnoop(document.body);
      clearTimeout(vrijgeven); html.classList.remove("i18n-wacht");
      new MutationObserver(function (lijst) {
        if (bezig) return; bezig = true;
        lijst.forEach(function (m) {
          if (m.type === "characterData") doeKnoop(m.target);
          else if (m.type === "attributes") doeKnoop(m.target);
          else m.addedNodes.forEach(doeKnoop);
        });
        bezig = false;
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 0); }); else start();
  }
})();
