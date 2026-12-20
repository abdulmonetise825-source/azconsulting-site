/* ==========================================================================
   AZ Consulting — klantaccounts (Firebase Authentication + Firestore, gratis)
   - Account aanmaken met e-mail + wachtwoord (+ e-mailbevestiging)
   - Inloggen, wachtwoord vergeten, afmelden
   - Profiel (algemene gegevens) en aanvragen worden per klant bewaard
   - Pagina account.html: inloggen / registreren / mijn account
   Instellen: vul AZ_CONFIG.firebase in (js/config.js). Leeg = accounts nog niet actief.
   ========================================================================== */
const CFG = window.AZ_CONFIG || {};
const FB = CFG.firebase || {};
const V = "11.0.2";
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const AUTH = { actief: false, _user: null, _profiel: null, gebruiker: () => AUTH._user, profiel: () => AUTH._profiel };
window.AZ_AUTH = AUTH;
let klaarRes; AUTH.klaar = new Promise((r) => (klaarRes = r));
const meld = () => { window.dispatchEvent(new CustomEvent("az-auth", { detail: { user: AUTH._user, profiel: AUTH._profiel } })); werkKopBij(); tekenPagina(); };

const FOUT = {
  "auth/email-already-in-use": "Er bestaat al een account met dit e-mailadres. Log in of kies 'Wachtwoord vergeten'.",
  "auth/invalid-email": "Dit e-mailadres is niet geldig.",
  "auth/weak-password": "Kies een wachtwoord van minstens 8 tekens.",
  "auth/invalid-credential": "E-mailadres of wachtwoord klopt niet.",
  "auth/wrong-password": "E-mailadres of wachtwoord klopt niet.",
  "auth/user-not-found": "Er bestaat geen account met dit e-mailadres.",
  "auth/too-many-requests": "Te veel pogingen. Probeer het over enkele minuten opnieuw.",
  "auth/network-request-failed": "Geen verbinding. Controleer uw internet en probeer opnieuw.",
};
const foutTekst = (e) => FOUT[e?.code] || "Er ging iets mis. Probeer opnieuw of contacteer ons via WhatsApp.";

async function start() {
  if (!FB.apiKey) { klaarRes(); werkKopBij(); tekenPagina(); return; }
  const app = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const au = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const fbApp = app.initializeApp(FB);
  const auth = au.getAuth(fbApp); auth.languageCode = "nl";
  const db = fs.getFirestore(fbApp);
  AUTH.actief = true;

  AUTH.registreer = async (d) => {
    const cred = await au.createUserWithEmailAndPassword(auth, d.email, d.wachtwoord);
    const profiel = { voornaam: d.voornaam, naam: d.naam, email: d.email, gsm: d.gsm, geboortedatum: d.geboortedatum || "",
      straat: d.straat, postcode: d.postcode, gemeente: d.gemeente, nieuwsbrief: !!d.nieuwsbrief, aangemaakt: fs.serverTimestamp() };
    await fs.setDoc(fs.doc(db, "klanten", cred.user.uid), profiel);
    await au.updateProfile(cred.user, { displayName: `${d.voornaam} ${d.naam}` });
    try { await au.sendEmailVerification(cred.user); } catch {}
    AUTH._profiel = profiel; meld();
    return cred.user;
  };
  AUTH.login = (email, pw) => au.signInWithEmailAndPassword(auth, email, pw);
  AUTH.uit = () => au.signOut(auth);
  AUTH.wachtwoordVergeten = (email) => au.sendPasswordResetEmail(auth, email);
  AUTH.opnieuwBevestigen = () => au.sendEmailVerification(auth.currentUser);
  AUTH.bewaarProfiel = async (p) => { await fs.setDoc(fs.doc(db, "klanten", AUTH._user.uid), p, { merge: true }); AUTH._profiel = { ...AUTH._profiel, ...p }; meld(); };
  AUTH.bewaarAanvraag = async (a) => {
    if (!AUTH._user) throw new Error("niet ingelogd");
    const ref = await fs.addDoc(fs.collection(db, "klanten", AUTH._user.uid, "aanvragen"), { ...a, status: "Ontvangen", datum: fs.serverTimestamp() });
    return ref.id;
  };
  AUTH.mijnAanvragen = async () => {
    const q = fs.query(fs.collection(db, "klanten", AUTH._user.uid, "aanvragen"), fs.orderBy("datum", "desc"), fs.limit(20));
    return (await fs.getDocs(q)).docs.map((x) => ({ id: x.id, ...x.data() }));
  };

  au.onAuthStateChanged(auth, async (u) => {
    AUTH._user = u; AUTH._profiel = null;
    if (u) { try { const s = await fs.getDoc(fs.doc(db, "klanten", u.uid)); AUTH._profiel = s.exists() ? s.data() : null; } catch {} }
    klaarRes(); meld();
  });
}

