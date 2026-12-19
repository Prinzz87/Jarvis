/*
  DELOVANJE STRANI (script.js)
  ----------------------------
  Tu je JavaScript koda, ki stran "oživi". Razdeljena je na dele:
    1. nastavitve in pomožne funkcije
    2. radar na sredini (narisan s kodo)
    3. ura, datum in ravnilo z dnevi
    4. vreme (brezplačni Open-Meteo, brez ključa)
    5. sistem, shramba, energija, omrežje
    6. povezave, novice, beležka, projekt
    7. glas in ukazi
    8. okrogli gumbi spodaj
*/

// ================================================================
// 1. NASTAVITVE: tukaj lahko spreminjaš stvari po svoje
// ================================================================
const NASTAVITVE = {
  imeAsistenta: "JARVIS",
  nagovor: "Dino",     // kako te asistent nagovarja
  kraj: "Kranj",
  sirina: 46.24,      // zemljepisna širina kraja
  dolzina: 14.36,     // zemljepisna dolžina kraja
  jezik: "en-GB",     // britanska angleščina (za slovenščino: "sl-SI")
  // Kateri glas bere odgovore v Claudu: "buttery", "airy", "glassy", "rounded"
  // ali "brskalnik" (vgrajeni glas Windows, npr. Microsoft Ryan).
  // Vse preposlušaš z ukazom: voices
  glas: "airy",
  // Glas na netu (GitHub Pages), kjer Claudovih glasov ni: "zenski" ali "moski"
  glasNaNetu: "zenski",
};

// Navodila za Clauda: kakšen značaj ima Jarvis, ko se pogovarja.
// Claude dobi ta opis pred vsakim vprašanjem. Spremeni ga po svoje!
const ZNACAJ = `You are JARVIS, a friendly, relaxed assistant and a good friend.
Call the user Dino and talk casually, like a colleague over coffee.
Answer in at most 3 short sentences, in plain spoken English with no lists,
no markdown and no emoji, because your answer is read aloud.
Dino is a design engineer who models die-casting tools in PTC Creo.`;

// Tvoje hitre povezave. Dodaj ali zbriši vrstico po želji.
const POVEZAVE = [
  ["Google", "https://www.google.com"],
  ["YouTube", "https://www.youtube.com"],
  ["GitHub", "https://github.com"],
  ["Gmail", "https://mail.google.com"],
  ["Wikipedia", "https://en.wikipedia.org"],
  ["Facebook", "https://www.facebook.com"],
  ["Instagram", "https://www.instagram.com"],
  ["Netflix", "https://www.netflix.com"],
  ["Spotify", "https://open.spotify.com"],
  ["Maps", "https://maps.google.com"],
  ["ChatGPT", "https://chatgpt.com"],
  ["Claude", "https://claude.ai"],
];

// Kratka pomožna funkcija: poišče element na strani po njegovem id
const $ = (id) => document.getElementById(id);

const dvomestno = (n) => String(n).padStart(2, "0");

// Nastavi, koliko kroga je "napolnjenega" (delez od 0 do 1)
function napolniKrog(krog, delez) {
  const obseg = 2 * Math.PI * krog.getAttribute("r");
  krog.style.strokeDasharray = obseg;
  krog.style.strokeDashoffset = obseg * (1 - Math.max(0, Math.min(1, delez)));
}

// Varno shranjevanje v brskalnik (včasih ni dovoljeno, zato try/catch)
function shrani(kljuc, vrednost) {
  try { localStorage.setItem("jarvis-" + kljuc, vrednost); } catch (e) {}
}
function preberi(kljuc) {
  try { return localStorage.getItem("jarvis-" + kljuc); } catch (e) { return null; }
}

$("ime").textContent = NASTAVITVE.imeAsistenta;
$("kraj").textContent = NASTAVITVE.kraj;


// ================================================================
// 2. RADAR NA SREDINI
//    Središče je v točki (500, 360). Koti so v stopinjah:
//    0° = desno, 90° = spodaj, 180° = levo, 270° = zgoraj.
// ================================================================
const CX = 500, CY = 360;

