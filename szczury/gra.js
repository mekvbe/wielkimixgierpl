/* Szczury w kanale: przebieg meczu po stronie gospodarza (źródło prawdy).
   Stan pełny (_S.sz) zostaje w telefonie gospodarza i w kopii pokoju. Na zewnątrz wychodzą tylko:
   publiczne() dla wszystkich i prywatne(i) do jednego gracza. Wynik ruchu poznajemy krok po kroku:
   film wysyła wyłącznie bieżącą scenę, więc pakiet nie zdradza zawartości lodówki przed dojazdem. */
(function () {
  "use strict";
  const Z = window.SZCZURY, SC = window.SZCZURY_SCENY;
  const TRYBY = {
    C: {nazwa: "Klasyczny", tytul: "Serowe skrytki", opis: "Budujcie sieć rur kartami i dotrzyjcie do lodówki z serem.", cechy: "3 rundy, karty, sprzęt i psoty"},
    H: {nazwa: "Chaos", tytul: "Ucieczka z wózkiem", opis: "Jedźcie razem po ser i wróćcie do bazy, zanim obudzi się kot.", cechy: "Jeden kurs, czujny kot, szybkie decyzje"}
  };
  window.SZCZURY_TRYBY = TRYBY;
  const BOTY = ["Bot Gouda", "Bot Edam", "Bot Brie", "Bot Feta", "Bot Parmezan", "Bot Ementaler", "Bot Ricotta", "Bot Cheddar", "Bot Mozzarella", "Bot Oscypek"];
  const TEMPO = {norm: 1, szybko: 1.6};
  const LOSOWANIE = 4600; // ms animacji „kto zaczyna” na TV

  window.SZCZURY_GRA = function (X) {
    const S = () => X.S(), z = () => S().sz, cfg = () => S().cfg.sz;
    let lacza = 0, ostPoza = "";
    const klucz = () => Math.floor(Z.los() * 2176782336).toString(36);
    const nick = p => String(p.name || "").trim().toLowerCase();
    const wgNicku = n => { const k = String(n || "").trim().toLowerCase(); return z().players ? z().players.findIndex(p => !p.bot && nick(p) === k) : -1; };
    const trwa = () => S().app === "sz" && !!z().players && z().phase !== "setup" && z().phase !== "final";

    /* ---------- START ---------- */
    function start() {
      const c = cfg(), ludzie = S().roster.map(p => ({name: p.name.trim() || "?", av: X.avIdx(p.av), bot: !!p.bot}));
      const wolne = BOTY.filter(n => !ludzie.some(p => nick(p) === n.toLowerCase()));
      const ile = Math.max(0, Math.min(c.bots || 0, Z.MAX - ludzie.length));
      const players = ludzie.concat(wolne.slice(0, ile).map((name, i) => ({name, av: (ludzie.length + i) * 3 % 16, bot: true}))), n = players.length;
      if (n < Z.MIN || n > Z.MAX) return;
      const tryb = c.tryb === "H" ? "H" : "C", poziom = [0, 1, 2].includes(c.poziom) ? c.poziom : 1;
      S().sz = {
        phase: "role", tryb, poziom, tempo: TEMPO[c.tempo] ? c.tempo : "norm", key: klucz(), tk: 1, runda: 1, players, sumy: Array(n).fill(0),
        gotowi: [], los: LOSOWANIE, film: null, ost: null, bot: 0,
        // Pierwszą osobę wybiera los; w Chaosie robi to silnik.
        g: tryb === "C" ? Z.nowaKlasyczna({n, starter: Math.floor(Z.los() * n)}) : Z.nowyChaos({n, poziom})
      };
      X.newBattle(); X.cue("gamestart"); X.changed();
    }
    const ludzieWGrze = () => z().players.map((p, i) => p.bot ? -1 : i).filter(i => i >= 0);
    const wszyscyGotowi = () => ludzieWGrze().every(j => z().gotowi.includes(j));
    function gotowy(i) {
      const s = z();
      if (s.phase !== "role" || s.gotowi.includes(i)) return;
      s.gotowi.push(i);
      if (wszyscyGotowi() && !(s.los > 0)) ruszaj(); else X.changed();
    }
    function ruszaj() {
      const s = z();
      if (s.phase !== "role") return;
      s.phase = "tura"; s.tk++; s.bot = 0;
      X.cue("start"); X.changed();
    }

    /* ---------- WIDOKI PUBLICZNE ---------- */
    function widok(g) {
      if (g.m === "C") {
        const b = [];
        for (const p in g.board) b.push([+p, g.board[p]]);
        return {b, zl: Z.ZLOTE.filter(q => g.owners[q] != null).map(q => [q, g.owners[q]]), o: g.open.slice(), br: g.broken.slice(), rk: g.hands.map(h => h.length), d: g.deck.length, tu: g.turn, t: g.t, ser: g.win ? g.gold : -1, cat: g.cat};
      }
      return {x: g.x, s: g.side, bu: [g.built[1], g.built[-1]], de: g.dest, fl: g.flow, got: g.got ? 1 : 0, wr: g.wrong, cat: g.cat, t: g.t, tu: Z.kolej(g), wa: g.watched.slice(), st: g.start};
    }

    /* ---------- RUCH ---------- */
    function kolejka(s, kroki, po) {
      kroki.forEach(k => { k.dur = k.dur || SC.czas(k); });
      s.film = {id: s.tk, i: 0, t: 0, po, kroki};
      s.phase = "film"; s.tk++; s.bot = 0;
      if (!kroki.length) return koniecFilmu();
      X.changed();
    }
    // Ujawnienie ról zawsze po rozstrzygnięciu rundy.
    function odsloniecie(g, w) {
      const k = [{s: "karty", n: g.n, agenci: g.agents.slice(), w}];
      if (!g.agents.length) k.push({s: "ogon", n: g.n, w});
      return k;
    }
    // Wykonuje ruch v na stanie g i rozpisuje go na kroki filmu. Zły ruch: null.
    function rozpisz(g, v) {
      const C = g.m === "C", s = {}, v0 = widok(g), duzo = g.n > 5, kroki = [];
      let e;
      try { e = C ? Z.ruchKlasyczny(g, v) : Z.turaChaosu(g, v); } catch (x) { return null; }
      const v1 = widok(g);
      if (C) {
        const i = e.i;
        s.ost = {i, typ: e.typ};
        if (e.typ === "rura") {
          // Najpierw sama rura; otwarcia lodówek dopiero w swoich scenach.
          let w = Object.assign({}, v0, {b: v1.b.filter(([q]) => !Z.LODOWKI.includes(q) || v0.o.includes(Z.LODOWKI.indexOf(q))), zl: v1.zl});
          kroki.push({pl: "rura", a: i, p: e.p, m: e.m, w, dur: 1500});
          e.otwarte.forEach((n, j) => {
            const o = v0.o.concat(e.otwarte.slice(0, j + 1)), ser = e.ser && j === e.otwarte.length - 1;
            const po = Object.assign({}, w, {o, b: v1.b.filter(([q]) => !Z.LODOWKI.includes(q) || o.includes(Z.LODOWKI.indexOf(q))), ser: ser ? g.gold : -1});
            kroki.push({s: ser ? "ser" : "skarpeta", a: i, lit: Z.LITERY[n], w, wp: po}); w = po;
          });
          if (e.otwarte.length) s.ost.lit = Z.LITERY[e.otwarte[e.otwarte.length - 1]];
          if (e.ser) s.ost.ser = 1;
        } else if (e.typ === "awaria" || e.typ === "naprawa") {
          Object.assign(s.ost, {c: e.p, v: e.v});
          kroki.push({s: e.typ, a: i, c: e.p, v: e.v, zo: e.zostaje || 0, w: v0}, {pl: "sprzet", a: i, c: e.p, dl: e.halas, w: v1, dur: e.halas ? 1300 : 900});
        } else if (e.typ === "petarda") kroki.push({s: "petarda", a: i, w: v0}, {pl: "wybuch", a: i, p: e.p, m: e.m, dl: e.halas, w: v1, dur: 1300});
        else if (e.typ === "wech") { s.ost.lit = Z.LITERY[e.p]; kroki.push({s: "wech", a: i, lit: Z.LITERY[e.p], w: v0}); }
        else kroki.push({pl: "odrzut", a: i, w: v1, dur: 1000});
        if (e.halas) s.ost.dl = e.halas;
        if (g.done) { if (!g.win) kroki.push({s: "catch", n: g.n, w: v1, powod: g.cat >= 100 ? "kot" : "karty"}); kroki.push(...odsloniecie(g, v1)); }
      } else {
        const i = e.i, id = e.typ;
        s.ost = {i, typ: id, c: e.mark, dl: e.delta, po: e.po};
        if (e.mark != null) kroki.push({s: "mark", a: i, c: e.mark, w: v0});
        const wstecz = e.track.length && e.track[e.track.length - 1][0] < v0.x ? 1 : 0;
        // Duża grupa: zwykłe ruchy tylko na planszy, pełne sceny dla akcji specjalnych.
        if (!duzo || !["build", "drive", "wait"].includes(id)) kroki.push({s: id, a: i, flow: e.flow, got: v0.got, wstecz, w: v0});
        const w = Object.assign({}, v1, {got: v0.got, wr: v0.wr, de: e.wynik ? e.d : v1.de, tu: v0.tu, wa: v0.wa, t: v0.t});
        kroki.push({pl: "jazda", a: i, id, od: [v0.x, v0.s], tor: e.track, bu0: v0.bu, przed: e.przed, dl: e.delta, w, dur: 900 + Math.max(e.track.length, id === "build" ? 1 : 0) * 420});
        if (e.wynik) { s.ost.wynik = e.wynik; kroki.push({s: e.wynik, a: i, lit: e.track[e.track.length - 1][1] === 1 ? "A" : "B", w, wp: v1}); }
        if (g.done) kroki.push(g.win ? {s: "home", n: g.n, a: i, w: v1} : {s: "catch", n: g.n, w: v1, powod: g.cat >= 100 ? "kot" : "limit"}, ...odsloniecie(g, v1));
      }
      return {kroki, ost: s.ost};
    }
    function ruch(v) {
      const s = z();
      if (s.phase !== "tura" || s.g.done) return false;
      const r = rozpisz(s.g, v);
      if (!r) return false;
      s.ost = r.ost;
      kolejka(s, r.kroki, s.g.done ? "wynik" : "tura");
      return true;
    }
    function koniecFilmu() {
      const s = z();
      s.film = null; s.bot = 0;
      if (s.g.done) {
        if (s.tryb === "C") { s.sumy = s.g.points.slice(); s.phase = "runda"; X.cue("ok"); }
        else { s.phase = "final"; X.cue("champion"); }
      } else s.phase = "tura";
      X.changed();
    }
    function tick(dt) {
      const s = z();
      if (demo.on) demoTick(dt);
      if (S().app !== "sz" || !s || !s.players) return;
      // Zniknięcie albo powrót telefonu od razu widać na TV i w panelu gospodarza.
      if ((lacza += dt) > 1000) { lacza = 0; const o = poza().join(); if (o !== ostPoza) { ostPoza = o; X.changed(); } }
      if (s.phase === "film") {
        const f = s.film, k = f && f.kroki[f.i];
        if (!k) return koniecFilmu();
        f.t += Math.min(dt, 1500) * TEMPO[s.tempo];
        if (f.t < k.dur) return;
        f.i++; f.t = 0;
        if (f.i >= f.kroki.length) koniecFilmu(); else X.changed();
      } else if (s.phase === "tura") {
        const i = tura();
        if (!s.players[i].bot) return;
        s.bot += dt;
        if (s.bot > 1300) { s.bot = 0; ruchAutomatu(true); }
      } else if (s.phase === "role") {
        // Najpierw losowanie na TV, potem start, gdy wszyscy znają swoje role.
        const trwalo = s.los > 0;
        if (trwalo) s.los -= Math.min(dt, 1500);
        if (s.los > 0) return;
        if (wszyscyGotowi()) ruszaj(); else if (trwalo) X.changed();
      }
    }
    function pomin() { if (z().phase === "film") koniecFilmu(); }
    const tura = () => z().tryb === "C" ? z().g.turn : Z.kolej(z().g);
    // Ruch bota albo spokojny ruch zastępczy za nieobecną osobę (bez zdradzania jej roli i kart).
    function ruchAutomatu(bot) {
      const s = z(), g = s.g, i = tura();
      if (s.tryb === "C") return ruch(bot ? Z.botKlasyczny(g) : {k: Math.floor(Z.los() * g.hands[i].length), p: -1});
      const kopia = JSON.parse(JSON.stringify(g)), pil = g.watched.includes(i);
      let v = bot ? Z.botChaosu(kopia) : {id: "wait", d: g.dest, mark: null};
      const w = Z.wybory(g, g.used[i], pil, v.d);
      if (!w.includes(v.id)) v.id = w.includes("drive") ? "drive" : w[0];
      if (v.mark != null && !Z.doPilnowania(g, i, g.used[i]).includes(v.mark)) v.mark = null;
      return ruch(v);
    }
    function zastap() { if (z().phase === "tura") ruchAutomatu(false); }

    /* ---------- AKCJE Z TELEFONÓW ---------- q = klucz meczu + numer tury, więc powtórka nic nie zmienia */
    const znacznik = () => z().key + ":" + z().tk;
    function akcja(idx, q, v) {
      const s = z(), kto = S().roster[idx];
      if (S().app !== "sz" || !s.players || !kto) return;
      const i = wgNicku(kto.name);
      if (i < 0 || q !== znacznik()) return;
      if (v === "gotowe") return gotowy(i);
      if (s.phase !== "tura" || i !== tura() || !v || typeof v !== "object") return;
      const cz = x => Number.isInteger(x) ? x : undefined;
      ruch(s.tryb === "C" ? {k: cz(v.k), p: cz(v.p), m: cz(v.m) || 0, v: cz(v.v)} : {id: String(v.id), d: cz(v.d), mark: cz(v.mark) == null ? null : v.mark});
    }

    /* ---------- MIĘDZY RUNDAMI I KONIEC ---------- */
    function dalej() {
      const s = z();
      if (s.phase !== "runda") return;
      if (s.runda >= Z.RUNDY) return final();
      const starter = Z.nastepnyStart(s.g);
      s.runda++; s.tk++; s.gotowi = []; s.ost = null; s.phase = "role";
      s.g = Z.nowaKlasyczna({n: s.players.length, round: s.runda, starter, points: s.sumy});
      X.cue("ready"); X.changed();
    }
    function final() {
      const s = z();
      s.phase = "final"; s.film = null; s.podium = Date.now() + (s.tryb === "C" ? X.czasPodium(s.sumy) : 0);
      X.cue("champion"); X.changed();
    }
    // „Zakończ teraz”: klasyczny liczy tylko domknięte rundy, Chaos bez dojazdu nie ma zwycięzcy.
    function zakoncz() {
      const s = z();
      if (!s.players) { S().sz = {phase: "setup"}; return; }
      if (s.phase === "film" && s.g.done && s.tryb === "C") s.sumy = s.g.points.slice();
      s.przerwane = !s.g.done || s.tryb === "C" && s.runda < Z.RUNDY;
      s.phase = "final"; s.film = null; s.podium = Date.now() + (s.tryb === "C" ? X.czasPodium(s.sumy) : 0);
    }
    function tabela() {
      const s = z();
      return s.sumy.map((p, i) => ({i, p, m: 1 + s.sumy.filter(x => x > p).length})).sort((a, b) => b.p - a.p || a.i - b.i);
    }
    const wynik = () => { const g = z().g; return {win: g.win ? 1 : 0, ag: g.agents.slice(), ser: g.m === "C" ? g.gold : (g.gold === 1 ? 0 : 1), powod: g.win ? "" : g.cat >= 100 ? "kot" : g.m === "C" ? "karty" : "limit"}; };

    /* ---------- PAKIETY ---------- */
    function publiczne() {
      const s = z();
      if (!s || !s.players) return {ph: "setup"};
      const g = s.g, k = s.phase === "film" && s.film ? s.film.kroki[s.film.i] : null;
      const o = {ph: s.phase, try: s.tryb, key: s.key, tk: s.tk, r: s.runda, pl: s.players.map(p => [X.clamp(p.name, 20), p.av, p.bot ? 1 : 0]), w: k ? k.w : widok(g), of: poza(), t: 0};
      if (s.tryb === "H") o.u = {D: g.D, B: g.B, lim: g.lim};
      if (s.phase === "role") { o.got = s.gotowi.slice(); o.st = s.tryb === "C" ? g.starter : g.start; if (s.los > 0) { o.lo = 1; o.t = Math.round(LOSOWANIE - s.los); } }
      if (k) {
        const kr = Object.assign({}, k);
        delete kr.w; if (kr.wp) delete kr.wp;
        o.f = {id: s.key + s.film.id, i: s.film.i, k: kr, v: TEMPO[s.tempo]}; o.t = Math.round(s.film.t);
      } else if (s.ost) o.os = s.ost;
      if (s.phase === "runda" || s.phase === "final" && g.done) o.wy = wynik();
      if (s.phase === "final") {
        if (s.przerwane) o.prz = 1;
        if (s.tryb === "C") { o.podium = s.sumy.slice(); o.t = Math.max(0, (s.podium || 0) - Date.now()); }
      }
      return o;
    }
    const poza = () => { const on = X.polaczeni(); return z().players.map((p, i) => p.bot || on.has(nick(p)) ? -1 : i).filter(i => i >= 0); };
    function prywatne(i) {
      const s = z(), g = s.g, o = {k: s.key + ":" + s.tk, rola: g.agents.includes(i) ? 1 : 0};
      if (s.tryb === "C") {
        o.reka = g.hands[i].slice(); o.wech = g.info[i]; o.suma = s.sumy[i];
        if (s.phase === "runda") o.nag = g.award[i];
      } else { o.uz = Object.keys(g.used[i]); if (g.intel[i]) o.ser = g.intel[i]; }
      return {sz: o};
    }

    /* ---------- FILMIK „JAK WYGLĄDA GRA” ---------- przykładowa partia poza stanem gry.
       Ruchy przechodzą przez silnik, więc plansza zawsze zgadza się z zasadami. Film urywa się
       przy otwieraniu lodówki: bez agentów, zawartości lodówki i finału. */
    const demo = {on: false, lista: [], i: 0, t: 0, id: 0};
    const NICKI = ["Pusia", "Gryzek", "Fela", "Ogonek"];
    // Klasyczny: [karta, x, y, rura] albo [karta, gracz, 0, 0, sprzęt]. Chaos: kolejne akcje.
    const PARTIE = {
      C: [[10, 1, 2, 10], [6, 2, 2, 9], [6, 2, 1, 6], [10, 3, 1, 10], ["b2", 1], ["f2", 1, 0, 0, 2], [11, 4, 1, 14], [10, 5, 1, 10], ["bomb", 5, 1], [3, 4, 2, 3], [10, 5, 2, 10], [10, 6, 2, 10], [10, 7, 2, 10]],
      H: ["build", "drive", "build", "calm", "valve", "rush"]
    };
    function filmik(tryb) {
      const g = tryb === "C" ? Z.nowaKlasyczna({n: 4, agents: [], gold: 1}) : Z.nowyChaos({n: 4, agents: [], gold: 1, start: 0}), byly = {};
      if (tryb === "H") g.cat = 45;
      const l = [{s: "tytul", tryb, w: widok(g), dur: 2400}];
      for (const r of PARTIE[tryb]) {
        let v = {id: r, d: 1, mark: null};
        if (tryb === "C") { g.hands[g.turn][0] = r[0]; v = {k: 0, p: r[0] === "bomb" || r[3] ? Z.pole(r[1], r[2]) : r[1], m: r[3] || 0, v: r[4]}; }
        for (const k of rozpisz(g, v).kroki) {
          if (k.s === "ser") { l.push({s: "ser", a: k.a, lit: k.lit, w: k.w, stop: 750, dur: 1900}, {s: "tytul", koniec: 1, tryb, w: k.w, dur: 3600}); return l; }
          if (k.s && byly[k.s]) continue; // druga taka sama scena tylko na planszy
          byly[k.s] = 1; delete k.wp;
          l.push(Object.assign(k, {dur: k.dur || SC.czas(k), v: k.pl === "rura" ? 1.35 : 1}));
        }
      }
      return l;
    }
    function pokaz(id) {
      if (!PARTIE[id]) return;
      Object.assign(demo, {on: true, lista: filmik(id), i: 0, t: 0, id: demo.id + 1, kind: id});
      X.quiet(); if (demo.zmiana) demo.zmiana();
    }
    function pokazStop() { if (!demo.on) return; demo.on = false; X.quiet(); if (demo.zmiana) demo.zmiana(); }
    function demoTick(dt) {
      if (S().app !== "menu") { demo.on = false; return; }
      const k = demo.lista[demo.i];
      demo.t += Math.min(dt, 1500) * (k.v || 1);
      if (demo.t < k.dur) return;
      demo.i++; demo.t = 0;
      if (demo.i >= demo.lista.length) return pokazStop();
      X.quiet(); if (demo.zmiana) demo.zmiana();
    }
    function pokazPakiet() {
      if (!demo.on) return null;
      const k = demo.lista[demo.i], kr = Object.assign({}, k), u = Z.USTAWIENIA[4];
      delete kr.w;
      return {demo: 1, ph: "film", try: demo.kind, key: "demo" + demo.id, r: 1, pl: NICKI.map((n, i) => [n, (i * 3 + 1) % 16, 0]), of: [], w: k.w, u: {D: u.D, B: u.B, lim: u.lim}, f: {id: "demo" + demo.id, i: demo.i, k: kr, v: k.v || 1}, t: Math.round(demo.t)};
    }

    return {TRYBY, demo, start, tick, akcja, ruszaj, dalej, pomin, zastap, zakoncz, tabela, wynik, trwa, tura, publiczne, prywatne, poza, wgNicku, znacznik, pokaz, pokazStop, pokazPakiet};
  };
})();
