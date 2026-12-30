/* Szczury w kanale: testy silnika. node tests/szczury-silnik.cjs [liczba rund na wariant]
   Porównuje silnik gry krok po kroku z tools/szczury/Balans.cjs na tych samych stanach i losach. */
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const S = require("../szczury/silnik.js");
const PROBY = Number(process.argv[2]) || 120;
let testy = 0;
const test = (nazwa, f) => { const t = Date.now(); f(); testy++; console.log("ok", nazwa, Date.now() - t + " ms"); };
const ziarno = s => () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);

// Symulator eksportuje tylko wynik całych serii, więc do porównania wyjmujemy jego funkcje.
const zrodlo = fs.readFileSync(path.join(__dirname, "../tools/szczury/Balans.cjs"), "utf8");
const wejscie = "let results={}";
assert.equal(zrodlo.split(wejscie).length, 2);
const m = {exports: {}};
new Function("module", "require", "process", zrodlo.replace(wejscie, "return {initC,actC,botC,ways,reach,game,act,bot,plan,cost,available};" + wejscie))(m, Object.assign(() => {}, {main: null}), process);
const wzor = m.exports.simulate;
const zbior = a => [...a].sort((x, y) => x - y);

test("talia: 67 kart, 40 rur, 27 akcji, zamiany według tabeli", () => {
  const spis = d => d.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {}), baza = spis(S.talia(4));
  assert.deepEqual(baza, {10: 6, 5: 5, 3: 5, 6: 4, 7: 5, 11: 3, 15: 3, 17: 1, 18: 3, 19: 1, 21: 1, 22: 1, 26: 2,
    b1: 3, b2: 3, b4: 3, f1: 2, f2: 2, f4: 2, f3: 1, f5: 1, f6: 1, bomb: 4, nose: 5});
  for (let n = 3; n <= 10; n++) {
    const d = S.talia(n), k = S.USTAWIENIA[n].k;
    assert.equal(d.length, 67); assert.equal(d.filter(x => typeof x === "number").length, 40);
    assert.equal(spis(d)[15], 3 + k);
    for (const rodzaj of Object.keys(baza)) assert.ok(spis(d)[rodzaj] > 0, `N=${n} brak ${rodzaj}`);
  }
});

test("rozdanie: ręka, stos i role dla 3-10 graczy", () => {
  const stos = {3: 49, 4: 43, 5: 37, 6: 37, 7: 32, 8: 35, 9: 31, 10: 27};
  const ag = {3: [0, 1], 4: [0, 1], 5: [1, 2], 6: [1, 2], 7: [2, 3], 8: [2, 3], 9: [2, 3], 10: [3, 4]};
  const chaos = {3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3};
  for (let n = 3; n <= 10; n++) {
    const widziane = new Set(), kto = Array(n).fill(0), ile = 3000;
    let mniej = 0;
    for (let i = 0; i < ile; i++) {
      const z = S.nowaKlasyczna({n});
      if (!i) { assert.equal(z.deck.length, stos[n]); z.hands.forEach(h => assert.equal(h.length, S.USTAWIENIA[n].reka)); }
      widziane.add(z.agents.length); z.agents.forEach(a => kto[a]++);
      if (z.agents.length === ag[n][0]) mniej++;
      assert.equal(S.nowyChaos({n}).agents.length, chaos[n]);
    }
    assert.deepEqual(zbior(widziane), ag[n]);
    // Zakryta karta jest agentem z prawdopodobieństwem agC / (n + 1).
    const p = S.USTAWIENIA[n].agC / (n + 1);
    assert.ok(Math.abs(mniej / ile - p) < .05, `N=${n}: ${mniej / ile} zamiast ${p}`);
    kto.forEach(k => assert.ok(Math.abs(k / ile - p) < .05));
  }
});

