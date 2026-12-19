/* ==========================================================================
   AZ Consulting — interactieve 3D-wereld op de startpagina (Three.js, lokaal)
   - Sleep om de wereld te draaien, + / − om te zoomen (ook knijpen op gsm)
   - Klik op een tegel (Mobiel, Internet, Tv, Energie, Shop, Besparing) of op
     de smartphone: de camera vliegt ernaartoe en een kaart toont prijs + knop
   - Gloed (bloom) op computer, lichtere versie op gsm
   Geen WebGL of "minder beweging"? Dan blijft de gewone video staan.
   ========================================================================== */
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";

const host = document.getElementById("hero3d");
const hero = document.getElementById("home");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const webglOk = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };

/* ---------- prijzen uit js/data/diensten.js (zelfde als de dienstenpagina) ---------- */
function prijs(id, fallback) {
  for (const c of (window.AZ_DIENSTEN || {}).categorieen || []) {
    const d = c.diensten.find((x) => x.id === id);
    if (d && typeof d.prijs === "number") return d.eenheid === "kwh" ? `€${String(d.prijs).replace(".", ",")} per kWh` : `€${d.prijs.toFixed(2).replace(".", ",")} per maand`;
  }
  return fallback;
}
const INFO = {
  mobiel: { titel: "Mobiel", tekst: "Onbeperkt bellen en sms'en, 5G en uw nummer blijft behouden.", prijs: () => "Sim-only vanaf " + prijs("sim-12", "€10,99 per maand"), knop: "Bekijk gsm-abonnementen", url: "diensten.html#mobiel", kleur: 0x22c55e, icoon: "sim" },
  internet: { titel: "Internet & wifi", tekst: "Snel en onbeperkt internet met wifi-modem. Gratis opstart.", prijs: () => "Vanaf " + prijs("internet-300", "€38,99 per maand"), knop: "Bekijk internet", url: "diensten.html#internet", kleur: 0x3b82f6, icoon: "wifi" },
  tv: { titel: "Televisie", tekst: "Live tv, terugkijken en opnemen op elk scherm.", prijs: () => "Vanaf " + prijs("tv-app", "€6,99 per maand"), knop: "Bekijk tv", url: "diensten.html#tv", kleur: 0xa855f7, icoon: "tv" },
  energie: { titel: "Energie", tekst: "Elektriciteit en gas met één all-in prijs. Wij regelen de overstap.", prijs: () => prijs("elektriciteit", "€0,39 per kWh") + ", alles inbegrepen", knop: "Bekijk energie", url: "diensten.html#energie", kleur: 0xe2b764, icoon: "bolt" },
  shop: { titel: "Shop", tekst: "iPhone, Galaxy, laptops, tv's en consoles. Ook gespreid betalen, zonder rente.", prijs: () => "Officiële toestellen, 2 jaar garantie", knop: "Naar de shop", url: "shop.html", kleur: 0xf97316, icoon: "bag" },
  factuur: { titel: "Uw factuur vergelijken", tekst: "Upload een foto of PDF van uw factuur en ontvang uw vergelijking per e-mail.", prijs: () => "Binnen 5 minuten · gratis", knop: "Factuur uploaden", url: "diensten.html#factuur", kleur: 0xeab308, icoon: "euro" },
  telefoon: { titel: "Uw besparing", tekst: "Vul in wat u nu betaalt en zie meteen hoeveel u kunt besparen.", prijs: () => "Gemiddeld honderden euro's per jaar", knop: "Bereken uw besparing", url: "besparen.html", kleur: 0xe2b764 },
};