/* ---------- kop: "Inloggen" of "Mijn account" (nieuw ontwerp 20/12/2026) ---------- */
function werkKopBij() {
  const naam = AUTH._user ? (AUTH._profiel?.voornaam || "Mijn account") : "Inloggen";
  const label = AUTH._user ? "Mijn account" : "Inloggen of account aanmaken";
  // icoon rechtsboven: krijgt een tekst op grote schermen
  document.querySelectorAll('.az-actions a[href="account.html"]').forEach((a) => {
    a.classList.add("az-acc"); a.classList.toggle("is-in", !!AUTH._user); a.setAttribute("aria-label", label);
    let t = a.querySelector(".az-acc-t"); if (!t) { t = document.createElement("span"); t.className = "az-acc-t"; a.appendChild(t); }
    t.textContent = naam;
  });
  // gsm-menu: knop bovenaan de actieknoppen
  const cta = $(".az-m-cta");
  if (cta) {
    let m = $("#azAccMenu");
    if (!m) { m = document.createElement("a"); m.id = "azAccMenu"; m.className = "btn btn-dark"; m.href = "account.html"; cta.prepend(m); }
    m.textContent = AUTH._user ? "Mijn account" : "Inloggen of account aanmaken";
  }
  // oude bovenbalk (mocht die ergens nog staan)
  const r = $(".ob-top-r");
  if (r) {
    let a = $("#obAcc");
    if (!a) { a = document.createElement("a"); a.id = "obAcc"; r.prepend(a); }
    a.href = "account.html"; a.textContent = AUTH._user ? "Mijn account" : "Inloggen / account aanmaken";
  }
}

/* ---------- uitnodiging: klant meteen een account voorstellen (eigenaar 20/12/2026)
   Rustig kaartje linksonder, één keer per 14 dagen, nooit voor wie al ingelogd is
   en nooit op de accountpagina. ---------- */
function uitnodiging() {
  const KEY = "az_acc_uitnodiging";
  if (!AUTH.actief || AUTH._user || /account\.html/.test(location.pathname)) return;
  try { const t = +localStorage.getItem(KEY); if (t && Date.now() - t < 14 * 864e5) return; } catch {}
  const onthoud = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} };
  setTimeout(() => {
    if (AUTH._user || document.querySelector(".basket[aria-hidden=false], .az-head.menu-open")) return;
    const k = document.createElement("aside");
    k.className = "az-uitn"; k.setAttribute("role", "dialog"); k.setAttribute("aria-labelledby", "azUitnT");
    k.innerHTML = `<button type="button" class="az-uitn-x" aria-label="Sluiten">&times;</button>
      <b id="azUitnT">Maak gratis uw account aan</b>
      <p>Volg uw aanvragen op één plek. Bij een volgende aanvraag staan uw gegevens al klaar.</p>
      <div class="az-uitn-knoppen"><a class="btn btn-primary btn-sm" href="account.html?nieuw=1">Account aanmaken</a><a class="btn btn-light btn-sm" href="account.html">Inloggen</a></div>`;
    document.body.appendChild(k);
    requestAnimationFrame(() => k.classList.add("toon"));
    const weg = () => { onthoud(); k.classList.remove("toon"); setTimeout(() => k.remove(), 300); };
    k.querySelector(".az-uitn-x").addEventListener("click", weg);
    k.querySelectorAll("a").forEach((a) => a.addEventListener("click", onthoud));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && k.isConnected) weg(); });
    window.addEventListener("az-auth", () => { if (AUTH._user && k.isConnected) weg(); });
  }, 5000);
}

