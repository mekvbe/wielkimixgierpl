/* Przebieg meczu Szczurów po stronie gospodarza: node tests/szczury-gra.cjs
   Prawdziwe moduły gry, sztuczny zegar i sieć. Bez przeglądarki. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const D = path.join(__dirname, "../szczury");
const okno = {}; okno.window = okno;
const ctx = vm.createContext(Object.assign(okno, {console, crypto: globalThis.crypto, Math, JSON, Date, matchMedia: () => ({matches: false})}));
for (const f of ["silnik", "postacie", "film", "sceny", "gra"]) vm.runInContext(fs.readFileSync(path.join(D, f + ".js"), "utf8"), ctx, {filename: f + ".js"});
const Z = okno.SZCZURY, kopia = x => JSON.parse(JSON.stringify(x));
const NICKI = ["Ala", "Bartek", "Ala 2", "Celina", "Darek", "Ewa", "Franek", "Gosia", "Hubert", "Iga"];

function pokoj(n, sz) {
  const p = {stan: {app: "sz", cfg: {sz: Object.assign({tryb: "C", poziom: 1, tempo: "norm", bots: 0}, sz)}, roster: NICKI.slice(0, n).map((name, av) => ({name, av})), sz: {phase: "setup"}}, sciezka: [], offline: new Set()};
  p.G = okno.SZCZURY_GRA({S: () => p.stan, avIdx: v => v, clamp: (t, k) => String(t).slice(0, k), newBattle() {}, cue() {}, quiet() {}, changed() { p.zmian = (p.zmian || 0) + 1; if (p.po) p.po(); }, czasPodium: () => 5000,
    polaczeni: () => new Set(p.stan.roster.map(r => r.name.toLowerCase()).filter(x => !p.offline.has(x)))});
  return p;
}
const los = a => a[Math.floor(Math.random() * a.length)];
// Losowy dozwolony ruch policzony tak jak telefon: z danych publicznych i własnej ręki.
function ruchTelefonu(p, i) {
  const u = kopia(p.G.publiczne()), ja = kopia(p.G.prywatne(i)).sz, w = u.w;
  assert.equal(ja.k, p.G.znacznik());
  if (u.try === "C") {
    const st = {board: Object.fromEntries(w.b), broken: w.br, open: w.o}, m = [];
    ja.reka.forEach((id, k) => Z.zagrania(st, i, id).forEach(a => m.push({k, p: a.p, m: a.m || 0, v: a.v})));
    return m.length && Math.random() < .93 ? los(m) : {k: Math.floor(Math.random() * ja.reka.length), p: -1};
  }
  const uz = Object.fromEntries(ja.uz.map(x => [x, 1])), g = {n: u.pl.length, B: u.u.B, D: u.u.D, lim: u.u.lim, t: w.t, cat: w.cat, x: w.x, side: w.s, dest: w.de, built: {"1": w.bu[0], "-1": w.bu[1]}, got: !!w.got, wrong: w.wr, flow: w.fl, gold: null, watched: w.wa, start: w.st};
  const opcje = []; for (const d of [1, -1]) for (const id of Z.wybory(g, uz, w.wa.includes(i), d)) opcje.push({id, d, mark: null});
  const jazda = opcje.filter(o => ["drive", "rush", "build"].includes(o.id)), v = Object.assign({}, Math.random() < .7 && jazda.length ? los(jazda) : los(opcje));
  if (!uz.mark && Math.random() < .15) { const c = u.pl.map((_, j) => j).filter(j => j !== i && !w.wa.includes(j)); if (c.length) v.mark = los(c); }
  // Podgląd kosztu i pozycji na telefonie musi się zgadzać z wynikiem gospodarza.
  v.__koszt = Z.koszt(g, v.id); v.__plan = Z.plan(g, v.id, Z.kierunek(g, v.d));
  return v;
}
const wyslij = (p, i, q, v) => p.G.akcja(p.stan.roster.findIndex(r => r.name === p.stan.sz.players[i].name), q, v);
function doTury(p, jak) { let n = 0; while (p.stan.sz.phase === "film") { if (jak === "pomin") p.G.pomin(); else p.G.tick(250); if (++n > 600) assert.fail("film się nie kończy"); } }

/* Tajne dane podmieniamy na inne o tym samym kształcie. Publiczny pakiet ma się nie zmienić ani o bajt. */
function sprawdzPrywatnosc(p) {
  const s = p.stan.sz, pub = JSON.stringify(p.G.publiczne()), n = s.players.length, prawda = p.stan.sz;
  const pryw = s.players.map((_, i) => JSON.stringify(p.G.prywatne(i)));
  const odkryte = s.phase === "runda" || s.phase === "final" || s.film && s.film.kroki.slice(0, s.film.i + 1).some(k => k.s === "karty");
  if (odkryte) return 0;
  const inny = () => {
    const k = kopia(prawda), g = k.g;
    g.agents = Z.tasuj([...Array(n).keys()], Math.random).slice(0, (g.agents.length + 1) % 4);
    if (g.m === "C") {
      const serZnany = g.win && !(s.film && s.film.kroki.slice(0, s.film.i + 1).every(q => q.s !== "ser"));
      if (!serZnany) g.gold = (g.gold + 1) % 3;
      const pula = Z.tasuj(g.hands.flat().concat(g.deck), Math.random); g.hands = g.hands.map(h => pula.splice(0, h.length)); g.deck = pula;
      g.info = g.info.map(() => ({1: 1})); g.points = g.points.map(x => x + 3); k.sumy = k.sumy.map(x => x + 2); g.award = Array(n).fill(9);
    } else { g.gold = -g.gold; g.intel = g.intel.map(() => 1); g.used = g.used.map(() => ({calm: 1, noise: 1})); }
    if (k.film) g.win = !g.win; if (k.film) for (let i = k.film.i + 1; i < k.film.kroki.length; i++) k.film.kroki[i] = {s: "TAJNE", w: {tajne: 1}, dur: 1};
    return k;
  };
  p.stan.sz = inny();
  assert.equal(JSON.stringify(p.G.publiczne()), pub, "publiczny pakiet zależy od tajnych danych");
  // Pakiet gracza nie zależy od cudzych rąk, ról i wiedzy.
  for (let i = 0; i < n; i++) {
    const k = inny(), g = k.g, o = prawda.g; k.sumy = kopia(prawda.sumy); g.agents = Z.tasuj([...Array(n).keys()].filter(j => j !== i), Math.random).slice(0, 2); if (o.agents.includes(i)) g.agents.push(i);
    if (g.m === "C") { g.hands[i] = kopia(o.hands[i]); g.info[i] = kopia(o.info[i]); } else { g.used[i] = kopia(o.used[i]); g.intel[i] = o.intel[i]; }
    p.stan.sz = k; assert.equal(JSON.stringify(p.G.prywatne(i)), pryw[i], "pakiet gracza zawiera cudze dane");
  }
  p.stan.sz = prawda;
  return 1;
}