function start() {
  const klein = innerWidth < 760;
  /* ---------- HTML-laag: kaart, knoppen, hint ---------- */
  host.insertAdjacentHTML("beforeend", `
    <div class="h3d-card" hidden role="dialog" aria-live="polite">
      <span class="h3d-dot"></span><h3></h3><p class="h3d-t"></p><p class="h3d-p"></p>
      <div class="h3d-acts"><a class="btn btn-primary h3d-go" href="#">Bekijk</a><button type="button" class="btn btn-light h3d-back">Terug</button></div>
    </div>
    <div class="h3d-ctl" aria-label="3D-bediening">
      <button type="button" data-z="-1" aria-label="Inzoomen">+</button>
      <button type="button" data-z="1" aria-label="Uitzoomen">−</button>
      <button type="button" data-home aria-label="Terug naar overzicht">⟲</button>
    </div>
    <div class="h3d-hint">${klein ? "Veeg om te draaien · tik op een tegel" : "Sleep om te draaien · klik op een tegel om in te zoomen"}</div>`);
  const card = host.querySelector(".h3d-card"), hint = host.querySelector(".h3d-hint");

  /* ---------- renderer + gloed ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: !klein, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, klein ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0b08);
  scene.fog = new THREE.Fog(0x0d0b08, 18, 34);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), klein ? 0.3 : 0.42, 0.5, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- licht + omgeving ---------- */
  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x1a1208, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 6, 6); scene.add(key);
  const goud = new THREE.PointLight(0xe2b764, 45, 22, 2); goud.position.set(-3, -1, 4); scene.add(goud);
  const blauw = new THREE.PointLight(0x7aa2ff, 22, 22, 2); blauw.position.set(4, 3, -3); scene.add(blauw);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; void main(){ vec3 n = normalize(p); vec3 c = mix(vec3(0.06,0.05,0.03), vec3(1.0,0.84,0.58), smoothstep(-0.2,0.9,n.y)); c += vec3(0.55,0.65,1.0)*smoothstep(0.5,1.0,n.x)*0.5; gl_FragColor = vec4(c,1.0); }" })));
  scene.environment = pm.fromScene(envScene, 0.04).texture;

  const wereld = new THREE.Group(); scene.add(wereld);   // alles wat draait
  const klikbaar = [];

  /* ---------- hulpjes voor textures ---------- */
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  function gloedTextuur(kleur) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, kleur); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return tex(c);
  }

  /* ---------- achtergrondgloed + sterren ---------- */
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTextuur("rgba(226,170,80,.55)"), transparent: true, depthWrite: false }));
  halo.scale.set(16, 16, 1); halo.position.z = -6; wereld.add(halo);
  {
    const n = klein ? 260 : 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = 4 + Math.random() * 12, a = Math.random() * Math.PI * 2; pos.set([Math.cos(a) * r, (Math.random() - 0.5) * 12, Math.sin(a) * r - 4], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var sterren = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf0c878, size: 0.05, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(sterren);
  }

  /* ---------- smartphone met besparingsscherm ---------- */
  function schermTextuur() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 1040; const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, "#211a11"); bg.addColorStop(1, "#0b0907"); g.fillStyle = bg; g.fillRect(0, 0, 512, 1040);
    const gl = g.createRadialGradient(420, 110, 10, 420, 110, 420); gl.addColorStop(0, "rgba(226,183,100,.5)"); gl.addColorStop(1, "rgba(226,183,100,0)"); g.fillStyle = gl; g.fillRect(0, 0, 512, 1040);
    g.fillStyle = "#e2b764"; g.font = "700 30px Inter, Arial, sans-serif"; g.fillText("AZ CONSULTING", 48, 150);
    g.fillStyle = "#fff"; g.font = "800 64px Inter, Arial, sans-serif"; g.fillText("Uw besparing", 48, 240);
    const kaart = (y, l, b, k) => { g.fillStyle = "rgba(255,255,255,.08)"; rr(g, 40, y, 432, 150, 28); g.fill(); g.fillStyle = "rgba(255,255,255,.65)"; g.font = "500 28px Inter, Arial, sans-serif"; g.fillText(l, 72, y + 56); g.fillStyle = k; g.font = "800 58px Inter, Arial, sans-serif"; g.fillText(b, 72, y + 120); };
    kaart(300, "Vandaag", "€142 /mnd", "rgba(255,255,255,.92)");
    kaart(480, "Bij AZ Consulting", "€104 /mnd", "#e2b764");
    g.fillStyle = "#1f8a4c"; rr(g, 40, 670, 432, 120, 28); g.fill(); g.fillStyle = "#fff"; g.font = "800 48px Inter, Arial, sans-serif"; g.fillText("− €456 per jaar", 72, 748);
    [["Internet", .72], ["Mobiel", .55], ["Energie", .86], ["Tv", .4]].forEach(([n, v], i) => { const y = 850 + i * 44; g.fillStyle = "rgba(255,255,255,.55)"; g.font = "500 24px Inter, Arial, sans-serif"; g.fillText(n, 48, y + 18); g.fillStyle = "rgba(255,255,255,.1)"; rr(g, 190, y, 270, 18, 9); g.fill(); g.fillStyle = "#e2b764"; rr(g, 190, y, 270 * v, 18, 9); g.fill(); });
    g.fillStyle = "rgba(255,255,255,.5)"; g.font = "600 24px Inter, Arial, sans-serif"; g.textAlign = "center"; g.fillText("Tik om te berekenen", 256, 1010);
    return tex(c);
  }
  const telefoon = new THREE.Group();
  const romp = new THREE.Mesh(new RoundedBoxGeometry(2.3, 4.7, 0.26, 8, 0.3), new THREE.MeshPhysicalMaterial({ color: 0x15120e, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }));
  const kader = new THREE.Mesh(new RoundedBoxGeometry(2.34, 4.74, 0.2, 8, 0.31), new THREE.MeshStandardMaterial({ color: 0xc99a45, metalness: 1, roughness: 0.22 }));
  const scherm = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 4.48), new THREE.MeshBasicMaterial({ map: schermTextuur(), color: 0xcfcfcf, toneMapped: false }));
  scherm.position.z = 0.135;
  const eiland = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.02, 4, 0.08), new THREE.MeshBasicMaterial({ color: 0x000000 })); eiland.position.set(0, 2.05, 0.142);
  telefoon.add(romp, kader, scherm, eiland);
  telefoon.rotation.set(-0.08, -0.32, 0.05);
  [romp, scherm, kader].forEach((m) => { m.userData.sleutel = "telefoon"; klikbaar.push(m); });
  wereld.add(telefoon);

  /* ---------- ringen ---------- */
  const ringen = [3.9, 5.1].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, i ? 0.008 : 0.016, 8, 200), new THREE.MeshBasicMaterial({ color: 0xe2b764, transparent: true, opacity: i ? 0.25 : 0.55 })); m.rotation.x = Math.PI / 2.2; wereld.add(m); return m; });

  /* ---------- tegels ---------- */
  function icoonTextuur(teken) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 16; g.lineCap = "round"; g.lineJoin = "round";
    if (teken === "wifi") { [90, 62, 34].forEach((r) => { g.beginPath(); g.arc(128, 168, r, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }); g.beginPath(); g.arc(128, 168, 10, 0, Math.PI * 2); g.fill(); }
    else if (teken === "bolt") { g.beginPath(); g.moveTo(144, 40); g.lineTo(80, 140); g.lineTo(124, 140); g.lineTo(110, 216); g.lineTo(178, 112); g.lineTo(132, 112); g.closePath(); g.fill(); }
    else if (teken === "tv") { rr(g, 52, 70, 152, 104, 14); g.stroke(); g.beginPath(); g.moveTo(100, 206); g.lineTo(156, 206); g.stroke(); g.beginPath(); g.moveTo(108, 44); g.lineTo(128, 66); g.lineTo(148, 44); g.stroke(); }
    else if (teken === "sim") { g.beginPath(); g.moveTo(84, 44); g.lineTo(150, 44); g.lineTo(184, 78); g.lineTo(184, 212); g.lineTo(84, 212); g.closePath(); g.stroke(); rr(g, 108, 112, 52, 70, 8); g.stroke(); }
    else if (teken === "bag") { rr(g, 58, 92, 140, 124, 16); g.stroke(); g.beginPath(); g.arc(128, 96, 36, Math.PI, 0); g.stroke(); }
    else if (teken === "euro") { g.font = "800 170px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("€", 128, 136); }
    return tex(c);
  }
  function labelTextuur(tekst) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
    g.font = "700 54px Inter, Arial, sans-serif"; const w = g.measureText(tekst).width + 64;
    g.fillStyle = "rgba(13,11,8,.72)"; rr(g, (512 - w) / 2, 22, w, 84, 42); g.fill();
    g.strokeStyle = "rgba(226,183,100,.6)"; g.lineWidth = 3; rr(g, (512 - w) / 2, 22, w, 84, 42); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tekst, 256, 66); return tex(c);
  }
  const tegels = [];
  ["internet", "energie", "mobiel", "tv", "shop", "factuur"].forEach((sleutel, i, arr) => {
    const info = INFO[sleutel], t = new THREE.Group();
    const blok = new THREE.Mesh(new RoundedBoxGeometry(1.05, 1.05, 0.26, 6, 0.22),
      new THREE.MeshPhysicalMaterial({ color: info.kleur, metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: info.kleur, emissiveIntensity: 0.4 }));
    const icoon = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: icoonTextuur(info.icoon), transparent: true, toneMapped: false, depthWrite: false }));
    icoon.position.z = 0.14;
    const gloed = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTextuur(`#${info.kleur.toString(16).padStart(6, "0")}`), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    gloed.scale.set(2.6, 2.6, 1); gloed.position.z = -0.2;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTextuur(info.titel), transparent: true, depthWrite: false, opacity: 0.85 }));
    label.scale.set(2.2, 0.55, 1); label.position.y = -0.95;
    t.add(gloed, blok, icoon, label);
    blok.userData.sleutel = sleutel; klikbaar.push(blok);
    t.userData = { sleutel, hoek: (i / arr.length) * Math.PI * 2, straal: 3.5 + (i % 2) * 0.45, hoogte: [0.9, -0.6, 1.5, -1.3, 0.2, -1.9][i], fase: i * 1.3, blok, label, gloed, schaal: 1 };
    wereld.add(t); tegels.push(t);
  });

  /* ---------- camera en toestand ---------- */
  const S = { yaw: 0, yawV: 0, pitch: 0, dist: 16, minD: 8, maxD: 18, focus: null, orbitT: 0, idle: 0, hover: null };
  const cam = { pos: new THREE.Vector3(0, 0.3, 16), doel: new THREE.Vector3(), kijk: new THREE.Vector3() };
  let basisX = 0;
  function overzichtDoel() {
    const r = S.dist;
    cam.pos.set(basisX + Math.sin(S.yaw) * r * 0.15, 0.3 + S.pitch * 2, r);
    cam.doel.set(basisX, 0, 0);
  }

  function toonKaart(sleutel) {
    const info = INFO[sleutel];
    card.querySelector("h3").textContent = info.titel;
    card.querySelector(".h3d-t").textContent = info.tekst;
    card.querySelector(".h3d-p").textContent = info.prijs();
    const go = card.querySelector(".h3d-go"); go.textContent = info.knop; go.href = info.url;
    card.querySelector(".h3d-dot").style.background = `#${info.kleur.toString(16).padStart(6, "0")}`;
    card.hidden = false; requestAnimationFrame(() => card.classList.add("open"));
  }
  function verbergKaart() { card.classList.remove("open"); setTimeout(() => { if (!S.focus) card.hidden = true; }, 300); }
  function focusOp(sleutel) { S.focus = sleutel; hint.classList.add("weg"); toonKaart(sleutel); host.classList.add("focus"); hero.classList.add("h3d-focus"); }
  function terug() { S.focus = null; verbergKaart(); host.classList.remove("focus"); hero.classList.remove("h3d-focus"); }
  card.querySelector(".h3d-back").addEventListener("click", terug);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && S.focus) terug(); });
  host.querySelector(".h3d-ctl").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; hint.classList.add("weg");
    if (b.hasAttribute("data-home")) { terug(); S.dist = host.clientWidth / host.clientHeight > 1.15 ? 16 : 19; S.yaw = 0; S.pitch = 0; return; }
    if (S.focus) { terug(); }
    S.dist = THREE.MathUtils.clamp(S.dist + +b.dataset.z * 2, S.minD, S.maxD);
  });

  /* ---------- muis / aanraking ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const el = renderer.domElement;
  const wijzers = new Map(); let sleep = null, knijp = null;
  function raak(e) {
    const r = el.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(klikbaar, false)[0]; return h ? h.object.userData.sleutel : null;
  }
  el.addEventListener("pointerdown", (e) => {
    wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (wijzers.size === 2) { const [a, b] = [...wijzers.values()]; knijp = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: S.dist }; sleep = null; return; }
    sleep = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch, bewogen: false, t: performance.now() };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (wijzers.has(e.pointerId)) wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (knijp && wijzers.size === 2) { const [a, b] = [...wijzers.values()]; S.dist = THREE.MathUtils.clamp(knijp.dist * knijp.d / Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), S.minD, S.maxD); return; }
    if (sleep) {
      const dx = e.clientX - sleep.x, dy = e.clientY - sleep.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) { sleep.bewogen = true; hint.classList.add("weg"); if (S.focus) terug(); }
      if (sleep.bewogen) { const ny = sleep.yaw + dx * 0.008; S.yawV = ny - S.yaw; S.yaw = ny; S.pitch = THREE.MathUtils.clamp(sleep.pitch + dy * 0.003, -0.35, 0.35); }
    } else if (e.pointerType === "mouse") {
      const s = raak(e); S.hover = s; el.style.cursor = s ? "pointer" : "grab";
    }
  });
  const loslaten = (e) => {
    wijzers.delete(e.pointerId); if (wijzers.size < 2) knijp = null;
    if (sleep && !sleep.bewogen) { const s = raak(e); if (s) focusOp(s); else if (S.focus) terug(); }
    sleep = null;
  };
  el.addEventListener("pointerup", loslaten); el.addEventListener("pointercancel", loslaten);
  el.addEventListener("wheel", (e) => { if (!S.focus && !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); S.dist = THREE.MathUtils.clamp(S.dist + Math.sign(e.deltaY), S.minD, S.maxD); }, { passive: false });

  /* ---------- grootte ---------- */
  function maat() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const breed = w / h > 1.15;
    const zicht = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 16 * camera.aspect;
    basisX = breed ? -zicht * 0.25 : 0;   // camera naar links = wereld rechts van de tekst
    S.minD = breed ? 9 : 10; S.maxD = breed ? 22 : 24; if (!breed) S.dist = Math.max(S.dist, 19);
  }
  new ResizeObserver(maat).observe(host); maat();

  /* ---------- animatie ---------- */
  let zichtbaar = true, bezig = false;
  new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; if (zichtbaar) loop(); }).observe(host);
  hero.classList.add("is-3d");
  const klok = new THREE.Clock(), tmp = new THREE.Vector3(), q = new THREE.Vector3();
  function loop() {
    if (bezig) return; bezig = true;
    requestAnimationFrame(function stap() {
      if (!zichtbaar || document.hidden) { bezig = false; return; }
      const dt = Math.min(klok.getDelta(), 0.05), t = klok.elapsedTime;
      if (!sleep) { S.yaw += S.yawV; S.yawV *= 0.92; if (!S.focus && !S.hover) S.yaw += dt * 0.05; }
      if (!S.focus && !S.hover) S.orbitT += dt;
      wereld.rotation.y = S.yaw * 0.6;

      telefoon.position.y = Math.sin(t * 0.9) * 0.12;
      telefoon.rotation.y = -0.32 + Math.sin(t * 0.45) * 0.08;
      tegels.forEach((tg) => {
        const d = tg.userData, a = d.hoek + S.orbitT * 0.22;
        tg.position.set(Math.cos(a) * d.straal, d.hoogte + Math.sin(t * 1.1 + d.fase) * 0.15, Math.sin(a) * d.straal * 0.5 - 0.4);
        tg.lookAt(camera.position.x, tg.getWorldPosition(q).y, camera.position.z + 4);
        const doel = S.focus === d.sleutel ? 1.35 : S.hover === d.sleutel ? 1.18 : S.focus ? 0.85 : 1;
        d.schaal += (doel - d.schaal) * 0.12; tg.scale.setScalar(d.schaal);
        d.label.material.opacity += ((S.hover === d.sleutel || S.focus === d.sleutel ? 1 : S.focus ? 0.25 : 0.8) - d.label.material.opacity) * 0.1;
        d.gloed.material.opacity = 0.3 + (S.hover === d.sleutel || S.focus === d.sleutel ? 0.35 : 0) + Math.sin(t * 2 + d.fase) * 0.05;
      });
      ringen[0].rotation.z = t * 0.12; ringen[1].rotation.z = -t * 0.06;
      sterren.rotation.y = t * 0.02;

      // camera
      if (S.focus) {
        const doelObj = S.focus === "telefoon" ? scherm : tegels.find((x) => x.userData.sleutel === S.focus);
        doelObj.getWorldPosition(tmp);
        const rechts = host.clientWidth / host.clientHeight > 1.15;
        cam.doel.copy(tmp).add(new THREE.Vector3(rechts ? 1.9 : 0, rechts ? 0 : -2.2, 0));
        cam.pos.copy(tmp).add(new THREE.Vector3(rechts ? 1.9 : 0, (rechts ? 0.35 : -1.6), S.focus === "telefoon" ? (rechts ? 9 : 12) : (rechts ? 6.8 : 8.5)));
      } else overzichtDoel();
      camera.position.lerp(cam.pos, 0.06);
      cam.kijk.lerp(cam.doel, 0.08); camera.lookAt(cam.kijk);

      composer.render(dt);
      requestAnimationFrame(stap);
    });
  }
  camera.position.copy(cam.pos);
  window.AZ_3D = { focus: focusOp, terug };
  loop();
  addEventListener("visibilitychange", () => { if (!document.hidden && zichtbaar) loop(); });
  // korte "kijk hier"-puls op de tegels na een paar seconden
  setTimeout(() => { if (!S.focus && !S.hover) { S.hover = "internet"; setTimeout(() => { if (S.hover === "internet") S.hover = null; }, 1400); } }, 3500);
}

if (host && hero && !reduce && webglOk()) start();