// Symulator nie zna kota w Klasycznym, więc porównanie idzie bez niego (cat: null).
test("klasyczny: zgodność z Balans.cjs krok po kroku", () => {
  let ruchy = 0;
  for (let n = 3; n <= 10; n++) for (const alt of [false, true]) {
    const B = wzor("C", n, alt);
    for (let g = 0; g < PROBY; g++) {
      const zi = Math.imul(g + 91177, 2654435761) >>> 0, b = B.initC(zi, 1, g % n);
      const z = Object.assign(S.nowaKlasyczna({n, starter: g % n, agents: zbior(b.ai), gold: b.gold}),
        {hands: b.hands.map(h => h.slice()), deck: b.deck.slice(), cat: null});
      const rB = ziarno(zi ^ 77), rS = ziarno(zi ^ 77); b.r = rB;
      while (!b.done) {
        const k = g % b.hands[b.turn].length;
        assert.deepEqual(S.mozliwe(z, k).map(a => [a.p, a.m, a.v]), B.ways(b, k).map(a => [a.p, a.m, a.v]));
        const x = B.botC(b), y = S.botKlasyczny(z, rS, alt ? 4 : 3);
        assert.deepEqual([y.k, y.p, y.m || 0, y.v], [x.k, x.p, x.m || 0, x.v]);
        B.actC(b, x); S.ruchKlasyczny(z, y); ruchy++;
        assert.deepEqual([z.board, z.hands, z.deck, z.broken, z.open, z.owners, z.turn, z.t, z.done, z.win], [b.board, b.hands, b.deck, b.broken, b.open, b.owners, b.turn, b.t, b.done, b.win]);
      }
      assert.deepEqual([z.award, z.points], [b.award, b.points]);
      assert.ok(z.t <= 67);
    }
  }
  console.log("   porównanych ruchów:", ruchy);
});

test("chaos: zgodność z Balans.cjs krok po kroku", () => {
  let ruchy = 0;
  for (let n = 3; n <= 10; n++) for (const alt of [false, true]) {
    const B = wzor("H", n, alt), u = S.USTAWIENIA[n];
    for (let g = 0; g < PROBY * 4; g++) {
      const zi = Math.imul(g + 5113, 2654435761) >>> 0, b = B.game(zi, u.B);
      const z = S.nowyChaos({n, agents: zbior(b.ai), gold: b.gold, start: 0});
      const rB = ziarno(zi ^ 5), rS = ziarno(zi ^ 5); b.r = rB;
      while (!b.done) {
        const [id, d] = B.bot(b), y = S.botChaosu(z, rS, alt);
        assert.deepEqual([y.id, y.d], [id, d]);
        B.act(b, id, d); S.ruchChaosu(z, y); ruchy++;
        assert.deepEqual([z.x, z.side, z.dest, z.built, z.got, z.wrong, z.flow, z.cat, z.t, z.done, !!z.win], [b.x, b.side, b.dest, b.built, b.got, b.wrong, b.flow, b.cat, b.t, b.done, !!b.win]);
        assert.deepEqual([zbior(z.watched), zbior(z.alarm)], [zbior(b.watched), zbior(b.alarm)]);
        assert.ok(z.t <= u.lim);
      }
    }
  }
  console.log("   porównanych ruchów:", ruchy);
});

const pusta = (n = 4, o = {}) => Object.assign(S.nowaKlasyczna({n, agents: [1], gold: 2}), o);
const P = S.pole;

test("rury: obrót o 180 stopni, dopasowanie krawędzi, ślepe zaułki", () => {
  for (const id of [3, 5, 6, 7, 10, 11, 15, 17, 18, 19, 21, 22, 26]) {
    assert.equal(S.obrot(S.obrot(id)), id); assert.equal(S.obrot(id) & 16, id & 16);
    const z = pusta(4); z.hands[0][0] = id;
    for (const a of S.mozliwe(z, 0)) {
      assert.ok(a.m === id || a.m === S.obrot(id)); assert.ok(S.pasuje(z.board, a.p, a.m));
      const s = S.siec(Object.assign({}, z.board, {[a.p]: a.m}));
      assert.equal(s.has(a.p), !(id & 16), "ślepa rura nie jest przejściem");
    }
    assert.ok(S.mozliwe(z, 0).length > 0, "rura " + id + " ma miejsce przy bazie");
  }
  // Za zaporą nie wolno budować dalej, choć rura fizycznie dotyka sieci.
  const z = pusta(4); z.board[P(1, 2)] = 26; z.hands[0][0] = 10;
  assert.ok(!S.mozliwe(z, 0).some(a => a.p === P(2, 2)));
});