function mecz(n, tryb, opcje) {
  const o = Object.assign({}, opcje), p = pokoj(n, {tryb}); let prywatnych = 0, ruchow = 0, najw = 0;
  p.po = () => { najw = Math.max(najw, JSON.stringify(p.G.publiczne()).length); if (o.prywatnosc) prywatnych += sprawdzPrywatnosc(p); };
  p.G.start();
  const s0 = p.stan.sz; assert.equal(s0.phase, "role"); assert.equal(s0.players.length, n);
  for (let r = 1; ; r++) {
    let s = p.stan.sz;
    const starter = tryb === "C" ? s.g.starter : s.g.start;
    for (let i = 0; i < n; i++) { const q = p.G.znacznik(); wyslij(p, i, q, "gotowe"); wyslij(p, i, q, "gotowe"); }
    if (r === 1) { assert.equal(p.stan.sz.phase, "role", "mecz ruszył przed końcem losowania"); assert.equal(p.G.publiczne().lo, 1); for (let k = 0; k < 60 && p.stan.sz.phase === "role"; k++) p.G.tick(100); }
    assert.equal(p.stan.sz.phase, "tura"); assert.equal(p.G.tura(), starter);
    const byli = new Set(); let ost = null;
    while (p.stan.sz.phase === "tura") {
      s = p.stan.sz; const i = p.G.tura(), q = p.G.znacznik(), v = ruchTelefonu(p, i), przed = JSON.stringify(s.g), kot = s.g.cat, budzi = tryb === "C" && v.p !== -1 ? Z.halas(s.g.hands[i][v.k]) : 0;
      byli.add(i); ost = i;
      wyslij(p, (i + 1) % n, q, v); wyslij(p, i, "stary:1", v); wyslij(p, i, q, {k: 99, p: 3}); wyslij(p, i, q, {id: "hack", d: 1});
      if (tryb === "C") wyslij(p, i, q, {k: 0, p: Z.BAZA, m: 15});
      assert.equal(JSON.stringify(p.stan.sz.g), przed, "niedozwolony ruch zmienił stan");
      wyslij(p, i, q, v); ruchow++;
      assert.notEqual(p.G.znacznik(), q, "poprawny ruch odrzucony: " + JSON.stringify(v));
      const po = JSON.stringify(p.stan.sz.g); wyslij(p, i, q, v); wyslij(p, (i + 1) % n, p.G.znacznik(), v);
      assert.equal(JSON.stringify(p.stan.sz.g), po, "powtórzona akcja policzona dwa razy");
      if (tryb === "H" && !s.g.done) { assert.equal(s.g.cat, Math.max(0, Math.min(100, kot + v.__koszt)), "telefon pokazał inny koszt"); assert.deepEqual([s.g.x], [v.__plan.x], "telefon pokazał inne pole"); }
      if (tryb === "C") { assert.equal(s.g.cat, Math.max(0, Math.min(100, kot + budzi)), "telefon pokazał inny koszt"); if (s.g.cat >= 100) assert.ok(s.g.done && !s.g.win); }
      // Odświeżenie gospodarza w połowie animacji: stan wraca z kopii JSON.
      if (o.wznow && p.stan.sz.phase === "film") { p.G.tick(700); const f = JSON.stringify(p.stan.sz.g); p.stan.sz = kopia(p.stan.sz); assert.equal(JSON.stringify(p.stan.sz.g), f); }
      doTury(p, o.film);
      assert.equal(JSON.stringify(p.stan.sz.g), po, "animacja zmieniła stan gry");
    }
    s = p.stan.sz; assert.equal(byli.size, tryb === "C" ? byli.size : Math.min(n, s.g.t));
    if (tryb === "H") { assert.equal(s.phase, "final"); const w = kopia(p.G.publiczne().wy); assert.deepEqual(w.ag, kopia(s.g.agents)); return {p, ruchow, prywatnych, najw, win: w.win}; }
    assert.equal(s.phase, "runda"); assert.equal(p.G.publiczne().wy.powod, s.g.win ? "" : s.g.cat >= 100 ? "kot" : "karty"); assert.deepEqual(kopia(s.sumy), kopia(s.g.points));
    const sumy = kopia(s.sumy); p.G.tick(5000); p.G.pomin(); assert.deepEqual(kopia(p.stan.sz.sumy), sumy, "punkty policzone dwa razy");
    const nagrody = p.stan.sz.players.map((_, i) => p.G.prywatne(i).sz.nag); assert.ok(nagrody.every(x => Number.isInteger(x) && x >= 0));
    assert.equal(s.runda, r); p.G.dalej();
    if (r === 3) break;
    assert.equal(p.stan.sz.g.starter, (ost + 1) % n, "rundę zaczyna osoba po ostatnim ruchu");
    p.G.dalej(); assert.equal(p.stan.sz.runda, r + 1, "podwójne kliknięcie przeskoczyło rundę");
  }
  assert.equal(p.stan.sz.phase, "final"); const T = p.G.tabela(); assert.ok(T.every((x, i) => !i || T[i - 1].p >= x.p)); assert.ok(T.every(x => x.m === 1 + T.filter(y => y.p > x.p).length));
  assert.deepEqual(kopia(p.G.publiczne().podium), kopia(p.stan.sz.sumy));
  return {p, ruchow, prywatnych, najw};
}

