/*
  NEVRONSKA MREŽA (neural.js)
  ---------------------------
  Animacija "pogled v notranjost nevronske mreže":
  - plasti so pokončni stolpci (plošče) z oznako in oštevilčenimi nevroni
  - nevroni sosednjih plasti so povezani z mehkimi krivuljami
    v rdečih, roza, oranžnih in belih odtenkih
  - krivulje se rahlo zibljejo, po njih potujejo svetleči signali
  - ko signal pride do nevrona, ta zasveti in pošlje signale naprej
  Ko asistent odgovori, mreža močno zasveti (funkcija nevronskiIzbruh).
*/

const platno = document.getElementById("nevroni");
const ctx = platno.getContext("2d");

// Plasti: ime stolpca in število nevronov v njem (spremeni po želji)
const PLASTI = [
  ["L1 (Sensors)", 14],
  ["L2 (Energy)", 20],
  ["L3 (Memory)", 24],
  ["L4 (Logic)", 20],
  ["L5 (Output)", 10],
  ["L6 (Voice)", 8],
];

// Barve povezav: rdeča, roza, oranžna, bela, vijolična (R, G, B)
const BARVE = [
  [255, 42, 77],
  [255, 92, 138],
  [255, 170, 110],
  [255, 230, 238],
  [178, 92, 255],
  [60, 160, 255],
];

const POVEZAV_MED_PLASTMA = 110; // koliko krivulj je med dvema sosednjima plastema

// HITROSTI (manjša številka = počasneje)
const HITROST_SIGNALOV = 0.5;  // kako hitro potujejo svetle pike (1 = prvotna hitrost)
const HITROST_VALOV = 0.35;    // kako hitro se krivulje zvijajo
const VISINA_VALOV = 32;       // kako močno se krivulje zvijajo (v pikslih)
const MOC_SIJA = 0.25;         // kako močno zasvetijo krivulje ob signalu (0 = nič)
const MEHKOST_SIJA = 0.02;     // kako počasi se krivulja posvetli in potemni (manjše = mehkeje)

let stolpci = [];   // { x, y, s, v, ime } za vsako plast (pravokotna plošča)
let nevroni = [];   // { x, y, plast, st, sij }
let povezave = [];  // { a, b, barva, zamik, debelina }
let signali = [];   // { pov, napredek, hitrost }
let sirina = 0, visina = 0;

// Postavi stolpce, nevrone in povezave glede na velikost platna
function postavi() {
  const dpr = window.devicePixelRatio || 1;
  sirina = platno.clientWidth;
  visina = platno.clientHeight;
  platno.width = sirina * dpr;
  platno.height = visina * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  stolpci = [];
  nevroni = [];
  const sirinaStolpca = Math.min(64, sirina / (PLASTI.length * 2.6));
  PLASTI.forEach(([ime, stevilo], p) => {
    const cx = 20 + sirinaStolpca / 2 + (p * (sirina - 40 - sirinaStolpca)) / (PLASTI.length - 1);
    // stolpci so različno visoki in malo zamaknjeni, kot v prostoru
    const zamik = [16, 6, 0, 10, 24][p % 5];
    const y = 22 + zamik;
    const v = visina - 30 - zamik * 1.6;
    stolpci.push({ x: cx - sirinaStolpca / 2, y, s: sirinaStolpca, v, ime });
    for (let i = 0; i < stevilo; i++) {
      const ny = y + 14 + ((i + 0.5) * (v - 18)) / stevilo;
      nevroni.push({ x: cx, y: ny, plast: p, st: i + 1, sij: 0 });
    }
  });

  // Naključne krivulje med sosednjimi plastmi
  povezave = [];
  for (let p = 0; p < PLASTI.length - 1; p++) {
    const leva = vPlasti(p), desna = vPlasti(p + 1);
    for (let k = 0; k < POVEZAV_MED_PLASTMA; k++) {
      povezave.push({
        a: leva[Math.floor(Math.random() * leva.length)],
        b: desna[Math.floor(Math.random() * desna.length)],
        barva: BARVE[Math.floor(Math.random() * BARVE.length)],
        zamik: Math.random() * Math.PI * 2,   // vsaka krivulja začne valovati drugje
        zamik2: Math.random() * Math.PI * 2,
        frekvenca: 0.6 + Math.random() * 0.8,  // in valovi s svojo hitrostjo
        debelina: 0.6 + Math.random() * 1.6,
      });
    }
  }
  signali = [];
}

// Vrne vse nevrone v določeni plasti
function vPlasti(p) { return nevroni.filter((n) => n.plast === p); }