test("plansza rośnie w czterech kierunkach", () => {
  const z = pusta(4);
  z.board[P(-1, 2)] = 15; z.board[P(0, 1)] = 15; z.board[P(0, 0)] = 15; z.board[P(0, 3)] = 15; z.board[P(0, 4)] = 15; z.hands[0][0] = 15;
  const m = S.mozliwe(z, 0).map(a => a.p);
  for (const p of [P(-2, 2), P(0, -1), P(0, 5)]) assert.ok(m.includes(p));
  for (let x = 1; x < 8; x++) z.board[P(x, 2)] = x === 7 ? 11 + 4 - 4 : 15;
  z.board[P(7, 2)] = 15; z.board[P(7, 1)] = 15; z.board[P(7, 0)] = 15; z.board[P(8, 1)] = 15; z.hands[0][0] = 10;
  assert.ok(S.mozliwe(z, 0).some(a => a.p === P(9, 1)), "na prawo od lodówek");
});

test("petarda odcina sieć, nowa rura ją przywraca", () => {
  const z = pusta(4);
  for (let x = 1; x < 6; x++) z.board[P(x, 2)] = 10;
  z.hands[0] = ["bomb", 10]; z.hands[1] = [10, 10]; z.turn = 0;
  assert.ok(!S.mozliwe(z, 0).some(a => a.p === S.BAZA), "bazy nie wolno wysadzić");
  const e = S.ruchKlasyczny(z, {k: 0, p: P(2, 2), m: 0});
  assert.equal(e.typ, "petarda");
  assert.deepEqual([1, 3, 4, 5].map(x => S.siec(z.board).has(P(x, 2))), [true, false, false, false]);
  assert.deepEqual(S.mozliwe(z, 0).map(a => a.p).filter(p => p === P(6, 2)), [], "nie budujemy od odciętej części");
  S.ruchKlasyczny(z, {k: 0, p: P(2, 2), m: 10});
  assert.ok(S.siec(z.board).has(P(5, 2)));
});

test("awarie blokują tylko budowę, naprawa usuwa wskazaną", () => {
  for (const v of S.SPRZET) {
    const z = pusta(4); z.hands[0] = ["b" + v, 15]; z.hands[1] = [15, "nose", "bomb", "f" + v]; z.board[P(1, 2)] = 15;
    assert.equal(S.mozliwe(z, 0).length, 4);
    S.ruchKlasyczny(z, {k: 0, p: 1, m: 0});
    assert.equal(z.broken[1], v); assert.equal(S.mozliwe(z, 0).length, 0);
    assert.ok(S.mozliwe(z, 1).length && S.mozliwe(z, 2).length);
    assert.throws(() => S.ruchKlasyczny(z, {k: 0, p: P(0, 1), m: 15}));
    S.ruchKlasyczny(z, {k: 3, p: 1, m: 0, v});
    assert.equal(z.broken[1], 0);
  }
  const z = pusta(4); z.broken = [7, 0, 0, 0]; z.hands[0] = ["f3"];
  assert.deepEqual(S.mozliwe(z, 0).map(a => a.v), [1, 2]);
  assert.throws(() => S.ruchKlasyczny(z, {k: 0, p: 0, m: 0, v: 4}));
});