const testy = {
  "pełne mecze 3–10 osób w obu trybach, z prywatnością pakietów": () => { let m = 0, pr = 0, b = 0; for (let n = 3; n <= 10; n++) for (const t of ["C", "H"]) for (let i = 0; i < (t === "C" ? 2 : 8); i++) { const x = mecz(n, t, {prywatnosc: true, film: i % 2 ? "pomin" : "", wznow: i % 2 === 0}); m += x.ruchow; pr += x.prywatnych; b = Math.max(b, x.najw); } assert.ok(b < 8000); return `${m} ruchów, ${pr} sprawdzonych pakietów, największy ${b} B`; },
  "pominięta i pełna animacja kończą się tym samym stanem": () => {
    for (const t of ["C", "H"]) for (let n = 3; n <= 10; n++) {
      const a = pokoj(n, {tryb: t}); a.G.start(); a.G.ruszaj();
      const b = pokoj(n, {tryb: t}); b.stan.sz = kopia(a.stan.sz);
      // Losowe dobieranie nie zależy od animacji, więc obie strony dostają te same ruchy.
      for (let k = 0; k < 40 && a.stan.sz.phase === "tura"; k++) { const i = a.G.tura(), v = ruchTelefonu(a, i); wyslij(a, i, a.G.znacznik(), v); wyslij(b, i, b.G.znacznik(), v); doTury(a, ""); doTury(b, "pomin"); assert.equal(JSON.stringify(a.G.publiczne()), JSON.stringify(b.G.publiczne())); assert.equal(JSON.stringify(a.stan.sz.g), JSON.stringify(b.stan.sz.g)); }
    }
  },
  "start tylko dla 3–10 osób, boty dopełniają do dziesięciu": () => {
    for (const [n, bots, ile] of [[1, 0, 0], [2, 0, 0], [2, 1, 3], [1, 9, 10], [10, 5, 10], [11, 0, 0]]) { const p = pokoj(Math.min(n, 10), {bots}); if (n > 10) p.stan.roster.push({name: "Nadmiar", av: 1}); p.G.start(); assert.equal(p.stan.sz.players ? p.stan.sz.players.length : 0, ile); }
  },
  "skład zamrożony, a powrót pod tym samym nickiem oddaje rękę i rolę": () => {
    const p = pokoj(4, {tryb: "C"}); p.G.start(); p.stan.sz.g.starter = p.stan.sz.g.turn = 1; p.G.ruszaj(); const przed = JSON.stringify(p.G.prywatne(1));
    p.stan.roster.push({name: "Nowy", av: 3}); assert.equal(p.stan.sz.players.length, 4); assert.equal(p.G.wgNicku("Nowy"), -1);
    p.offline.add("bartek"); p.G.tick(1100); assert.deepEqual(kopia(p.G.publiczne().of), [1]);
    p.stan.roster.splice(1, 1); p.stan.roster.push({name: " bartek ", av: 9}); p.offline.clear(); assert.equal(JSON.stringify(p.G.prywatne(p.G.wgNicku("BARTEK"))), przed);
    const q = p.G.znacznik(); p.G.akcja(p.stan.roster.length - 1, q, {k: 0, p: -1}); assert.notEqual(p.G.znacznik(), q);
  },
  "ruch za nieobecną osobę niczego nie zdradza": () => {
    for (const t of ["C", "H"]) { const p = pokoj(5, {tryb: t}); p.G.start(); p.G.ruszaj(); for (let k = 0; k < 12 && p.stan.sz.phase === "tura"; k++) { p.G.zastap(); assert.ok(["odrzut", "wait", "drive", "build"].includes(p.stan.sz.ost.typ)); doTury(p, "pomin"); } }
  },
  "mecz samych botów z jedną osobą dochodzi do końca": () => { for (const t of ["C", "H"]) { const p = pokoj(1, {tryb: t, bots: 6}); p.G.start(); wyslij(p, 0, p.G.znacznik(), "gotowe"); let n = 0; while (p.stan.sz.phase !== "final" && n++ < 40000) { if (p.stan.sz.phase === "tura" && p.G.tura() === 0) p.G.zastap(); else if (p.stan.sz.phase === "runda") p.G.dalej(); else if (p.stan.sz.phase === "role") { wyslij(p, 0, p.G.znacznik(), "gotowe"); p.G.tick(250); } else p.G.tick(250); } assert.equal(p.stan.sz.phase, "final"); } },
  "zakończenie w trakcie: klasyczny liczy zamknięte rundy, Chaos bez wyniku": () => { const p = pokoj(4, {tryb: "C"}); p.G.start(); p.G.ruszaj(); p.G.zakoncz(); assert.deepEqual(kopia(p.G.publiczne().podium), [0, 0, 0, 0]); assert.equal(p.G.publiczne().wy, undefined); const h = pokoj(4, {tryb: "H"}); h.G.start(); h.G.ruszaj(); h.G.zakoncz(); assert.equal(h.G.publiczne().wy, undefined); assert.equal(h.G.publiczne().prz, 1); },
  "zaczyna losowa osoba: każdy ma równą szansę": () => {
    for (const t of ["C", "H"]) for (const n of [3, 10]) {
      const ile = Array(n).fill(0), prob = 400 * n;
      for (let k = 0; k < prob; k++) { const p = pokoj(n, {tryb: t}); p.G.start(); const st = p.G.publiczne().st; p.G.ruszaj(); assert.equal(p.G.tura(), st); ile[st]++; }
      ile.forEach(x => assert.ok(x > 280 && x < 520, t + n + ": " + ile));
    }
  },
  "filmik: cała partia zgodna z zasadami, bez stanu gry i bez zdradzania wyniku": () => {
    const p = pokoj(4); p.stan.app = "menu"; const s = JSON.stringify(p.stan), sek = {};
    for (const id of ["C", "H"]) {
      p.G.pokaz(id); let ms = 0, ost; const sceny = [];
      while (p.G.demo.on && ms < 90000) {
        const u = kopia(p.G.pokazPakiet()), k = u.f.k; ost = k;
        assert.ok(k.s || k.pl); assert.ok(u.w); assert.equal(k.wp, undefined); if (k.s && sceny[sceny.length - 1] !== k.s) sceny.push(k.s);
        assert.ok(!["karty", "ogon", "home", "catch", "skarpeta", "wech", "sniff", "mark"].includes(k.s), "zdradza: " + k.s);
        if (k.s === "ser") assert.ok(k.stop > 0 && k.stop < 760, "widać zawartość lodówki"); assert.doesNotMatch(JSON.stringify(u), /agen/); if (id === "C") { assert.deepEqual(u.w.o, []); assert.ok([0, 10, 5, 25].includes(u.w.cat)); }
        p.G.tick(100); ms += 100;
      }
      assert.equal(p.G.demo.on, false); assert.ok(ost.koniec); sek[id] = ms / 1000; assert.ok(ms > 15000 && ms < 40000, "czas " + ms);
    }
    assert.equal(JSON.stringify(p.stan), s); return JSON.stringify(sek);
  }
};
let zle = 0;
for (const [n, f] of Object.entries(testy)) { const t = Date.now(); try { const w = f(); console.log(`ok ${n}${w ? ": " + w : ""} (${Date.now() - t} ms)`); } catch (e) { zle++; console.error(`BŁĄD ${n}\n${e.stack}`); } }
process.exit(zle ? 1 : 0);