/* ---------- pagina account.html ---------- */
const terugUrl = () => { const t = new URLSearchParams(location.search).get("terug"); return t && /^[a-z0-9-]+\.html/i.test(t) ? t : null; };
function tekenPagina() {
  const box = $("#accountApp"); if (!box) return;
  if (!AUTH.actief) {
    box.innerHTML = `<div class="acc-card"><h2 class="h3">Accounts worden binnenkort geactiveerd</h2><p>U kunt uw aanvraag intussen gewoon versturen via het winkelmandje, of ons contacteren via WhatsApp.</p></div>`;
    return;
  }
  if (!AUTH._user) return tekenLogin(box);
  tekenMijnAccount(box);
}

function tekenLogin(box, tab = new URLSearchParams(location.search).get("nieuw") ? "reg" : "login") {
  const t = terugUrl();
  box.innerHTML = `
    ${t ? `<p class="acc-note">Om uw aanvraag in te dienen, hebt u een account nodig. Log in of maak in 1 minuut een account aan.</p>` : ""}
    <div class="acc-tabs" role="tablist"><button type="button" data-acc="login" aria-selected="${tab === "login"}">Inloggen</button><button type="button" data-acc="reg" aria-selected="${tab === "reg"}">Account aanmaken</button></div>
    <div class="acc-card">${tab === "login" ? `
      <form id="accLogin" class="form-grid" novalidate>
        <div class="field full"><label for="l-e">E-mailadres</label><input class="input" id="l-e" name="email" type="email" autocomplete="email" required></div>
        <div class="field full"><label for="l-w">Wachtwoord</label><input class="input" id="l-w" name="wachtwoord" type="password" autocomplete="current-password" required></div>
        <button class="btn btn-primary full" type="submit">Inloggen</button>
        <button class="acc-link full" type="button" id="accVergeten">Wachtwoord vergeten?</button>
        <p class="acc-fout full" hidden></p>
      </form>` : `
      <form id="accReg" class="form-grid" novalidate>
        <div class="field"><label for="r-v">Voornaam *</label><input class="input" id="r-v" name="voornaam" autocomplete="given-name" required></div>
        <div class="field"><label for="r-n">Achternaam *</label><input class="input" id="r-n" name="naam" autocomplete="family-name" required></div>
        <div class="field full"><label for="r-e">E-mailadres *</label><input class="input" id="r-e" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="r-w">Wachtwoord * <small class="muted">(min. 8 tekens)</small></label><input class="input" id="r-w" name="wachtwoord" type="password" minlength="8" autocomplete="new-password" required></div>
        <div class="field"><label for="r-w2">Herhaal wachtwoord *</label><input class="input" id="r-w2" name="wachtwoord2" type="password" autocomplete="new-password" required></div>
        <div class="field"><label for="r-g">Gsm-nummer *</label><input class="input" id="r-g" name="gsm" type="tel" autocomplete="tel" placeholder="04xx xx xx xx" required></div>
        <div class="field"><label for="r-d">Geboortedatum *</label><input class="input" id="r-d" name="geboortedatum" type="date" autocomplete="bday" required></div>
        <div class="field full"><label for="r-s">Straat en huisnummer *</label><input class="input" id="r-s" name="straat" autocomplete="street-address" required></div>
        <div class="field"><label for="r-p">Postcode *</label><input class="input" id="r-p" name="postcode" inputmode="numeric" autocomplete="postal-code" required></div>
        <div class="field"><label for="r-m">Gemeente *</label><input class="input" id="r-m" name="gemeente" autocomplete="address-level2" required></div>
        <label class="checkbox full"><input type="checkbox" name="akkoord" required> Ik ga akkoord met de <a href="voorwaarden.html" target="_blank">algemene voorwaarden</a> en de <a href="privacy.html" target="_blank">privacyverklaring</a>. *</label>
        <label class="checkbox full"><input type="checkbox" name="nieuwsbrief"> Ik ontvang graag af en toe een voordeel per e-mail.</label>
        <button class="btn btn-primary full" type="submit">Account aanmaken</button>
        <p class="acc-fout full" hidden></p>
      </form>`}
    </div>`;
  box.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", () => tekenLogin(box, b.dataset.acc)));
  const fout = (f, m) => { const p = f.querySelector(".acc-fout"); p.textContent = m; p.hidden = !m; };
  const geldig = (f) => { let ok = true; f.querySelectorAll("[required]").forEach((el) => { const bad = el.type === "checkbox" ? !el.checked : !el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value)); el.style.borderColor = bad ? "var(--danger)" : ""; if (bad) ok = false; }); return ok; };
  const login = $("#accLogin"), reg = $("#accReg");
  login?.addEventListener("submit", async (e) => {
    e.preventDefault(); if (!geldig(login)) return fout(login, "Vul uw e-mailadres en wachtwoord in.");
    const d = Object.fromEntries(new FormData(login)); const b = login.querySelector("[type=submit]"); b.disabled = true;
    try { await AUTH.login(d.email.trim(), d.wachtwoord); const t = terugUrl(); if (t) location.href = t; } catch (err) { fout(login, foutTekst(err)); b.disabled = false; }
  });
  $("#accVergeten")?.addEventListener("click", async () => {
    const em = $("#l-e").value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return fout(login, "Vul eerst uw e-mailadres in.");
    try { await AUTH.wachtwoordVergeten(em); fout(login, "U ontvangt een e-mail om een nieuw wachtwoord te kiezen."); } catch (err) { fout(login, foutTekst(err)); }
  });
  reg?.addEventListener("submit", async (e) => {
    e.preventDefault(); if (!geldig(reg)) return fout(reg, "Vul alle verplichte velden in (met *).");
    const d = Object.fromEntries(new FormData(reg));
    if (d.wachtwoord.length < 8) return fout(reg, "Kies een wachtwoord van minstens 8 tekens.");
    if (d.wachtwoord !== d.wachtwoord2) return fout(reg, "De twee wachtwoorden zijn niet gelijk.");
    if (!/^\d{4}$/.test(d.postcode.trim())) return fout(reg, "Vul een Belgische postcode in (4 cijfers).");
    const b = reg.querySelector("[type=submit]"); b.disabled = true;
    try { await AUTH.registreer({ ...d, email: d.email.trim() }); const t = terugUrl(); if (t) location.href = t; } catch (err) { fout(reg, foutTekst(err)); b.disabled = false; }
  });
}