test("węch i odrzucenie nie ujawniają niczego w zdarzeniu publicznym", () => {
  for (const cel of [0, 1, 2]) {
    const z = pusta(4); z.hands[0] = ["nose", 15];
    const e = S.ruchKlasyczny(z, {k: 0, p: cel, m: 0});
    assert.deepEqual(e, {i: 0, typ: "wech", p: cel, otwarte: [], ser: false});
    assert.deepEqual(z.info[0], {[cel]: cel === 2 ? 1 : 0}); assert.deepEqual(z.info.slice(1), [{}, {}, {}]);
  }
  const z = pusta(4); const e = S.ruchKlasyczny(z, {k: 3, p: -1});
  assert.deepEqual(e, {i: 0, typ: "odrzut", otwarte: [], ser: false}); assert.equal(z.hands[0].length, 6);
});

test("pusta lodówka jest węzłem, ser kończy rundę, punktacja", () => {
  const z = pusta(4, {gold: 0});
  for (let x = 1; x < 7; x++) z.board[P(x, 2)] = 10;
  z.board[S.ZLOTE[0]] = 15; z.owners[S.ZLOTE[0]] = 2; z.board[P(3, 2)] = 11;
  z.hands[0] = [10]; z.deck = [];
  let e = S.ruchKlasyczny(z, {k: 0, p: P(7, 2), m: 10});
  assert.deepEqual([e.otwarte, e.ser, z.done], [[1], false, false]); assert.equal(z.board[S.LODOWKI[1]], 15);
  z.board[P(8, 1)] = 5; delete z.board[P(8, 1)]; z.turn = 2; z.hands[2] = [5, 5];
  e = S.ruchKlasyczny(z, {k: 0, p: P(8, 1), m: 5});
  assert.ok(e.ser && z.win && z.done);
  // ekipa 3, domknięcie +1, złote pole +1, agent 0
  assert.deepEqual(z.award, [3, 0, 5, 3]);
});

test("porażka: nagroda agentów zależy od ich faktycznej liczby", () => {
  for (const [ile, porcje] of [[0, 0], [1, 5], [2, 4], [3, 3], [4, 3]]) {
    const z = S.nowaKlasyczna({n: 10, agents: Array.from({length: ile}, (_, i) => i)});
    z.hands = z.hands.map((h, i) => i ? [] : [10]); z.deck = [];
    S.ruchKlasyczny(z, {k: 0, p: -1});
    assert.ok(z.done && !z.win); assert.deepEqual(z.award, z.award.map((_, i) => i < ile ? porcje : 0));
    assert.equal(S.nastepnyStart(z), 1);
  }
});

test("kot w Klasycznym: budzą go awarie i petardy, naprawa uspokaja, przy 100% wygrywają agenci", () => {
  for (let n = 3; n <= 10; n++) {
    const huk = 20, z = pusta(n); z.board[P(1, 2)] = 15; z.board[P(2, 2)] = 15; z.turn = 0;
    assert.equal(z.cat, 0); assert.deepEqual(["bomb", "b1", "b2", "b4", "f1", "f3", "nose", 10, 17].map(id => S.halas(id)), [huk, 10, 10, 10, -5, -5, 0, 0, 0]);
    const ruch = (karta, v) => { z.turn = 0; z.hands[0][0] = karta; return S.ruchKlasyczny(z, Object.assign({k: 0, m: 0}, v)); };
    assert.equal(ruch("b2", {p: 1}).halas, 10); assert.equal(z.cat, 10);
    assert.equal(ruch("bomb", {p: P(2, 2)}).halas, huk); assert.equal(z.cat, 10 + huk);
    for (const [k, v] of [["nose", {p: 0}], [15, {p: P(2, 2), m: 15}], ["bomb", {p: -1}]]) { assert.equal(ruch(k, v).halas, undefined); assert.equal(z.cat, 10 + huk); }
    const f = ruch("f2", {p: 1, v: 2}); assert.ok(f.typ === "naprawa" && f.halas === -5); assert.equal(z.cat, 5 + huk);
    z.cat = 0; z.broken[1] = 2; assert.equal(ruch("f2", {p: 1, v: 2}).halas, 0); assert.equal(z.cat, 0, "czujność nie spada poniżej zera");
    z.cat = 95; const e = ruch("bomb", {p: P(2, 2)});
    assert.ok(e.halas === huk && z.cat === 100 && z.done && !z.win);
    assert.deepEqual(z.award, z.award.map((_, i) => i === 1 ? 5 : 0)); assert.throws(() => S.ruchKlasyczny(z, {k: 0, p: -1}));
  }
  const z = S.nowaKlasyczna({n: 4, agents: []}); z.cat = 90; z.hands[0][0] = "b1"; S.ruchKlasyczny(z, {k: 0, p: 2, m: 0});
  assert.ok(z.done); assert.deepEqual(z.award, [0, 0, 0, 0], "bez agenta nikt nie zarabia na pobudce");
  const s = S.nowaKlasyczna({n: 4}); delete s.cat; s.hands[s.turn][0] = "b1"; S.ruchKlasyczny(s, {k: 0, p: 2, m: 0}); assert.ok(!s.done && s.cat === undefined, "runda zapisana przed zmianą gra po staremu");
});

