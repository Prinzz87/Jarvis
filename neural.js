/*
  NEVRONSKA MREŽA (neural.js)
  ---------------------------
  Animacija, ki spominja na umetno inteligenco "pri razmišljanju":
  - krogci (nevroni) so razporejeni v plasti od leve proti desni
  - vsak nevron je povezan z vsemi v naslednji plasti
  - po povezavah potujejo svetleči signali
  - ko signal pride do nevrona, ta zasveti in pošlje signale naprej
  Ko asistent odgovori, mreža močno zasveti (funkcija nevronskiIzbruh).
*/

const platno = document.getElementById("nevroni");
const ctx = platno.getContext("2d");

// Koliko nevronov je v vsaki plasti (spremeni po želji)
const PLASTI = [6, 10, 14, 10, 6, 3];

let nevroni = [];   // vsi nevroni: { x, y, plast, sij, zamik }
let signali = [];   // signali na poti: { od, do, napredek, hitrost }
let sirina = 0, visina = 0;

// Postavi nevrone glede na velikost platna
function postavi() {
  const dpr = window.devicePixelRatio || 1;
  sirina = platno.clientWidth;
  visina = platno.clientHeight;
  platno.width = sirina * dpr;
  platno.height = visina * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  nevroni = [];
  PLASTI.forEach((stevilo, p) => {
    const x = 30 + (p * (sirina - 60)) / (PLASTI.length - 1);
    for (let i = 0; i < stevilo; i++) {
      const y = 20 + ((i + 0.5) * (visina - 40)) / stevilo;
      nevroni.push({ x, y, plast: p, sij: 0, zamik: Math.random() * Math.PI * 2 });
    }
  });
  signali = [];
}

// Vrne vse nevrone v določeni plasti
const vPlasti = (p) => nevroni.filter((n) => n.plast === p);

// Pošlji signal iz nevrona n v nekaj naključnih nevronov naslednje plasti
function sprozi(n, moc = 1) {
  n.sij = 1;
  const naslednji = vPlasti(n.plast + 1);
  for (const cilj of naslednji) {
    if (Math.random() < 0.28 * moc) {
      signali.push({ od: n, do: cilj, napredek: 0, hitrost: 0.012 + Math.random() * 0.02 });
    }
  }
}

// Ko asistent govori: vsi vhodni nevroni hkrati
window.nevronskiIzbruh = function () {
  vPlasti(0).forEach((n) => sprozi(n, 2.5));
};

function narisi(cas) {
  ctx.clearRect(0, 0, sirina, visina);

  // 1. Tanke povezave med plastmi
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(31, 182, 255, 0.08)";
  ctx.beginPath();
  for (const a of nevroni) {
    for (const b of vPlasti(a.plast + 1)) {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
  }
  ctx.stroke();

  // 2. Signali: svetla sled po povezavi
  for (const s of signali) {
    s.napredek += s.hitrost;
    const x = s.od.x + (s.do.x - s.od.x) * s.napredek;
    const y = s.od.y + (s.do.y - s.od.y) * s.napredek;
    const rep = Math.max(0, s.napredek - 0.15);
    const rx = s.od.x + (s.do.x - s.od.x) * rep;
    const ry = s.od.y + (s.do.y - s.od.y) * rep;

    const gradient = ctx.createLinearGradient(rx, ry, x, y);
    gradient.addColorStop(0, "rgba(31, 182, 255, 0)");
    gradient.addColorStop(1, "rgba(127, 224, 255, 0.9)");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Signal je prispel: nevron zasveti in (morda) pošlje naprej
    if (s.napredek >= 1) {
      if (s.do.sij < 0.5) sprozi(s.do, 0.9);
      else s.do.sij = 1;
    }
  }
  signali = signali.filter((s) => s.napredek < 1);
  if (signali.length > 400) signali.splice(0, signali.length - 400); // ne preveč naenkrat

  // 3. Nevroni: krogci, ki svetijo in počasi ugašajo
  for (const n of nevroni) {
    const utrip = 0.15 + 0.1 * Math.sin(cas / 700 + n.zamik);
    const svetlost = Math.max(utrip, n.sij);
    const r = 3 + svetlost * 4;

    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(31, 182, 255, ${svetlost * 0.25})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(233, 251, 255, ${0.3 + svetlost * 0.7})`;
    ctx.fill();

    n.sij *= 0.96; // ugašanje
  }

  // 4. Vhodni nevroni se občasno sami sprožijo
  if (Math.random() < 0.06) {
    const vhod = vPlasti(0);
    sprozi(vhod[Math.floor(Math.random() * vhod.length)]);
  }

  if (!mirno) requestAnimationFrame(narisi);
}

// Če ima uporabnik v sistemu izklopljene animacije, narišemo samo mirno sliko
const mirno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const opazovalec = new ResizeObserver(() => { postavi(); if (mirno) narisi(0); });
opazovalec.observe(platno);

postavi();
requestAnimationFrame(narisi);