async function tekenMijnAccount(box) {
  const u = AUTH._user, p = AUTH._profiel || {};
  box.innerHTML = `
    ${!u.emailVerified ? `<p class="acc-note">Bevestig nog uw e-mailadres via de link die we naar <b>${esc(u.email)}</b> stuurden. <button type="button" class="acc-link" id="accOpnieuw">Opnieuw versturen</button></p>` : ""}
    <div class="acc-grid">
      <div class="acc-card">
        <h2 class="h3">Welkom${p.voornaam ? ", " + esc(p.voornaam) : ""}</h2>
        <ul class="acc-gegevens">
          <li><span>Naam</span><b>${esc((p.voornaam || "") + " " + (p.naam || ""))}</b></li>
          <li><span>E-mail</span><b>${esc(u.email)}</b></li>
          <li><span>Gsm</span><b>${esc(p.gsm || "")}</b></li>
          <li><span>Adres</span><b>${esc([p.straat, [p.postcode, p.gemeente].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</b></li>
        </ul>
        <div class="acc-acts"><a class="btn btn-primary" href="diensten.html">Nieuwe aanvraag</a><button type="button" class="btn btn-light" id="accUit">Afmelden</button></div>
      </div>
      <div class="acc-card">
        <h2 class="h3">Mijn aanvragen</h2>
        <div id="accAanvragen"><p class="muted">Laden…</p></div>
      </div>
    </div>`;
  $("#accUit").addEventListener("click", () => AUTH.uit());
  $("#accOpnieuw")?.addEventListener("click", async (e) => { try { await AUTH.opnieuwBevestigen(); e.target.textContent = "Verstuurd"; } catch {} });
  try {
    const lijst = await AUTH.mijnAanvragen();
    $("#accAanvragen").innerHTML = lijst.length ? `<ul class="acc-lijst">${lijst.map((a) => `<li><b>${esc(a.titel || "Aanvraag")}</b><span>${a.datum?.toDate ? a.datum.toDate().toLocaleDateString("nl-BE") : ""} · ${esc(a.status || "Ontvangen")}</span><small>${esc((a.mandje || []).join(" · ")).slice(0, 220)}</small></li>`).join("")}</ul>`
      : `<p class="muted">U hebt nog geen aanvragen. Kies een dienst of toestel en verstuur uw aanvraag via het winkelmandje.</p>`;
  } catch { $("#accAanvragen").innerHTML = `<p class="muted">Uw aanvragen konden niet geladen worden.</p>`; }
}

start().then(() => AUTH.klaar).then(uitnodiging).catch(() => { klaarRes(); tekenPagina(); });