test("kot w Klasycznym: balans botów", () => {
  const ile = 250, op = []; // stałe ziarno: wynik zawsze ten sam
  for (let n = 3; n <= 10; n++) {
    let win = 0, kot = 0;
    for (let g = 0; g < ile; g++) {
      const r = ziarno(Math.imul(g + 1, 2654435761) >>> 0); for (let i = 0; i < 5; i++) r();
      const z = S.nowaKlasyczna({n, starter: g % n, los: r}); while (!z.done) S.ruchKlasyczny(z, S.botKlasyczny(z, r, 3));
      if (z.win) win++; else if (z.cat >= 100) kot++;
    }
    op.push(`${n}: ${Math.round(100 * win / ile)}/${Math.round(100 * kot / ile)}`);
    assert.ok(win / ile > .38 && win / ile < .62, `N=${n}: ekipa ${win / ile}`); assert.ok(kot / ile > .02 && kot / ile < .4, `N=${n}: kot ${kot / ile}`);
  }
  console.log("   gracze: wygrane ekipy % / pobudki kota %:", op.join(", "));
});

test("puste ręce są pomijane, pełne okrążenie kolejki", () => {
  for (let n = 3; n <= 10; n++) {
    const z = S.nowaKlasyczna({n, starter: n - 1}), kto = [];
    for (let i = 0; i < n; i++) { kto.push(z.turn); S.ruchKlasyczny(z, {k: 0, p: -1}); }
    assert.deepEqual(zbior(kto), [...Array(n).keys()]); assert.equal(kto[0], n - 1); assert.equal(z.turn, n - 1);
    z.hands[0] = []; z.deck = []; S.ruchKlasyczny(z, {k: 0, p: -1}); assert.equal(z.turn, 1);
    const g = S.nowyChaos({n, start: 2}), kg = [];
    for (let i = 0; i < n; i++) { kg.push(S.kolej(g)); S.turaChaosu(g, {id: "wait", d: 1}); }
    assert.equal(kg[0], 2); assert.deepEqual(zbior(kg), [...Array(n).keys()]);
  }
});

test("chaos: koszty, limity użyć, prąd", () => {
  const g = S.nowyChaos({n: 7, start: 0});
  assert.deepEqual([0, 1, 2, 3].map(t => S.koszt(Object.assign({}, g, {t}), "wait")), [5, 5, 5, 6]);
  for (const [id, d] of [["rush", 5], ["sniff", 1], ["calm", -14], ["noise", 10], ["build", 0]]) assert.equal(S.koszt(g, id) - S.koszt(g, "wait"), d);
  assert.equal(S.koszt(Object.assign({}, g, {got: true}), "wait") - S.koszt(g, "wait"), 1);
  const h = S.nowyChaos({n: 3, start: 0, gold: 1}); h.built[1] = 7;
  assert.equal(S.plan(h, "drive", 1).track.length, 2); assert.equal(S.plan(h, "rush", 1).track.length, 3);
  h.flow = -1; assert.equal(S.plan(h, "drive", 1).track.length, 1); assert.equal(S.plan(h, "rush", 1).track.length, 2);
  for (const id of S.RAZ) {
    const q = S.nowyChaos({n: 3, start: 0}); q.B = 0; S.turaChaosu(q, {id, d: 1}); q.t = 3;
    assert.throws(() => S.turaChaosu(q, {id, d: 1}), id + " tylko raz");
  }
  const q = S.nowyChaos({n: 3, start: 0}); q.x = 3; q.side = 1;
  assert.throws(() => S.turaChaosu(q, {id: "drive", d: 1}), "brak toru"); assert.equal(q.t, 0);
});

