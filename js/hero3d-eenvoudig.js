/* ==========================================================================
   AZ Consulting — EENVOUDIGE 3D-hero (versie 1, voorbeeld 17/12/2026)
   Glanzende smartphone met besparingsscherm, zwevende tegels met iconen,
   gouden ring en deeltjes. Beweegt mee met muis en scroll. Niet klikbaar.
   ========================================================================== */
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const host = document.getElementById("hero3d");
const hero = document.getElementById("home");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const webglOk = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function start() {
  const klein = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, klein ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.2, 12.8);

  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x1a1208, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 6); scene.add(key);
  const goud = new THREE.PointLight(0xe2b764, 40, 20, 2); goud.position.set(-3, -1, 3); scene.add(goud);
  const rand = new THREE.PointLight(0x8fb4ff, 18, 20, 2); rand.position.set(3, 2, -3); scene.add(rand);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(0.08,0.06,0.04), vec3(1.0,0.86,0.6), smoothstep(-0.2,0.9,h)); c += vec3(0.6,0.7,1.0)*smoothstep(0.6,1.0,normalize(p).x)*0.4; gl_FragColor = vec4(c,1.0); }" })));
  scene.environment = pm.fromScene(envScene, 0.04).texture;

  const groep = new THREE.Group(); scene.add(groep);

  function schermTextuur() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 1040; const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, "#1d1812"); bg.addColorStop(1, "#0b0907");
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    const glow = g.createRadialGradient(400, 120, 10, 400, 120, 420); glow.addColorStop(0, "rgba(226,183,100,.45)"); glow.addColorStop(1, "rgba(226,183,100,0)");
    g.fillStyle = glow; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#e2b764"; g.font = "700 30px Inter, Arial, sans-serif"; g.fillText("AZ CONSULTING", 48, 150);
    g.fillStyle = "#fff"; g.font = "800 64px Inter, Arial, sans-serif"; g.fillText("Uw besparing", 48, 240);
    const kaart = (y, label, bedrag, kleur) => {
      g.fillStyle = "rgba(255,255,255,.07)"; rr(g, 40, y, 432, 150, 28); g.fill();
      g.fillStyle = "rgba(255,255,255,.65)"; g.font = "500 28px Inter, Arial, sans-serif"; g.fillText(label, 72, y + 56);
      g.fillStyle = kleur; g.font = "800 58px Inter, Arial, sans-serif"; g.fillText(bedrag, 72, y + 120);
    };
    kaart(300, "Vandaag", "€142 /mnd", "rgba(255,255,255,.9)");
    kaart(480, "Bij AZ Consulting", "€104 /mnd", "#e2b764");
    g.fillStyle = "#1f8a4c"; rr(g, 40, 670, 432, 120, 28); g.fill();
    g.fillStyle = "#fff"; g.font = "800 48px Inter, Arial, sans-serif"; g.fillText("− €456 per jaar", 72, 748);
    [["Internet", .72], ["Mobiel", .55], ["Energie", .86], ["Tv", .4]].forEach(([n, v], i) => {
      const y = 850 + i * 44; g.fillStyle = "rgba(255,255,255,.55)"; g.font = "500 24px Inter, Arial, sans-serif"; g.fillText(n, 48, y + 18);
      g.fillStyle = "rgba(255,255,255,.1)"; rr(g, 190, y, 270, 18, 9); g.fill();
      g.fillStyle = "#e2b764"; rr(g, 190, y, 270 * v, 18, 9); g.fill();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  const telefoon = new THREE.Group();
  telefoon.add(new THREE.Mesh(new RoundedBoxGeometry(2.3, 4.7, 0.26, 8, 0.3), new THREE.MeshPhysicalMaterial({ color: 0x15120e, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 })));
  telefoon.add(new THREE.Mesh(new RoundedBoxGeometry(2.34, 4.74, 0.2, 8, 0.31), new THREE.MeshStandardMaterial({ color: 0xc99a45, metalness: 1, roughness: 0.25 })));
  const scherm = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 4.48), new THREE.MeshBasicMaterial({ map: schermTextuur(), toneMapped: false }));
  scherm.position.z = 0.135; telefoon.add(scherm);
  const eiland = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.02, 4, 0.08), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  eiland.position.set(0, 2.05, 0.142); telefoon.add(eiland);
  telefoon.rotation.set(-0.08, -0.38, 0.06);
  groep.add(telefoon);

  function icoonTextuur(teken) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    g.strokeStyle = g.fillStyle = "#ffffff"; g.lineWidth = 16; g.lineCap = "round"; g.lineJoin = "round";
    if (teken === "wifi") { [90, 62, 34].forEach((r) => { g.beginPath(); g.arc(128, 168, r, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }); g.beginPath(); g.arc(128, 168, 10, 0, Math.PI * 2); g.fill(); }
    else if (teken === "bolt") { g.beginPath(); g.moveTo(144, 40); g.lineTo(80, 140); g.lineTo(124, 140); g.lineTo(110, 216); g.lineTo(178, 112); g.lineTo(132, 112); g.closePath(); g.fill(); }
    else if (teken === "tv") { rr(g, 52, 70, 152, 104, 14); g.stroke(); g.beginPath(); g.moveTo(100, 206); g.lineTo(156, 206); g.stroke(); g.beginPath(); g.moveTo(108, 44); g.lineTo(128, 66); g.lineTo(148, 44); g.stroke(); }
    else if (teken === "sim") { g.beginPath(); g.moveTo(84, 44); g.lineTo(150, 44); g.lineTo(184, 78); g.lineTo(184, 212); g.lineTo(84, 212); g.closePath(); g.stroke(); rr(g, 108, 112, 52, 70, 8); g.stroke(); }
    else if (teken === "euro") { g.font = "800 170px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("€", 128, 136); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const tegels = [];
  [["wifi", 0x3b82f6], ["bolt", 0xe2b764], ["tv", 0xa855f7], ["sim", 0x22c55e], ["euro", 0xe2b764]].forEach(([teken, kleur], i, arr) => {
    const t = new THREE.Group();
    const kern = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.95, 0.22, 6, 0.2),
      new THREE.MeshPhysicalMaterial({ color: kleur, metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, emissive: kleur, emissiveIntensity: 0.35 }));
    const icoon = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: icoonTextuur(teken), transparent: true, toneMapped: false, depthWrite: false }));
    icoon.position.z = 0.125;
    t.add(kern, icoon);
    t.userData = { hoek: (i / arr.length) * Math.PI * 2, straal: 3.7 + (i % 2) * 0.3, hoogte: (i - 2) * 0.6, fase: i * 1.3 };
    groep.add(t); tegels.push(t);
  });

  const n = klein ? 160 : 380, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const r = 3 + Math.random() * 6, a = Math.random() * Math.PI * 2; pos.set([Math.cos(a) * r, (Math.random() - 0.5) * 8, Math.sin(a) * r - 3], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const deeltjes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xe2b764, size: 0.045, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(deeltjes);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.015, 8, 160), new THREE.MeshBasicMaterial({ color: 0xe2b764, transparent: true, opacity: 0.45 }));
  ring.rotation.x = Math.PI / 2.25; groep.add(ring);

  const muis = { x: 0, y: 0, tx: 0, ty: 0 };
  hero.addEventListener("pointermove", (e) => { const r = hero.getBoundingClientRect(); muis.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; muis.ty = ((e.clientY - r.top) / r.height - 0.5) * 2; });
  hero.addEventListener("pointerleave", () => { muis.tx = 0; muis.ty = 0; });
  function maat() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w / h < 0.9 ? 14.5 : 12.8; camera.updateProjectionMatrix(); }
  new ResizeObserver(maat).observe(host); maat();

  let zichtbaar = true, bezig = false;
  new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; if (zichtbaar) loop(); }).observe(hero);
  hero.classList.add("is-3d");
  const klok = new THREE.Clock();
  function loop() {
    if (bezig) return; bezig = true;
    requestAnimationFrame(function stap() {
      if (!zichtbaar || document.hidden) { bezig = false; return; }
      const t = klok.getElapsedTime();
      muis.x += (muis.tx - muis.x) * 0.05; muis.y += (muis.ty - muis.y) * 0.05;
      groep.rotation.y = muis.x * 0.35 + Math.min(1, scrollY / innerHeight) * 0.6;
      groep.rotation.x = muis.y * 0.18;
      telefoon.position.y = Math.sin(t * 0.9) * 0.12;
      telefoon.rotation.y = -0.38 + Math.sin(t * 0.45) * 0.08;
      tegels.forEach((tg) => {
        const d = tg.userData, a = d.hoek + t * 0.28;
        tg.position.set(Math.cos(a) * d.straal, d.hoogte + Math.sin(t * 1.1 + d.fase) * 0.18, Math.sin(a) * d.straal * 0.45 - 0.6);
        tg.rotation.set(Math.sin(t + d.fase) * 0.2, Math.sin(t * 0.6 + d.fase) * 0.35 - groep.rotation.y, Math.sin(t * 0.7 + d.fase) * 0.12);
      });
      deeltjes.rotation.y = t * 0.03; ring.rotation.z = t * 0.15;
      renderer.render(scene, camera);
      requestAnimationFrame(stap);
    });
  }
  loop();
  addEventListener("visibilitychange", () => { if (!document.hidden && zichtbaar) loop(); });
}

if (host && hero && !reduce && webglOk()) start();