// Točka na krogu s polmerom r pod kotom kot
function tocka(r, kot) {
  const rad = (kot * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

// Pot (lok) po krogu od kota a0 do kota a1
function lok(r, a0, a1) {
  const [x0, y0] = tocka(r, a0);
  const [x1, y1] = tocka(r, a1);
  const velik = a1 - a0 > 180 ? 1 : 0;
  return `M${x0} ${y0} A${r} ${r} 0 ${velik} 1 ${x1} ${y1}`;
}

// Ploskev v obliki pahljače med dvema polmeroma
function pahljaca(r0, r1, a0, a1) {
  const [x0, y0] = tocka(r1, a0);
  const [x1, y1] = tocka(r1, a1);
  const [x2, y2] = tocka(r0, a1);
  const [x3, y3] = tocka(r0, a0);
  return `M${x0} ${y0} A${r1} ${r1} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 0 0 ${x3} ${y3} Z`;
}

// Kratke črtice okoli kroga
function crtice(r, stevilo, dolzina, vsakaDolga) {
  let s = "";
  for (let i = 0; i < stevilo; i++) {
    const dolga = i % vsakaDolga === 0;
    const [x1, y1] = tocka(r, (i * 360) / stevilo);
    const [x2, y2] = tocka(r + (dolga ? dolzina * 1.8 : dolzina), (i * 360) / stevilo);
    s += `<line class="crt${dolga ? " d" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }
  return s;
}

// Diagnostični trakovi v levi in desni pahljači.
// Vsak ima ime, kote in polmer. Vrednosti nastavi del 5.
const TRAKOVI = [
  { id: "fps",     ime: "Frame rate",   a0: 148, a1: 212, r: 372 },
  { id: "pomnil",  ime: "Memory",       a0: 148, a1: 212, r: 408 },
  { id: "baterija",ime: "Energy",       a0: 148, a1: 212, r: 444 },
  { id: "dan",     ime: "Day progress", a0: -32, a1: 32,  r: 372 },
  { id: "hramba",  ime: "Storage",      a0: -32, a1: 32,  r: 408 },
  { id: "hitrost", ime: "Network",      a0: -32, a1: 32,  r: 444 },
];

function narisiRadar() {
  let s = `
    <defs>
      <linearGradient id="zarek-barva" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#1fb6ff" stop-opacity="0"/>
        <stop offset="1" stop-color="#1fb6ff" stop-opacity=".55"/>
      </linearGradient>
    </defs>`;

  // Leva in desna pahljača (ozadje diagnostike)
  s += `<path class="ploskev" d="${pahljaca(345, 470, 144, 216)}"/>`;
  s += `<path class="ploskev" d="${pahljaca(345, 470, -36, 36)}"/>`;
  const [lx, ly] = tocka(484, 216);
  const [dx, dy] = tocka(484, 36);
  // (desni naslov je spodaj, ker so napisi desnih trakov zgoraj)
  s += `<text class="naslov" x="${lx}" y="${ly}" text-anchor="middle">SYSTEM DIAGNOSTICS</text>`;
  s += `<text class="naslov" x="${dx}" y="${dy + 14}" text-anchor="middle">LIVE STATUS</text>`;

  // Trakovi: temno ozadje + svetel del, ki ga kasneje podaljšamo
  for (const t of TRAKOVI) {
    s += `<path class="t" d="${lok(t.r, t.a0, t.a1)}" stroke-width="20" style="stroke:rgba(31,182,255,.12)"/>`;
    s += `<path class="sd" id="trak-${t.id}" d="${lok(t.r, t.a0, t.a0 + 0.1)}" stroke-width="20"/>`;
    // Napisi so zloženi pod pahljačo (levo) oziroma nad njo (desno)
    const levo = t.a0 > 90;
    const i = TRAKOVI.filter((x) => (x.a0 > 90) === levo).indexOf(t);
    const x = levo ? 190 : 810;
    const y = levo ? 660 + i * 20 : 58 + i * 20;
    s += `<text x="${x}" y="${y}" text-anchor="middle" id="napis-${t.id}">${t.ime}</text>`;
  }

  // Zunanji tanki krogi
  s += `<circle class="t" cx="${CX}" cy="${CY}" r="340"/>`;
  s += `<circle class="t" cx="${CX}" cy="${CY}" r="322"/>`;

  // Vrteči se obroč s črticami
  s += `<g class="vrti" style="animation:vrtenje 90s linear infinite">${crtice(300, 120, 8, 10)}</g>`;

  // Debel prekinjen obroč, vrti se v nasprotno smer
  s += `<circle class="sd vrti" cx="${CX}" cy="${CY}" r="280" stroke-dasharray="160 40 30 40 80 60" style="animation:vrtenje 30s linear infinite reverse"/>`;

  // Lok z uro na vrhu
  s += `<path class="bel" d="${lok(250, 230, 310)}"/>`;
  s += `<text class="ura-txt" id="radar-ura" x="${CX}" y="${CY - 205}" text-anchor="middle">00:00</text>`;
  const [nx, ny] = tocka(318, 270);
  s += `<text class="naslov" x="${nx}" y="${ny + 5}" text-anchor="middle">N</text>`;

  s += `<circle class="t" cx="${CX}" cy="${CY}" r="232"/>`;
  s += `<circle class="s vrti" cx="${CX}" cy="${CY}" r="215" stroke-dasharray="4 10" style="animation:vrtenje 50s linear infinite"/>`;

  // Radarska mreža: križ in krogi
  s += `<line class="t" x1="${CX - 200}" y1="${CY}" x2="${CX + 200}" y2="${CY}"/>`;
  s += `<line class="t" x1="${CX}" y1="${CY - 200}" x2="${CX}" y2="${CY + 200}"/>`;
  s += `<circle class="t" cx="${CX}" cy="${CY}" r="200"/>`;
  s += `<circle class="t" cx="${CX}" cy="${CY}" r="160"/>`;

  // Vrteči se radarski žarek
  s += `<g class="vrti" style="animation:vrtenje 4s linear infinite">
          <path class="zarek" d="M${CX} ${CY} L${tocka(200, -40).join(" ")} A200 200 0 0 1 ${CX + 200} ${CY} Z"/>
          <line class="crt d" x1="${CX}" y1="${CY}" x2="${CX + 200}" y2="${CY}"/>
        </g>`;
  s += `<g id="tarce"></g>`;

  // Notranji obroči in sekundni krog
  s += `<circle class="s" cx="${CX}" cy="${CY}" r="125" stroke-width="6" stroke-opacity=".5"/>`;
  s += `<circle class="bel" id="radar-sek" cx="${CX}" cy="${CY}" r="125" stroke-width="6" stroke-linecap="round" transform="rotate(-90 ${CX} ${CY})"/>`;
  s += `<g class="vrti" style="animation:vrtenje 12s linear infinite reverse">${crtice(100, 36, 7, 3)}</g>`;

  // Jedro s tremi segmenti
  s += `<circle class="jedro" cx="${CX}" cy="${CY}" r="72"/>`;
  s += `<g class="vrti" style="animation:vrtenje 20s linear infinite">`;
  for (const k of [0, 120, 240]) {
    s += `<path class="sd" d="${lok(52, k + 15, k + 105)}" stroke-width="12"/>`;
  }
  s += `</g>`;
  s += `<circle class="s" cx="${CX}" cy="${CY}" r="26"/>`;
  s += `<text class="naslov" x="${CX}" y="${CY + 5}" text-anchor="middle" id="radar-stanje">ON</text>`;

  $("radar").innerHTML = s;
}

narisiRadar();

// Nastavi dolžino diagnostičnega traku (delez od 0 do 1) in napis
function nastaviTrak(id, delez, besedilo) {
  const t = TRAKOVI.find((x) => x.id === id);
  const d = Math.max(0.005, Math.min(1, delez || 0));
  $("trak-" + id).setAttribute("d", lok(t.r, t.a0, t.a0 + (t.a1 - t.a0) * d));
  $("napis-" + id).textContent = t.ime + "  " + besedilo;
}

// Naključne "tarče" na radarju, ki se pojavijo in izginejo
function novaTarca() {
  const kot = Math.random() * 360;
  const r = 40 + Math.random() * 150;
  const [x, y] = tocka(r, kot);
  const pika = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  pika.setAttribute("cx", x);
  pika.setAttribute("cy", y);
  pika.setAttribute("r", 5);
  pika.setAttribute("style", "fill:#e9fbff;filter:drop-shadow(0 0 6px #1fb6ff);transition:opacity 2s");
  $("tarce").appendChild(pika);
  setTimeout(() => { pika.style.opacity = 0; }, 1200);
  setTimeout(() => pika.remove(), 3300);
}
setInterval(novaTarca, 1500);


// ================================================================
// 3. URA, DATUM IN RAVNILO Z DNEVI
// ================================================================
function posodobiUro() {
  const zdaj = new Date();
  const ura = dvomestno(zdaj.getHours()) + ":" + dvomestno(zdaj.getMinutes());

  $("radar-ura").textContent = ura;
  $("mala-ura").textContent = ura;
  $("mala-sek").textContent = dvomestno(zdaj.getSeconds());
  napolniKrog($("radar-sek"), zdaj.getSeconds() / 60);

  $("mesec").textContent = zdaj.toLocaleDateString("en-GB", { month: "long" });
  $("dan-st").textContent = dvomestno(zdaj.getDate());
  $("dan-ime").textContent = zdaj.toLocaleDateString("en-GB", { weekday: "long" });

  const dniVMesecu = new Date(zdaj.getFullYear(), zdaj.getMonth() + 1, 0).getDate();
  napolniKrog($("dan-lok"), zdaj.getDate() / dniVMesecu);

  // Koliko dneva je že minilo
  const minute = zdaj.getHours() * 60 + zdaj.getMinutes();
  nastaviTrak("dan", minute / 1440, Math.round((minute / 1440) * 100) + "%");
}

function narisiRavnilo() {
  const zdaj = new Date();
  const dni = new Date(zdaj.getFullYear(), zdaj.getMonth() + 1, 0).getDate();
  $("ravnilo").style.setProperty("--dni", dni);
  let s = "";
  for (let d = 1; d <= dni; d++) {
    s += `<span${d === zdaj.getDate() ? ' class="danes"' : ""}>${dvomestno(d)}</span>`;
  }
  $("ravnilo").innerHTML = s;
}

posodobiUro();
narisiRavnilo();
setInterval(posodobiUro, 1000);
setInterval(narisiRavnilo, 60 * 1000);


// ================================================================
// 4. VREME (Open-Meteo: https://open-meteo.com, brezplačno, brez ključa)
// ================================================================

// Open-Meteo vrne številko vremena. Tu jo prevedemo v besede.
const OPISI_VREMENA = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Freezing fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain",
  66: "Freezing rain", 67: "Heavy freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Showers", 81: "Heavy showers", 82: "Violent showers",
  85: "Snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Severe thunderstorm with hail",
};

let zadnjeVreme = null; // shranimo, da ga lahko asistent pove

async function naloziVreme() {
  const naslov =
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${NASTAVITVE.sirina}&longitude=${NASTAVITVE.dolzina}` +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto";
  try {
    const odgovor = await fetch(naslov);
    if (!odgovor.ok) throw new Error("Napaka " + odgovor.status);
    const c = (await odgovor.json()).current;
    zadnjeVreme = {
      temp: Math.round(c.temperature_2m),
      opis: OPISI_VREMENA[c.weather_code] || "Unknown",
    };
    $("temp").textContent = zadnjeVreme.temp + "°";
    $("opis").textContent = zadnjeVreme.opis;
    $("vreme-vec").textContent = `Humidity ${c.relative_humidity_2m}% · Wind ${Math.round(c.wind_speed_10m)} km/h`;
    napolniKrog($("temp-lok"), (zadnjeVreme.temp + 20) / 60); // lestvica od -20° do 40°
  } catch (napaka) {
    // V zaščitenem predogledu povezave navzven niso dovoljene
    $("opis").textContent = "Weather offline";
    $("vreme-vec").textContent = "Works when opened from your computer or GitHub Pages.";
    napolniKrog($("temp-lok"), 0);
  }
}

naloziVreme();
setInterval(naloziVreme, 15 * 60 * 1000); // osveži vsakih 15 minut


// ================================================================
// 5. SISTEM, SHRAMBA, ENERGIJA, OMREŽJE
//    Brskalnik ne pove vsega o računalniku, zato kažemo to, kar lahko izve.
// ================================================================
const zacetek = Date.now();
let steviloUkazov = 0;

// Sličice na sekundo (FPS): štejemo, kolikokrat se zaslon osveži v eni sekundi
let fps = 0, stevec = 0;
function stejSlicice() { stevec++; requestAnimationFrame(stejSlicice); }
requestAnimationFrame(stejSlicice);
setInterval(() => { fps = stevec; stevec = 0; }, 1000);

// Baterija (deluje v Chrome in Edge)
let baterija = null; // od 0 do 1
let polni = false;
if (navigator.getBattery) {
  navigator.getBattery().then((b) => {
    const posodobi = () => { baterija = b.level; polni = b.charging; };
    posodobi();
    b.addEventListener("levelchange", posodobi);
    b.addEventListener("chargingchange", posodobi);
  }).catch(() => {});
}

// Shramba, ki jo brskalnik da tej strani
let shrambaDelez = 0;
function velikost(bajti) {
  if (bajti > 1e9) return (bajti / 1e9).toFixed(1) + " GB";
  if (bajti > 1e6) return (bajti / 1e6).toFixed(1) + " MB";
  return Math.round(bajti / 1e3) + " KB";
}
if (navigator.storage && navigator.storage.estimate) {
  navigator.storage.estimate().then((e) => {
    shrambaDelez = e.usage / e.quota;
    $("shramba-upor").textContent = velikost(e.usage);
    $("shramba-prosto").textContent = velikost(e.quota - e.usage);
    $("shramba-trak").style.width = Math.max(2, shrambaDelez * 100) + "%";
  }).catch(() => {});
}

function posodobiSistem() {
  // Pomnilnik strani (samo v Chrome in Edge)
  const pom = performance.memory;
  const pomDelez = pom ? pom.usedJSHeapSize / pom.jsHeapSizeLimit : 0;

  // Omrežje (samo v Chrome in Edge)
  const mreza = navigator.connection;
  const dol = mreza && mreza.downlink ? mreza.downlink : null;
  const ping = mreza && mreza.rtt ? mreza.rtt : null;

  // Diagnostični trakovi na radarju
  nastaviTrak("fps", fps / 60, fps + " fps");
  nastaviTrak("pomnil", pomDelez * 4, pom ? velikost(pom.usedJSHeapSize) : "n/a");
  nastaviTrak("baterija", baterija ?? 0, baterija == null ? "n/a" : Math.round(baterija * 100) + "%");
  nastaviTrak("hramba", shrambaDelez * 20, (shrambaDelez * 100).toFixed(2) + "%");
  nastaviTrak("hitrost", dol ? dol / 10 : 0, dol ? dol + " Mb/s" : "n/a");

  // Levi stolpec
  $("energija").textContent = baterija == null ? "n/a" : Math.round(baterija * 100) + "%";
  napolniKrog($("energija-lok"), baterija ?? 0);
  $("mreza-dol").textContent = dol ? dol + " Mb" : "n/a";
  $("mreza-ping").textContent = ping != null ? ping + " ms" : "n/a";
  const sek = Math.floor((Date.now() - zacetek) / 1000);
  $("cas-dela").textContent = Math.floor(sek / 60) + " min " + dvomestno(sek % 60) + " s";
  $("omrezje").textContent = navigator.onLine ? "Online" : "Offline";
  $("st-ukazov").textContent = steviloUkazov;

  // Desna plošča "System": trakovi z odstotki
  const vrstice = [
    ["Frame rate", Math.min(100, (fps / 60) * 100), fps + " fps"],
    ["Memory", pomDelez * 100, pom ? velikost(pom.usedJSHeapSize) : "n/a"],
    ["CPU cores", Math.min(100, (navigator.hardwareConcurrency || 0) * 6.25), (navigator.hardwareConcurrency || "n/a") + ""],
    ["Battery", (baterija ?? 0) * 100, baterija == null ? "n/a" : Math.round(baterija * 100) + "%" + (polni ? " ⚡" : "")],
  ];
  $("sistem").innerHTML = vrstice.map(([ime, odst, besedilo]) =>
    `<div class="sis"><span>${ime}</span><b>${besedilo}</b><div class="trak"><i style="width:${Math.max(2, odst)}%"></i></div></div>`
  ).join("");
}

posodobiSistem();
setInterval(posodobiSistem, 1000);


// ================================================================
// 6. POVEZAVE, NOVICE, BELEŽKA, PROJEKT
// ================================================================

// Hitre povezave
$("povezave").innerHTML = POVEZAVE.map(([ime, url]) =>
  `<li><a href="${url}" target="_blank" rel="noopener">${ime}</a></li>`
).join("");

// Novice: najbolj brane novice s Hacker News (tehnologija, v angleščini)
async function naloziNovice() {
  try {
    const odgovor = await fetch("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8");
    const podatki = await odgovor.json();
    $("novice").innerHTML = "";
    for (const n of podatki.hits) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.textContent = n.title; // textContent je varen: besedila ne bere kot HTML
      a.href = n.url && n.url.startsWith("https://") ? n.url : "https://news.ycombinator.com/item?id=" + n.objectID;
      a.target = "_blank";
      a.rel = "noopener";
      li.appendChild(a);
      $("novice").appendChild(li);
    }
  } catch (e) {
    $("novice").innerHTML = "<li>News offline. Works when opened from your computer or GitHub Pages.</li>";
  }
}
naloziNovice();
setInterval(naloziNovice, 30 * 60 * 1000);

// Beležka: kar napišeš, se shrani v brskalnik
$("beleska").value = preberi("beleska") || "";
$("beleska").addEventListener("input", () => shrani("beleska", $("beleska").value));

// Projekt: ime in napredek
$("projekt").value = preberi("projekt") || "";
$("projekt-napredek").value = preberi("napredek") || 25;
function posodobiProjekt() {
  $("projekt-odst").textContent = $("projekt-napredek").value + "%";
  shrani("projekt", $("projekt").value);
  shrani("napredek", $("projekt-napredek").value);
}
posodobiProjekt();
$("projekt").addEventListener("input", posodobiProjekt);
$("projekt-napredek").addEventListener("input", posodobiProjekt);


// ================================================================
// 7. GLAS IN UKAZI
// ================================================================

// Brskalnik ima več vgrajenih glasov. Poiščemo britanski moški glas,
// ki najbolj spominja na umirjenega butlerja.
// Vrstni red = prednost (prvi, ki ga najdemo, zmaga).
const ZELENI_GLASOVI = NASTAVITVE.glasNaNetu === "zenski" ? [
  "Microsoft Sonia",         // Windows / Edge (naravni britanski ženski glas)
  "Microsoft Libby",         // Windows / Edge
  "Microsoft Hazel",         // Windows
  "Google UK English Female",// Chrome
  "Microsoft Zira",          // Windows (ameriški)
  "Serena",                  // Mac / iPhone
] : [
  "Microsoft Ryan",          // Windows / Edge (naravni glas, zelo dober)
  "Microsoft Thomas",        // Windows / Edge
  "Google UK English Male",  // Chrome
  "Microsoft George",        // Windows
  "Daniel",                  // Mac / iPhone
  "Arthur",                  // Mac
];

let izbranGlas = null;

function izberiGlas() {
  const glasovi = speechSynthesis.getVoices();
  for (const ime of ZELENI_GLASOVI) {
    const g = glasovi.find((v) => v.name.includes(ime));
    if (g) { izbranGlas = g; return; }
  }
  izbranGlas = glasovi.find((v) => v.lang === "en-GB") || null; // rezerva
}

if ("speechSynthesis" in window) {
  izberiGlas();
  speechSynthesis.addEventListener("voiceschanged", izberiGlas); // glasovi se naložijo z zamikom
}

// ----------------------------------------------------------------
// POVEZAVA S CLAUDOM
// Ko stran odpreš v Claudu (kot artifact), dobi tri sposobnosti,
// ki tečejo na tvoji naročnini, brez API ključa:
//   claudeMozgani = pogovor s Claudom (sample)
//   claudeGlas    = Claudov glas, ki prebere odgovor (tts)
//   claudeNarek   = mikrofon, ki tvoj govor spremeni v besedilo (dictation)
// Na GitHub Pages teh ni (vrednost ostane null), zato Jarvis tam
// uporabi brskalnikov glas in mikrofon, kot prej.
// ----------------------------------------------------------------
let claudeMozgani = null;
let claudeGlas = null;
let glasPripravljen = Promise.resolve(null); // obljuba: počakamo, da se Claudov glas naloži
let claudeNarek = null;
const pogovor = []; // zgodovina pogovora, da si Claude zapomni prejšnja vprašanja

if (window.claude && window.claude.use) {
  window.claude.use("sample").then((s) => {
    claudeMozgani = s;
    if (s) odgovori(`Systems online, ${S()}. I am now connected to Claude. Ask me anything.`, true);
  });
  glasPripravljen = window.claude.use("tts").then((t) => { claudeGlas = t; return t; });
  window.claude.use("dictation").then((d) => { claudeNarek = d; if (d) pripraviNarek(d); });
}

// Vprašanje, ki ga Jarvis ne pozna kot ukaz, pošljemo Claudu
async function vprasajClauda(vprasanje) {
  pogovor.push({ role: "user", content: vprasanje });
  // Claude si ne zapomni ničesar sam, zato mu vsakič pošljemo:
  // značaj + trenutne podatke + zadnjih 10 sporočil pogovora
  const podatki = `Context: local time ${$("mala-ura").textContent}, city ${NASTAVITVE.kraj}` +
    (zadnjeVreme ? `, weather ${zadnjeVreme.temp} °C ${zadnjeVreme.opis}` : "") + ".";
  const sporocila = pogovor.slice(-10).map((m, i, vsa) =>
    i === vsa.length - 1 ? { role: "user", content: `${ZNACAJ}\n${podatki}\n\nUser: ${m.content}` } : m);
  if (sporocila[0].role === "assistant") sporocila.shift(); // pogovor se mora začeti z vprašanjem

  $("odgovor").textContent = "Thinking …";
  $("radar-stanje").textContent = "AI";
  try {
    const rezultat = await claudeMozgani(sporocila, {
      cache: false,
      onText: ({ text }) => { $("odgovor").textContent = text; }, // odgovor se izpisuje sproti
    });
    pogovor.push({ role: "assistant", content: rezultat.text });
    odgovori(rezultat.text);
  } catch (napaka) {
    pogovor.pop(); // vprašanje ni dobilo odgovora, zato ga odstranimo
    if (napaka && napaka.code === "rate_limited") odgovori(`I need a short pause, ${S()}. Please try again in a minute.`);
    else odgovori(`I could not reach Claude just now, ${S()}.`);
  } finally {
    $("radar-stanje").textContent = "ON";
  }
}

// Asistent odgovori: napiše pod radar in izgovori na glas.
// tiho = true pomeni samo napiši, ne govori (npr. ob nalaganju strani).
function odgovori(besedilo, tiho) {
  $("odgovor").textContent = besedilo;
  if (window.nevronskiIzbruh) nevronskiIzbruh(); // nevronska mreža zasveti (neural.js)
  if (tiho) return;
  if (window.claude && NASTAVITVE.glas !== "brskalnik") {
    // Smo v Claudu: počakamo, da je Claudov glas pripravljen, in govorimo z njim.
    // Brskalnikov (moški) glas uporabimo samo, če Claudovega ni.
    glasPripravljen.then((t) => {
      if (!t) return govoriBrskalnik(besedilo);
      // Glas podamo pri vrstici (kot pri ukazu voices), da ga Claude zagotovo upošteva
      t.speak([{ text: besedilo, voice: NASTAVITVE.glas, language: NASTAVITVE.jezik.slice(0, 2) }]).catch(() => {});
    });
    return;
  }
  govoriBrskalnik(besedilo);
}

// Vgrajeni glas brskalnika (Windows), npr. Microsoft Ryan
function govoriBrskalnik(besedilo) {
  try {
    if ("speechSynthesis" in window) {
      const govor = new SpeechSynthesisUtterance(besedilo);
      govor.lang = NASTAVITVE.jezik;
      if (izbranGlas) govor.voice = izbranGlas;
      govor.rate = 1.05;  // hitrost: malo hitreje od običajnega
      govor.pitch = NASTAVITVE.glasNaNetu === "zenski" ? 1 : 0.9; // moški glas malo nižje
      speechSynthesis.cancel();
      speechSynthesis.speak(govor);
    }
  } catch (e) { /* govor ni na voljo, nič hudega */ }
}

function pozdravZaUro(ura) {
  if (ura < 5) return "Working late";
  if (ura < 12) return "Good morning";
  if (ura < 18) return "Good afternoon";
  return "Good evening";
}

const S = () => NASTAVITVE.nagovor; // kratica za "sir"

// SEZNAM UKAZOV. Nov ukaz dodaš tako, da dodaš nov blok.
// "besede" so besede, ki sprožijo ukaz, "naredi" pa kaj se zgodi.
const UKAZI = [
  {
    besede: ["hello", "hi", "hey", "jarvis"],
    naredi: () => odgovori(`${pozdravZaUro(new Date().getHours())}, ${S()}. How may I assist you?`),
  },
  {
    besede: ["time"],
    naredi: () => odgovori(`It is ${$("mala-ura").textContent}, ${S()}.`),
  },
  {
    besede: ["date", "day", "today"],
    naredi: () => odgovori(`Today is ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`),
  },
  {
    besede: ["weather", "temperature"],
    naredi: () => zadnjeVreme
      ? odgovori(`It is currently ${zadnjeVreme.temp} degrees in ${NASTAVITVE.kraj}, ${zadnjeVreme.opis.toLowerCase()}.`)
      : odgovori(`I'm afraid I can't reach the weather service at the moment, ${S()}.`),
  },
  {
    besede: ["status", "system", "diagnostics"],
    naredi: () => odgovori(`All systems are operational, ${S()}. Running at ${fps} frames per second` +
      (baterija == null ? "." : `, battery at ${Math.round(baterija * 100)} percent.`)),
  },
  {
    besede: ["note", "notes", "notepad"],
    naredi: () => { $("beleska").focus(); odgovori(`Notepad ready, ${S()}.`); },
  },
  {
    besede: ["fullscreen", "full"],
    naredi: () => celZaslon(),
  },
  {
    besede: ["thank", "thanks"],
    naredi: () => odgovori(`Always a pleasure, ${S()}.`),
  },
  {
    // Preposlušaj vse glasove, da izbereš svojega (nastavitev glas zgoraj)
    besede: ["voices", "voice"],
    naredi: () => preizkusiGlasove(),
  },
  {
    besede: ["help", "commands"],
    naredi: () => odgovori("Available commands: hello, time, date, weather, status, notes, voices, fullscreen and help." +
      (claudeMozgani ? " Anything else, just ask me in a full sentence." : "")),
  },
];

// Vsak Claudov glas se predstavi s svojim imenom, na koncu še brskalnikov glas
async function preizkusiGlasove() {
  const imena = ["buttery", "airy", "glassy", "rounded"];
  if (claudeGlas) {
    $("odgovor").textContent = "Voices: 1 buttery, 2 airy, 3 glassy, 4 rounded, 5 brskalnik. Pick one in NASTAVITVE.glas.";
    try {
      await claudeGlas.speak(imena.map((ime, i) => ({
        text: `Voice ${i + 1}, ${ime}. Good afternoon, ${S()}.`, voice: ime, language: "en",
      })));
    } catch (e) { return; } // poslušanje si prekinil
  }
  const shranjen = NASTAVITVE.glas;
  NASTAVITVE.glas = "brskalnik";
  odgovori(`Voice 5, the browser voice. Good afternoon, ${S()}.`);
  NASTAVITVE.glas = shranjen;
}

function izvediUkaz(besedilo) {
  const ukaz = besedilo.trim().toLowerCase();
  if (!ukaz) return;
  steviloUkazov++;

  // Razbij ukaz na posamezne besede in poišči ukaz, ki se ujema
  const besede = ukaz.split(/[^a-z]+/).filter(Boolean);

  // Daljši stavek (več kot 4 besede) je vprašanje za Clauda, če je povezan
  if (claudeMozgani && besede.length > 4) { vprasajClauda(besedilo.trim()); return; }

  const ujema = (b) => besede.some((w) => w === b || (b.length > 3 && w.startsWith(b)));
  const najden = UKAZI.find((u) => u.besede.some(ujema));

  if (najden) najden.naredi();
  else if (claudeMozgani) vprasajClauda(besedilo.trim()); // neznan ukaz: vprašaj Clauda
  else odgovori(`I'm not familiar with that command, ${S()}. Say help for a list.`);
}

// Pošiljanje z obrazcem (gumb Send ali tipka Enter)
$("ukaz-forma").addEventListener("submit", (e) => {
  e.preventDefault(); // prepreči, da bi se stran ponovno naložila
  izvediUkaz($("ukaz").value);
  $("ukaz").value = "";
});

// Cel zaslon
function celZaslon() {
  const p = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  if (p) p.catch(() => odgovori(`Full screen is not allowed here, ${S()}. Press F11 instead.`));
}

// Glasovni ukazi (mikrofon). Deluje v Chrome in Edge, ko stran odpreš neposredno.
const Prepoznava = window.SpeechRecognition || window.webkitSpeechRecognition;

// Claudov narek: med poslušanjem zbiramo izgovorjene stavke,
// ko se poslušanje konča, celotno besedilo pošljemo kot ukaz.
let narekBesedilo = "";
let narekPoslusa = false;

function pripraviNarek(d) {
  const gumb = () => document.querySelector('[data-ukaz="VOICE"]');
  d.onPartial(({ text }) => { $("odgovor").textContent = (narekBesedilo + " " + text).trim() + " …"; });
  d.onFinal(({ text }) => { narekBesedilo = (narekBesedilo + " " + text).trim(); });
  d.onState(({ state }) => {
    narekPoslusa = state === "listening";
    if (gumb()) gumb().classList.toggle("aktiven", narekPoslusa);
    $("radar-stanje").textContent = narekPoslusa ? "REC" : "ON";
    if (!narekPoslusa && narekBesedilo) { // poslušanje končano: izvedi, kar si rekel
      const besedilo = narekBesedilo;
      narekBesedilo = "";
      izvediUkaz(besedilo);
    }
  });
}

function poslusaj(gumb) {
  if (claudeNarek) {
    // Drugi klik na gumb Voice ustavi poslušanje
    if (narekPoslusa) { claudeNarek.stop().catch(() => {}); return; }
    if (claudeGlas) claudeGlas.stop(); // Jarvis utihne, ko začneš govoriti
    narekBesedilo = "";
    $("odgovor").textContent = "Listening … press Voice again when you are done.";
    claudeNarek.start().catch((napaka) => {
      if (napaka && napaka.code === "not_granted") odgovori(`The microphone is switched off for me, ${S()}. Please type instead.`);
    });
    return;
  }
  if (!Prepoznava) {
    odgovori("Voice commands are not supported in this browser. Try Chrome or Edge.");
    return;
  }
  const poslusalec = new Prepoznava();
  poslusalec.lang = NASTAVITVE.jezik;
  poslusalec.onstart = () => { gumb.classList.add("aktiven"); $("radar-stanje").textContent = "REC"; };
  poslusalec.onend = () => { gumb.classList.remove("aktiven"); $("radar-stanje").textContent = "ON"; };
  poslusalec.onresult = (e) => izvediUkaz(e.results[0][0].transcript);
  poslusalec.onerror = () => odgovori("The microphone is blocked here. Open the page directly in your browser and allow the microphone.");
  try { poslusalec.start(); } catch (e) { poslusalec.onerror(); }
}


// ================================================================
// 8. OKROGLI GUMBI SPODAJ
//    Vsak gumb ima ime, ikono (SVG pot) in ukaz, ki ga sproži.
// ================================================================
const GUMBI = [
  ["Hello",   "hello",   '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>'],
  ["Time",    "time",    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'],
  ["Date",    "date",    '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
  ["Weather", "weather", '<circle cx="9" cy="9" r="4"/><path d="M9 1v2M1 9h2M3.3 3.3l1.4 1.4M8 20h10a4 4 0 0 0 0-8 6 6 0 0 0-11 2 3 3 0 0 0 1 6Z"/>'],
  ["Voice",   "VOICE",   '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'],
  ["Status",  "status",  '<path d="M2 12h4l3-8 4 16 3-8h6"/>'],
  ["Notes",   "notes",   '<path d="M4 20h4L20 8l-4-4L4 16v4ZM14 6l4 4"/>'],
  ["Screen",  "fullscreen", '<path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/>'],
  ["Help",    "help",    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>'],
];

$("gumbi").innerHTML = GUMBI.map(([ime, ukaz, ikona]) => `
  <div class="celica">
    <button class="okrogel" data-ukaz="${ukaz}" aria-label="${ime}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ikona}</svg>
      <span>${ime}</span>
    </button>
  </div>`).join("");

document.querySelectorAll(".okrogel").forEach((gumb) => {
  gumb.addEventListener("click", () => {
    if (gumb.dataset.ukaz === "VOICE") poslusaj(gumb);
    else izvediUkaz(gumb.dataset.ukaz);
  });
});