test("chaos: trasa D, pusta lodówka zmienia cel, telefon nie zna wyniku", () => {
  for (let n = 3; n <= 10; n++) {
    const g = S.nowyChaos({n, start: 0, gold: -1}), D = S.USTAWIENIA[n].D; g.built = {"1": D, "-1": D}; g.x = D - 1; g.side = 1;
    const jawne = Object.assign({}, g, {gold: null}), p = S.plan(jawne, "drive", 1);
    assert.deepEqual([p.dojazd, p.got, p.w], [1, false, 0]);
    const e = S.turaChaosu(g, {id: "drive", d: 1});
    assert.deepEqual([e.wynik, g.dest, g.wrong, g.x], ["skarpeta", -1, 1, D]);
    S.turaChaosu(g, {id: "drive", d: 1}); assert.ok(g.x < D, "wraca do rozwidlenia");
  }
});

test("chaos: ser w bazie ma pierwszeństwo przed 100% i limitem", () => {
  for (let n = 3; n <= 10; n++) {
    const g = S.nowyChaos({n, start: 0, gold: 1}); Object.assign(g, {got: true, x: 1, cat: 99, t: g.lim - 1, flow: -1});
    S.turaChaosu(g, {id: "drive", d: 1}); assert.deepEqual([g.cat, g.done, g.win], [100, true, true]);
    const h = S.nowyChaos({n, start: 0}); h.cat = 99; S.turaChaosu(h, {id: "wait", d: 1}); assert.deepEqual([h.done, h.win], [true, false]);
    const l = S.nowyChaos({n, start: 0}); l.t = l.lim - 1; S.turaChaosu(l, {id: "wait", d: 1}); assert.deepEqual([l.done, l.win], [true, false]);
  }
});

test("chaos: równoczesne pilnowanie różnych osób", () => {
  const g = S.nowyChaos({n: 6, start: 0});
  S.turaChaosu(g, {id: "wait", d: 1, mark: 2}); S.turaChaosu(g, {id: "wait", d: 1, mark: 3});
  assert.deepEqual(zbior(g.watched), [2, 3]);
  assert.throws(() => S.turaChaosu(g, {id: "wait", d: 1}), "pilnowany nie może czekać");
  assert.throws(() => S.turaChaosu(g, {id: "drive", d: 1, mark: 3}), "cel jest już pilnowany");
  assert.throws(() => S.turaChaosu(g, {id: "drive", d: 1, mark: 2}), "nie siebie");
  assert.equal(g.t, 2, "odrzucone zlecenia nie zmieniają stanu");
  S.turaChaosu(g, {id: "build", d: 1, mark: 0}); assert.deepEqual(zbior(g.watched), [0, 3]);
  g.built = {"1": 7, "-1": 7}; S.turaChaosu(g, {id: "drive", d: 1}); assert.deepEqual(g.watched, [0]);
  g.t = 6; assert.deepEqual(S.doPilnowania(g, 0, g.used[0]), []);
});

test("poziomy trudności zmieniają koszt o 0,5", () => {
  for (let n = 3; n <= 10; n++) assert.deepEqual([0, 1, 2].map(poziom => S.nowyChaos({n, poziom}).B - S.USTAWIENIA[n].B), [-.5, 0, .5]);
});
console.log(`Szczury w kanale: ${testy} testów silnika zaliczonych`);
