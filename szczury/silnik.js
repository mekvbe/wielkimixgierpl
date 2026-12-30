/* Szczury w kanale: silnik zasad (3-10 graczy). Bez DOM i bez sieci.
   Ten sam plik działa w telefonie gospodarza (źródło prawdy) i w testach Node.js.
   Stan jest zwykłym JSON-em, bo platforma zapisuje go w kopii pokoju. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.SZCZURY = make();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // N -> k: zamiany rur na skrzyżowania, agC: agenci w puli ról, reka: karty na rękę,
  //      huk: o ile petarda budzi kota (Klasyczny);
  //      ag: agenci, D: długość trasy, B: średni koszt tury, lim: limit tur (Chaos)
  const USTAWIENIA = {
    3: {k: 2, agC: 1, reka: 6, huk: 20, ag: 1, D: 7, B: 6.125, lim: 24},
    4: {k: 0, agC: 1, reka: 6, huk: 20, ag: 1, D: 7, B: 7, lim: 24},
    5: {k: 3, agC: 2, reka: 6, huk: 20, ag: 1, D: 7, B: 7.625, lim: 24},
    6: {k: 2, agC: 2, reka: 5, huk: 20, ag: 2, D: 7, B: 6.375, lim: 24},
    7: {k: 4, agC: 3, reka: 5, huk: 15, ag: 2, D: 9, B: 5.25, lim: 28},
    8: {k: 3, agC: 3, reka: 4, huk: 20, ag: 2, D: 9, B: 5.625, lim: 32},
    9: {k: 2, agC: 3, reka: 4, huk: 20, ag: 3, D: 11, B: 3.75, lim: 36},
    10: {k: 4, agC: 4, reka: 4, huk: 15, ag: 3, D: 11, B: 4.25, lim: 40}
  };
  const MIN = 3, MAX = 10, RUNDY = 3;

  // Losowanie gry: kryptograficzne, bez ziarna. Testy podają własny generator.
  function los() {
    const c = typeof crypto !== "undefined" && crypto.getRandomValues ? crypto : null;
    if (!c) return Math.random();
    return c.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  }
  function tasuj(a, r) {
    for (let j = a.length - 1; j > 0; j--) {
      const k = Math.floor(r() * (j + 1)), x = a[j];
      a[j] = a[k]; a[k] = x;
    }
    return a;
  }
  // k miejsc spośród n (plus karta zakryta poza grą, jeśli zapas = 1)
  function agenci(n, k, zapas, r) {
    const role = tasuj(Array.from({length: n + zapas}, (_, i) => i < k), r);
    return role.slice(0, n).map((x, i) => x ? i : -1).filter(i => i >= 0);
  }

  /* ---------- KLASYCZNY ---------- */
  // Pole = (y+500)*1000 + x+500. Rura = maska: 1 góra, 2 prawo, 4 dół, 8 lewo, 16 blokada w środku.
  const pole = (x, y) => (y + 500) * 1000 + x + 500;
  const X = p => p % 1000 - 500, Y = p => Math.floor(p / 1000) - 500;
  const KROK = [-1000, 1, 1000, -1];
  const BAZA = pole(0, 2), LODOWKI = [0, 2, 4].map(y => pole(8, y)), ZLOTE = [pole(3, 1), pole(5, 3)];
  const SPRZET = [1, 2, 4], LITERY = "ABC";
  const NAZWA_SPRZETU = {1: "Klucz", 2: "Latarka", 4: "Kask"};
  const obok = (p, j) => p + KROK[j], bit = j => 1 << j, naprzeciw = j => 1 << ((j + 2) % 4);
  const obrot = m => (m & 16) | ((m << 2) & 15) | ((m & 15) >> 2);

  function talia(n) {
    const d = [], x = (ile, k) => { while (ile--) d.push(k); };
    x(6, 10); x(5, 5); x(4, 3); x(4, 6); x(5, 7); x(3, 11); x(3, 15);
    d.push(17, 18, 19, 21, 22, 26, 18, 3, 18, 26);
    x(3, "b1"); x(3, "b2"); x(3, "b4");
    d.push("f1", "f2", "f4", "f3", "f5", "f6", "f1", "f2", "f4");
    x(4, "bomb"); x(5, "nose");
    // Zamiana dotyczy konkretnych kopii: 18, 18, 26, 3 na skrzyżowania.
    [38, 36, 39, 37].slice(0, USTAWIENIA[n].k).forEach(i => { d[i] = 15; });
    return d;
  }
  function nowaKlasyczna(o) {
    const n = o.n, u = USTAWIENIA[n], r = o.los || los;
    if (!u) throw Error("Gra jest dla 3-10 graczy");
    const deck = tasuj(talia(n), r), total = deck.length;
    return {
      m: "C", n, agents: o.agents || agenci(n, u.agC, 1, r), round: o.round || 1, starter: o.starter || 0,
      gold: o.gold != null ? o.gold : Math.floor(r() * 3),
      hands: Array.from({length: n}, () => deck.splice(0, u.reka)), deck, total,
      board: {[BAZA]: 15}, owners: {}, broken: Array(n).fill(0), info: Array.from({length: n}, () => ({})),
      open: [], t: 0, cat: 0, turn: o.starter || 0, points: (o.points || Array(n).fill(0)).slice(),
      done: false, win: false, award: null
    };
  }
  // Pola, do których da się dojść od bazy przez wnętrze rur. Blokada nie wpuszcza dalej.
  function siec(b) {
    const s = new Set([BAZA]);
    for (const p of s) for (let i = 0; i < 4; i++) {
      const q = obok(p, i);
      if (!(b[q] & 16) && (b[p] & bit(i)) && (b[q] & naprzeciw(i))) s.add(q);
    }
    return s;
  }
  function pasuje(b, q, m) {
    for (let j = 0; j < 4; j++) {
      const v = b[obok(q, j)];
      if (v && !!(m & bit(j)) !== !!(v & naprzeciw(j))) return false;
    }
    return true;
  }
  /* Dozwolone zagrania jednej karty. Zależy tylko od danych jawnych i własnej karty,
     więc telefon liczy podświetlenia tą samą funkcją, której używa gospodarz przy sprawdzaniu. */
  function zagrania(s, i, id) {
    const a = [], dodaj = (p, m) => a.push({p, m: m || 0});
    if (typeof id === "number") {
      if (s.broken[i]) return a;
      const byly = new Set();
      for (const p of siec(s.board)) for (let j = 0; j < 4; j++) {
        const q = obok(p, j);
        if (LODOWKI.includes(q) || s.board[q] || !(s.board[p] & bit(j))) continue;
        let m = id;
        for (let u = 0; u < 2; u++) {
          if ((m & naprzeciw(j)) && !byly.has(q * 32 + m) && pasuje(s.board, q, m)) { dodaj(q, m); byly.add(q * 32 + m); }
          m = obrot(m);
        }
      }
    } else if (id === "nose") LODOWKI.forEach((_, n) => { if (!s.open.includes(n)) dodaj(n); });
    else if (id === "bomb") Object.keys(s.board).map(Number).forEach(p => { if (p !== BAZA && !LODOWKI.includes(p)) dodaj(p); });
    else if (/^b[124]$/.test(id)) s.broken.forEach((b, j) => { if (!(b & +id[1])) dodaj(j); });
    else if (/^f[1-7]$/.test(id)) s.broken.forEach((b, j) => { for (const v of SPRZET) if (b & v & +id[1]) a.push({p: j, m: 0, v}); });
    return a;
  }
  const mozliwe = (z, k) => zagrania(z, z.turn, z.hands[z.turn][k]);

  /* Kot w Klasycznym: awaria i petarda podnoszą jego czujność. Przy 100% runda się kończy i wygrywają agenci.
     Stan bez pola cat (runda zaczęta przed tą zasadą, porównanie z Balans.cjs) gra po staremu. */
  const HALAS_AWARII = 10;
  const halas = (n, id) => id === "bomb" ? USTAWIENIA[n].huk : /^b[124]$/.test(id) ? HALAS_AWARII : 0;

  /* Ruch: {k, p, m, v}, p = -1 to odrzucenie. Zwraca zdarzenie publiczne, bez karty odrzuconej i bez wyniku węchu. */
  function ruchKlasyczny(z, a) {
    const i = z.turn, h = z.hands[i], id = a && Number.isInteger(a.k) ? h[a.k] : undefined;
    if (z.done || id === undefined) throw Error("Nielegalny ruch");
    const p = a.p, m = a.m || 0;
    if (p !== -1 && !mozliwe(z, a.k).some(v => v.p === p && v.m === m && v.v === a.v)) throw Error("Nielegalny ruch");
    const e = {i, typ: "", p, otwarte: [], ser: false};
    if (p === -1) { e.typ = "odrzut"; delete e.p; }
    else if (m) { z.board[p] = m; z.owners[p] = i; e.typ = "rura"; e.m = m; }
    else if (id === "nose") { z.info[i][p] = p === z.gold ? 1 : 0; e.typ = "wech"; }
    else if (id === "bomb") { e.typ = "petarda"; e.m = z.board[p]; delete z.board[p]; delete z.owners[p]; }
    else if (a.v) { z.broken[p] &= ~a.v; e.typ = "naprawa"; e.v = a.v; e.zostaje = z.broken[p]; }
    else { e.v = +id[1]; z.broken[p] |= e.v; e.typ = "awaria"; }

    if (z.cat != null && (e.typ === "awaria" || e.typ === "petarda")) { e.halas = halas(z.n, id); z.cat = Math.min(100, z.cat + e.halas); }
    let dalej = !!m && p !== -1;
    while (dalej && !z.win) {
      dalej = false;
      const s = siec(z.board);
      LODOWKI.forEach((q, n) => {
        if (z.win || z.open.includes(n) || !KROK.some((o, j) => s.has(q - o) && (z.board[q - o] & bit(j)))) return;
        z.open.push(n); e.otwarte.push(n);
        if (n === z.gold) { z.win = true; e.ser = true; return; }
        let wejscia = 0;
        for (let j = 0; j < 4; j++) { const v = z.board[obok(q, j)]; if (!v || (v & naprzeciw(j))) wejscia |= bit(j); }
        z.board[q] = wejscia; dalej = true;
      });
    }
    h.splice(a.k, 1);
    if (!z.win && z.deck.length) h.push(z.deck.pop());
    z.t++;
    z.done = z.win || z.cat >= 100 || !z.hands.some(x => x.length);
    if (z.done) {
      const s = siec(z.board), A = z.agents.length;
      z.award = z.hands.map((_, j) => z.win
        ? (z.agents.includes(j) ? 0 : 3 + (j === i ? 1 : 0) + ZLOTE.filter(q => s.has(q) && z.owners[q] === j).length)
        : (z.agents.includes(j) ? [0, 5, 4, 3, 3][A] : 0));
      z.points = z.points.map((x, j) => x + z.award[j]);
    } else do { z.turn = (z.turn + 1) % z.n; } while (!z.hands[z.turn].length);
    return e;
  }
  // Następną rundę zaczyna osoba po wykonawcy ostatniego ruchu.
  const nastepnyStart = z => (z.turn + 1) % z.n;

  function botKlasyczny(z, r, szum) {
    r = r || los;
    const i = z.turn, h = z.hands[i], zly = z.agents.includes(i), info = z.info[i];
    let cele = LODOWKI.filter((f, n) => !z.open.includes(n) && info[n] !== 0);
    const znana = LODOWKI.find((f, n) => info[n] === 1);
    if (znana) cele = zly ? LODOWKI.filter((f, n) => f !== znana && !z.open.includes(n)) : [znana];
    if (!cele.length) cele = LODOWKI.filter((f, n) => !z.open.includes(n));
    let best = {k: 0, p: -1}, wynik = -100;
    const s = siec(z.board);
    for (let k = 0; k < h.length; k++) {
      const id = h[k], val = id & 16 ? 1 : id === "bomb" && !zly ? 0 : typeof id === "number" ? -3 : -1;
      if (val > wynik) { best = {k, p: -1}; wynik = val; }
      for (const a of mozliwe(z, k)) {
        const p = a.p;
        let v = -10;
        if (a.m) {
          const wyj = [];
          for (let j = 0; j < 4; j++) if (a.m & bit(j)) { const q = obok(p, j); if (!z.board[q] && (!LODOWKI.includes(q) || cele.includes(q))) wyj.push(q); }
          let dyst = 12;
          wyj.forEach(q => cele.forEach(f => { dyst = Math.min(dyst, Math.abs(8 - X(q)) + Math.abs(Y(q) - Y(f))); }));
          v = zly ? (dyst === 0 ? -12 : dyst + 1) : 13 - dyst + (a.m === 15 ? .6 : 0);
        }
        if (!zly && ZLOTE.includes(p) && a.m) v += .65;
        if (a.m & 16) v = zly ? 11 + Math.min(8, X(p)) : -9;
        if (id === "bomb" && !zly && (z.board[p] & 16)) v = 9 + Math.min(8, X(p));
        if (a.v) v = zly ? -2 : p === i ? 15 : 8;
        if (/^b[124]$/.test(id)) v = zly && p !== i ? 11 : -5;
        if (id === "bomb" && zly) { const b = Object.assign({}, z.board); delete b[p]; v = 12 + 2 * (s.size - siec(b).size); }
        if (id === "nose") v = znana || info[p] != null && info[p] === 0 ? -6 : 5;
        if (z.cat != null && z.cat + halas(z.n, id) >= 100 && halas(z.n, id)) v += zly ? 30 : -40; // ten ruch budzi kota
        v += r() * (szum || 3);
        if (v > wynik) { wynik = v; best = Object.assign({k}, a); }
      }
    }
    return best;
  }

  /* ---------- CHAOS ---------- */
  const RAZ = ["rush", "calm", "noise", "sniff"], AKCJE = ["build", "drive", "rush", "valve", "sniff", "calm", "noise", "wait"];
  const DOPLATA = {rush: 5, calm: -14, noise: 10, sniff: 1};

  function nowyChaos(o) {
    const n = o.n, u = USTAWIENIA[n], r = o.los || los;
    if (!u) throw Error("Gra jest dla 3-10 graczy");
    return {
      m: "H", n, agents: o.agents || agenci(n, u.ag, 0, r), gold: o.gold || (r() < .5 ? 1 : -1),
      start: o.start != null ? o.start : Math.floor(r() * n), t: 0, cat: 10, B: u.B + [-.5, 0, .5][o.poziom == null ? 1 : o.poziom],
      D: u.D, lim: u.lim, x: 0, side: 0, dest: 1, built: {"1": 3, "-1": 3}, used: Array.from({length: n}, () => ({})),
      intel: Array(n).fill(0), watched: [], alarm: [], got: false, wrong: 0, flow: 1, done: false, win: false
    };
  }
  const kolej = g => (g.start + g.t) % g.n;
  /* Przebieg ruchu. Bez znanego położenia sera (telefon) dojazd do lodówki zwraca pole "dojazd",
     a wynik poznajemy dopiero od gospodarza. */
  function plan(g, id, d) {
    let x = g.x, s = g.side, b = g.built[d], got = g.got, w = g.wrong, flow = g.flow, dojazd = 0;
    const track = [];
    if (id === "build") b = Math.min(g.D, b + 2);
    if (id === "valve") flow = -flow;
    let n = id === "wait" || id === "noise" ? 0 : id === "rush" ? 3 : id === "drive" ? 2 : 1;
    const naprzod = !got && (!s || s === d);
    if (id === "drive" || id === "rush") n += (naprzod ? 1 : -1) === flow ? 0 : -1;
    for (let i = 0; i < n; i++) {
      if (got || (x > 2 && s !== d)) { x--; if (x <= 2) s = 0; }
      else { if (x >= b) break; x++; if (x > 2) s = d; }
      track.push([x, s]);
      if (x === g.D) { dojazd = s; if (g.gold != null) { if (s === g.gold) got = true; else w = s; } break; }
      if (x === 0) break;
    }
    return {x, s, b, got, w, track, flow, dojazd};
  }
  // Rosnący licznik całych punktów: dla 5,25 daje 5, 5, 5, 6.
  const koszt = (g, id) => (g.got ? 1 : 0) + Math.floor((g.t + 1) * g.B) - Math.floor(g.t * g.B) + (DOPLATA[id] || 0);
  const dostepne = (g, uzyte) => AKCJE.filter(id => !uzyte[id] && !(id === "sniff" && (g.got || g.wrong)) && !(id === "build" && g.got));
  const kierunek = (g, d) => g.wrong ? -g.wrong : g.got ? g.dest : d;

  /* Lista dla człowieka: bez pustych przejazdów i bez budowy skończonej trasy.
     Pilnowany gracz może tylko budować albo jechać. */
  function wybory(g, uzyte, pilnowany, d) {
    d = kierunek(g, d);
    let a = dostepne(g, uzyte).filter(id => !(id === "build" && g.built[d] >= g.D) &&
      !((id === "drive" || id === "rush") && !plan(g, id, d).track.length));
    if (pilnowany) a = a.filter(id => id === "build" || id === "drive");
    return a.length ? a : ["drive"];
  }
  // Kogo wolno objąć obserwacją: innego gracza, którego nikt teraz nie pilnuje.
  const doPilnowania = (g, i, uzyte) => uzyte.mark ? [] : Array.from({length: g.n}, (_, j) => j).filter(j => j !== i && !g.watched.includes(j));

  function ruchChaosu(g, a) {
    const i = kolej(g), id = a.id;
    let d = a.d;
    if (g.done || !dostepne(g, g.used[i]).includes(id) || (d !== 1 && d !== -1)) throw Error("Nielegalny ruch");
    d = kierunek(g, d);
    const p = plan(g, id, d), delta = koszt(g, id), przed = g.cat;
    if (RAZ.includes(id)) g.used[i][id] = 1;
    if (id === "sniff") g.intel[i] = g.gold;
    const wynik = p.got && !g.got ? "ser" : p.w && !g.wrong ? "skarpeta" : "";
    g.built[d] = p.b; g.dest = p.w ? -p.w : d; g.x = p.x; g.side = p.s; g.got = p.got; g.wrong = p.w; g.flow = p.flow;
    if (id === "noise" && !g.alarm.includes(i)) g.alarm.push(i);
    g.cat = Math.min(100, Math.max(0, g.cat + delta));
    g.t++;
    // Dostarczenie sera ma pierwszeństwo przed pobudką kota i limitem tur.
    if (g.x === 0 && g.got) { g.done = true; g.win = true; }
    else if (g.cat >= 100 || g.t >= g.lim) { g.done = true; g.win = false; }
    return {i, typ: id, d, delta, przed, po: g.cat, flow: g.flow, wynik, track: p.track};
  }
  /* Pełna tura człowieka: opcjonalne pilnowanie plus ruch, z regułą obserwacji.
     Najpierw sprawdzamy wszystko, potem zmieniamy stan, więc odrzucone zlecenie niczego nie psuje. */
  function turaChaosu(g, a) {
    const i = kolej(g), pilnowany = g.watched.includes(i), cel = a.mark;
    if (g.done || (a.d !== 1 && a.d !== -1) || !wybory(g, g.used[i], pilnowany, a.d).includes(a.id)) throw Error("Nielegalny ruch");
    if (cel != null && !doPilnowania(g, i, g.used[i]).includes(cel)) throw Error("Nielegalne pilnowanie");
    if (pilnowany) g.watched = g.watched.filter(j => j !== i);
    if (cel != null) { g.used[i].mark = 1; g.watched.push(cel); g.alarm = g.alarm.filter(j => j !== cel); }
    const e = ruchChaosu(g, a);
    if (cel != null) e.mark = cel;
    return e;
  }
  // Bot jak w symulatorze: [akcja, kierunek]. Pilnowanie ustawia sam, przed ruchem.
  function botChaosu(g, r, alt) {
    r = r || los;
    const i = kolej(g), u = g.used[i], zly = g.agents.includes(i);
    let d = g.dest, mark = null;
    if (g.watched.includes(i)) { g.watched = g.watched.filter(j => j !== i); return {id: !g.got && g.built[d] < g.D ? "build" : "drive", d, mark}; }
    if (!zly && !u.mark) {
      const j = g.alarm.find(x => x !== i && !g.watched.includes(x));
      if (j != null && r() < .55) { u.mark = 1; g.watched.push(j); g.alarm = g.alarm.filter(x => x !== j); mark = j; }
    }
    const f = (id, dd) => ({id, d: dd, mark});
    if (zly) {
      if (!g.got && !g.wrong && r() < .45) d = -d;
      if (!u.noise && (g.cat >= 78 || r() < (alt ? .25 : .18))) return f("noise", d);
      if (!g.got && !g.wrong && g.built[-d] < g.D && r() < .55) return f("build", -d);
      return f(r() < .64 ? "valve" : "drive", d);
    }
    if (!g.got && !g.wrong && (g.intel[i] || r() < (alt ? .22 : .15))) { if (!g.intel[i]) return f("sniff", d); d = g.intel[i]; }
    if (!u.calm && g.cat >= 47 && r() < (alt ? .77 : .67)) return f("calm", d);
    if (!g.got && g.built[d] < g.D && (g.x >= g.built[d] - 2 || g.x < 2)) return f("build", d);
    if (g.got && g.flow === 1 && g.x >= 3 && r() < .54) return f("valve", d);
    if (!u.rush && plan(g, "rush", d).track.length >= 3 && r() < .55) return f("rush", d);
    return f("drive", d);
  }

  return {
    USTAWIENIA, MIN, MAX, RUNDY, los, tasuj, agenci,
    pole, X, Y, BAZA, LODOWKI, ZLOTE, SPRZET, LITERY, NAZWA_SPRZETU, obok, bit, naprzeciw, obrot, talia,
    nowaKlasyczna, siec, pasuje, zagrania, mozliwe, halas, ruchKlasyczny, nastepnyStart, botKlasyczny,
    AKCJE, RAZ, nowyChaos, kolej, plan, koszt, dostepne, kierunek, wybory, doPilnowania, ruchChaosu, turaChaosu, botChaosu
  };
});