// Kontrolni točki krivulje se ves čas mehko premikata, vsaka po svojem
// sinusnem valu. Zato se krivulja zvezno (brez skokov) zvija kot vrv v vodi.
function krivulja(pov, cas) {
  const { a, b } = pov;
  const dx = (b.x - a.x) * 0.55;
  const t = (cas / 1000) * HITROST_VALOV * pov.frekvenca;
  const val1 = Math.sin(t + pov.zamik) * VISINA_VALOV;
  const val2 = Math.sin(t * 1.3 + pov.zamik2) * VISINA_VALOV;
  const nagib = Math.sin(t * 0.7 + pov.zamik2) * dx * 0.25; // malo tudi levo-desno
  return [a.x, a.y, a.x + dx + nagib, a.y + val1, b.x - dx + nagib, b.y + val2, b.x, b.y];
}

// Točka na krivulji pri deležu t (0 = začetek, 1 = konec)
function tockaNaKrivulji(k, t) {
  const u = 1 - t;
  return [
    u * u * u * k[0] + 3 * u * u * t * k[2] + 3 * u * t * t * k[4] + t * t * t * k[6],
    u * u * u * k[1] + 3 * u * u * t * k[3] + 3 * u * t * t * k[5] + t * t * t * k[7],
  ];
}

// Nevron zasveti in pošlje signale po nekaj svojih povezavah naprej
function sprozi(n, moc = 1) {
  n.sij = 1;
  for (const pov of povezave) {
    if (pov.a === n && Math.random() < 0.3 * moc) {
      signali.push({ pov, napredek: 0, hitrost: (0.008 + Math.random() * 0.014) * HITROST_SIGNALOV });
    }
  }
}

// Ko asistent govori: vsi vhodni nevroni hkrati
window.nevronskiIzbruh = function () {
  vPlasti(0).forEach((n) => sprozi(n, 2.2));
};

function narisi(cas) {
  ctx.clearRect(0, 0, sirina, visina);

  // 1. Plošče stolpcev z oznako zgoraj
  ctx.font = "600 11px Rajdhani, sans-serif";
  for (const s of stolpci) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    ctx.fillRect(s.x, s.y, s.s, s.v);
    ctx.strokeStyle = "rgba(255, 200, 215, 0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.s, s.v);
    ctx.fillStyle = "rgba(255, 225, 232, 0.85)";
    ctx.fillText(s.ime, s.x, s.y - 6);
  }

  // 2. Krivulje: svetloba se sešteva (način "lighter"), zato žarijo
  ctx.globalCompositeOperation = "lighter";
  for (const pov of povezave) {
    const k = krivulja(pov, cas);
    // Svetlost krivulje se ne spremeni naenkrat, ampak se ji počasi približuje.
    // Zato ni utripanja, ampak mehko žarenje.
    const cilj = Math.max(pov.a.sij, pov.b.sij);
    pov.svet = (pov.svet || 0) + (cilj - (pov.svet || 0)) * MEHKOST_SIJA;
    const [r, g, b] = pov.barva;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.2 + pov.svet * MOC_SIJA})`;
    ctx.lineWidth = pov.debelina;
    ctx.beginPath();
    ctx.moveTo(k[0], k[1]);
    ctx.bezierCurveTo(k[2], k[3], k[4], k[5], k[6], k[7]);
    ctx.stroke();
  }

  // 3. Signali: svetla pika z repom, ki potuje po krivulji
  for (const s of signali) {
    s.napredek += s.hitrost;
    const k = krivulja(s.pov, cas);
    const [r, g, b] = s.pov.barva;
    for (let i = 0; i < 6; i++) {
      const t = s.napredek - i * 0.025;
      if (t < 0 || t > 1) continue;
      const [x, y] = tockaNaKrivulji(k, t);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.8 - i * 0.13})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.2 - i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Signal je prispel: nevron zasveti in (morda) pošlje naprej
    if (s.napredek >= 1) {
      if (s.pov.b.sij < 0.4) sprozi(s.pov.b, 0.5);
      else s.pov.b.sij = 1;
    }
  }
  signali = signali.filter((s) => s.napredek < 1);
  if (signali.length > 300) signali.splice(0, signali.length - 300); // ne preveč naenkrat
  ctx.globalCompositeOperation = "source-over";

  // 4. Nevroni: majhne pike s številko, aktivni dobijo vijoličen obroč
  ctx.font = "9px Rajdhani, sans-serif";
  for (const n of nevroni) {
    const s = stolpci[n.plast];
    if (n.sij > 0.25) {
      ctx.strokeStyle = `rgba(190, 110, 255, ${n.sij})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 240, 245, ${0.35 + n.sij * 0.65})`;
    ctx.fillRect(n.x - 2, n.y - 1.5, 4, 3);
    if (s.s > 40) { // številke samo, če je stolpec dovolj širok
      ctx.fillStyle = "rgba(255, 210, 222, 0.4)";
      ctx.fillText(String(n.st), s.x + 4, n.y + 3);
    }
    n.sij *= 1 - 0.035 * HITROST_SIGNALOV; // ugašanje (počasneje, če so signali počasni)
  }

  // 5. Vhodni nevroni se občasno sami sprožijo
  if (Math.random() < 0.04 * HITROST_SIGNALOV) {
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
