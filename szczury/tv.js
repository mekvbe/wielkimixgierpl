/* Szczury w kanale: ekran TV. Buduje się raz na mecz i potem tylko aktualizuje,
   dlatego animacje nie zaczynają się od nowa przy każdym pakiecie. */
(function () {
  "use strict";
  const Z = window.SZCZURY, P = window.SZCZURY_POSTACIE, F = window.SZCZURY_FILM, SC = window.SZCZURY_SCENY, B = window.SZCZURY_PLANSZA;
  const SPRZET = {1: "klucz", 2: "latarkę", 4: "kask"}, IKONA = {1: "Klucz", 2: "Latarka", 4: "Kask"};
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  P.esc = esc;
  // Ikony sprzętu: ta sama kreska co w scenach
  const ikona = v => `<svg viewBox="-60 -60 120 120" aria-hidden="true">${v === 1 ? `<g transform="rotate(38) translate(0 -8) scale(.55)">${P.R.glowicaKlucza()}</g>` : v === 2 ? `<g transform="rotate(-35) scale(.62)"><g ${P.L} stroke-width="7"><rect x="-74" y="-19" width="92" height="38" rx="12" fill="url(#sz-metal)"/><path d="M14 -20L40 -36H60V36H40L14 20Z" fill="#ffb547"/></g></g>` : `<g transform="translate(0 16) scale(.5)"><g ${P.L} stroke-width="8"><path d="M-94 26C-96 -62 -46 -94 0 -94C46 -94 96 -62 94 26Z" fill="url(#sz-kask)"/><path d="M-116 20Q0 -4 116 20Q120 44 96 42Q0 20 -96 42Q-120 44 -116 20Z" fill="#ffd75a"/></g></g>`}<path d="M-44 44L44 -44" stroke="${P.INK}" stroke-width="18" stroke-linecap="round"/><path d="M-44 44L44 -44" stroke="#ff4d5e" stroke-width="10" stroke-linecap="round"/></svg>`;
  const OKO = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-52 0Q0 -52 52 0Q0 52 -52 0Z" fill="#fff" stroke="${P.INK}" stroke-width="7"/><circle r="19" fill="#ffb547" stroke="${P.INK}" stroke-width="6"/><circle r="8" fill="${P.INK}"/></svg>`;
  const KOT = `<svg viewBox="-190 -200 380 350" aria-hidden="true">${P.kot("hud", {usta: "u"})}</svg>`;

  // Krótki opis ostatniego ruchu: pasek na TV i telefon
  function opisRuchu(o, N) {
    if (!o) return "";
    const a = N(o.i), c = o.c != null ? N(o.c) : "";
    const t = {
      rura: () => `${a} dokłada rurę` + (o.ser ? " i znajduje ser!" : o.lit ? `. Lodówka ${o.lit} jest pusta` : ""),
      awaria: () => `${a} psuje ${SPRZET[o.v]}: ${c}`, naprawa: () => `${a} naprawia ${SPRZET[o.v]}: ${c}`,
      petarda: () => `${a} wysadza rurę`, wech: () => `${a} węszy przy lodówce ${o.lit}`, odrzut: () => `${a} odrzuca kartę`,
      build: () => `${a} buduje tor`, drive: () => `${a} prowadzi wózek`, rush: () => `${a} rusza sprintem`, valve: () => `${a} zmienia kierunek prądu`,
      sniff: () => `${a} węszy przy lodówkach`, calm: () => `${a} uspokaja kota`, noise: () => `${a} woła kota`, wait: () => `${a} zatrzymuje wózek`
    }[o.typ];
    let s = t ? t() : "";
    if (o.dl != null) s += ` (kot ${o.dl > 0 ? "+" : o.dl < 0 ? "−" : ""}${Math.abs(o.dl)}%)`;
    if (o.typ && c && ["awaria", "naprawa"].indexOf(o.typ) < 0) s += `. Pilnuje: ${c}`;
    return s;
  }
  /* Teksty sceny. Kolejność czytania: co się stało, kto, komu, jaki skutek. */
  function opisSceny(k, N, tryb) {
    const a = N(k.a), H = tryb === "H";
    const o = {
      awaria: () => [{1: "Klucz pękł!", 2: "Latarka zgasła!", 4: "Kask pękł!"}[k.v], `${a} zagrywa awarię`, {g: k.c}, "Nie może budować bez naprawy"],
      naprawa: () => [{1: "Klucz działa!", 2: "Latarka świeci!", 4: "Kask naprawiony!"}[k.v], `${a} naprawia sprzęt`, {g: k.c}, k.zo ? "Zostały jeszcze inne awarie" : "Może znowu budować"],
      petarda: () => ["Rura wysadzona!", `${a} rzuca petardę`, null, "Odcięte rury tracą połączenie"],
      wech: () => ["Coś tu pachnie…", `${a} węszy`, {l: k.lit}, "Wynik widzi tylko ta osoba"],
      sniff: () => ["Coś tu pachnie…", `${a} węszy przy lodówkach`, null, "Wynik widzi tylko ta osoba"],
      ser: () => ["Mamy ser!", `Otwiera ${a}`, {l: k.lit}, H ? "Teraz szybko do bazy" : "Ekipa wygrywa rundę"],
      skarpeta: () => ["Tylko skarpeta!", `Otwiera ${a}`, {l: k.lit}, H ? `Nowy cel: lodówka ${k.lit === "A" ? "B" : "A"}` : "Szukajcie dalej"],
      build: () => ["Nowy odcinek toru", `Buduje ${a}`, null, "Tor dłuższy o 2 pola, wózek rusza o 1"],
      drive: () => ["W drogę!", `Prowadzi ${a}`, null, k.wstecz ? "Kierunek: baza" : "Kierunek: lodówka"],
      rush: () => ["Pełny gaz!", `Prowadzi ${a}`, null, "Hałas budzi kota"],
      valve: () => ["Prąd zawraca", `Zawór kręci ${a}`, null, k.flow === 1 ? "Woda płynie do lodówek" : "Woda płynie do bazy"],
      calm: () => ["Kocimiętka!", `Częstuje ${a}`, null, "Kot się uspokaja"],
      noise: () => ["Kici, kici!", `Kota woła ${a}`, null, "Kot nadstawia uszu, wózek stoi"],
      wait: () => ["Chwila przerwy", `Czeka ${a}`, null, "Wózek stoi w miejscu"],
      mark: () => ["Mam cię na oku", `Pilnuje ${a}`, {g: k.c}, "Następna tura: tylko budowa albo jazda"]
    }[k.s];
    return o ? o() : ["", "", null, ""];
  }
  const lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " i " + a[a.length - 1];
  function napisyFinalu(k, N) {
    if (k.s === "home") return [[0, "Ser wraca do bazy", ""], [1350, "Ekipa wygrywa!", "Ser jest w bazie"]];
    if (k.s === "catch") return [[0, "", ""], [1100, "Wiać!", ""], [3150, "Kot wygrywa!", {karty: "Skończyły się karty", kot: "Kot się obudził", limit: "Skończył się czas"}[k.powod] || ""]];
    if (k.s === "ogon") return [[0, "Kogo tu brakuje?", ""], [3250, "Agenta nie było!", "Kot złapał tylko własny ogon"]];
    const C = SC.czasKart(k.n), ag = k.agenci;
    return [[0, "Kto był agentem?", ""], [C.final, !ag.length ? "Same szczury z ekipy" : ag.length === 1 ? "Koci agent: " + N(ag[0]) : "Koci agenci", ag.length > 1 && k.n < 6 ? lista(ag.map(N)) : ""]];
  }

  window.SZCZURY_TV = function (X) {
    const h = X.h;
    let U = null, bank = null, bankCtx = null, gra = null;

    /* ---------- DŹWIĘK ---------- jeden plik, każda scena ma 4-sekundowy odcinek */
    function wczytaj() {
      const A = X.audio();
      if (!A || bankCtx === A.ctx) return;
      bankCtx = A.ctx; bank = null;
      fetch("szczury/dzwieki.mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status))).then(b => new Promise((ok, zle) => A.ctx.decodeAudioData(b, ok, zle))).then(b => { bank = b; }).catch(() => { bankCtx = null; });
    }
    function cisza() { if (!gra) return; const g = gra; gra = null; try { g.v.gain.cancelScheduledValues(g.c.currentTime); g.v.gain.setTargetAtTime(0, g.c.currentTime, .03); g.s.stop(g.c.currentTime + .15); } catch (e) {} }
    function graj(n, od, dur) {
      cisza();
      const A = X.audio();
      if (!A || !bank || n == null || document.hidden || od > 3.5) return;
      try {
        const s = A.ctx.createBufferSource(), v = A.ctx.createGain();
        s.buffer = bank; s.connect(v); v.connect(A.wyj); s.start(0, n * 4 + od, Math.max(.05, Math.min(3.96, dur / 1000) - od));
        gra = {s, v, c: A.ctx}; X.scisz(dur);
      } catch (e) {}
    }

    /* ---------- SZKIELET ---------- */
    const N = i => (U && U.g.pl[i] || ["?"])[0];
    const av = i => X.avEl((U.g.pl[i] || [0, 0])[1]);
    const znak = i => h("i", {class: "sz-nr", style: `background:${P.kolor(i)}`, text: String(i + 1)});
    function osoba(i, cls) { return h("div", {class: "sz-os " + (cls || ""), style: `--k:${P.kolor(i)}`}, h("div", {class: "sz-av"}, av(i), znak(i)), h("b", {text: N(i)})); }
    function buduj(st, g) {
      P.defs();
      const e = {info: h("b", {}), sub: h("span", {}), kolej: h("div", {class: "sz-kolej"}), prawy: h("div", {class: "sz-prawy"}), pl: h("div", {class: "sz-plansza"}), gr: h("div", {class: "sz-gracze"}), film: h("div", {class: "sz-film", hidden: true}), ekran: h("div", {class: "sz-ekran", hidden: true}), napis: h("div", {class: "sz-napis"})};
      const root = h("div", {class: "gm noside sz-tv"}, h("div", {class: "gm-hud"}, h("div", {class: "gm-info"}, e.info, e.sub), e.kolej, e.prawy), h("div", {class: "sz-srodek"}, e.pl, e.napis), e.gr, e.ekran, e.film);
      st.append(root);
      U = {root, e, g, key: g.key + g.try, krok: "", plansza: "", kot: null};
    }
    function tv(st) {
      const T = X.T(), g = T.g;
      if (!g.pl) return;
      buduj(st, g); aktualizuj(g);
    }
    // true, gdy ekran już stoi i wystarczy go odświeżyć
    function odswiez(st) {
      const g = X.T().g;
      if (!U || !U.root.isConnected || U.root.parentElement !== st || !g.pl || U.key !== g.key + g.try) return false;
      U.g = g; aktualizuj(g); return true;
    }

    function aktualizuj(g) {
      const e = U.e, H = g.try === "H", w = g.w;
      wczytaj();
      U.root.dataset.faza = g.ph;
      const ekran = g.ph === "role" || g.ph === "runda" || g.ph === "final";
      e.ekran.hidden = !ekran;
      if (ekran) { stopFilm(); const sig = JSON.stringify([g.ph, g.r, g.got, g.st, g.lo, g.wy, g.podium, g.of]); if (U.ekran !== sig) { U.ekran = sig; e.ekran.textContent = ""; ({role: ekranRol, runda: ekranWyniku, final: ekranFinalu})[g.ph](e.ekran, g); } return; }
      U.ekran = "";
      if (!w) return;
      e.info.textContent = H ? `Ruch ${Math.min(w.t + 1, g.u.lim)}` : `Runda ${g.r}`;
      e.sub.textContent = H ? `z ${g.u.lim}` : w.cat == null ? "z 3" : `z 3 • talia ${w.d}`;
      if (g.demo) { e.info.textContent = "Przykład"; e.sub.textContent = window.SZCZURY_TRYBY[g.try].nazwa; }
      e.kolej.textContent = "";
      const kto = g.f ? g.f.k.a : w.tu;
      if (kto != null) e.kolej.append(h("small", {text: g.f ? "Ruch" : "Kolej"}), osoba(kto, N(kto).length > 13 ? "dl" : ""));
      if (w.cat != null) kotek(g, w); else { e.prawy.className = "sz-prawy sz-talia"; e.prawy.textContent = ""; e.prawy.append(h("i", {}), h("b", {class: "num", text: String(w.d)}), h("span", {text: "w talii"})); }
      gracze(g, w);
      if (g.f) film(g); else { stopFilm(); rysuj(g, {}); e.napis.textContent = opisRuchu(g.os, N); e.napis.className = "sz-napis" + (g.os ? " jest" : ""); }
    }
    function kotek(g, w) {
      const e = U.e.prawy, f = g.f && g.f.k.pl, v = w.cat;
      if (!e.classList.contains("sz-kot")) { e.className = "sz-prawy sz-kot"; e.innerHTML = `${KOT}<div><small>Czujność kota</small><div class="sz-pasek"><i></i></div></div><b class="num"></b>`; U.kot = null; }
      const daj = x => { e.querySelector("i").style.transform = `scaleX(${x / 100})`; e.querySelector("b").textContent = x + "%"; e.dataset.stan = x >= 75 ? "zle" : x >= 45 ? "uwaga" : "ok"; };
      clearInterval(U.licz);
      if (f && U.kot != null && U.kot !== v && X.ruch(true)) { let x = U.kot; const kr = v > x ? 1 : -1; U.licz = setInterval(() => { x += kr; daj(x); if (x === v || !e.isConnected) clearInterval(U.licz); }, Math.min(70, 800 / Math.abs(v - x))); e.classList.remove("skok"); void e.offsetWidth; e.classList.add("skok"); } else daj(v);
      U.kot = v;
    }
    function gracze(g, w) {
      const n = g.pl.length, e = U.e.gr, H = g.try === "H", dw = n > 5, akt = g.f ? g.f.k.a : w.tu;
      const sig = JSON.stringify([w.tu, akt, w.br, w.rk, w.wa, g.of, g.f && g.f.k.pl === "sprzet" ? g.f.k.c : 0, g.pl]);
      if (U.gr === sig) return;
      U.gr = sig; e.textContent = ""; e.className = "sz-gracze" + (dw ? " dwa" : ""); e.style.setProperty("--kol", dw ? Math.ceil(n / 2) : n);
      for (let i = 0; i < n; i++) {
        const st = h("div", {class: "sz-st"});
        if (!H) { [1, 2, 4].forEach(v => { if (w.br[i] & v) { const s = h("span", {class: "zepsute", title: IKONA[v] + ": awaria"}); s.innerHTML = ikona(v); st.append(s); } }); st.append(h("em", {class: "num karty", text: String(w.rk[i])})); }
        else if (w.wa.includes(i)) { const s = h("span", {class: "oko", title: "Pilnowany"}); s.innerHTML = OKO; st.append(s); }
        const o = osoba(i, (i === akt ? "teraz " : "") + (g.of.includes(i) ? "poza " : "") + (g.f && g.f.k.pl === "sprzet" && g.f.k.c === i ? "puls" : ""));
        if (g.of.includes(i)) o.append(h("small", {text: "offline"}));
        o.append(st); e.append(o);
      }
    }

    /* ---------- PLANSZA ---------- */
    function rysuj(g, dod) {
      const w = g.w, H = g.try === "H", e = U.e.pl;
      const o = H ? {D: g.u.D, x: w.x, s: w.s, bu: {"1": w.bu[0], "-1": w.bu[1]}, de: w.de, fl: w.fl, got: !!w.got, wr: w.wr, serW: w.got ? w.de : 0} : {board: Object.fromEntries(w.b), open: w.o, ser: w.ser >= 0 ? w.ser : null};
      Object.assign(o, dod);
      const sig = JSON.stringify(o);
      if (U.plansza === sig && e.firstChild) return;
      U.plansza = sig;
      const r = H ? B.chaos(o, "T") : B.klasyczna(o, "T");
      if (!e.firstChild) e.innerHTML = '<svg class="sz-svg" preserveAspectRatio="xMidYMid meet"></svg>';
      const s = e.firstChild; s.innerHTML = r.svg; U.vb = r.vb;
      if (!U.anim) s.setAttribute("viewBox", r.vb.join(" "));
      if (X.ruch()) s.classList.remove("stoi"); else s.classList.add("stoi");
    }
    // Łagodne zbliżenie na zmienione pole i powrót do pełnej planszy
    const kamera = (x, y, u) => { const [a, b, c, d] = U.vb, k = 1 - .34 * u, W = c * k, HH = d * k, cx = a + c / 2 + (Math.max(a + W / 2, Math.min(a + c - W / 2, x)) - a - c / 2) * u, cy = b + d / 2 + (Math.max(b + HH / 2, Math.min(b + d - HH / 2, y)) - b - d / 2) * u; U.e.pl.firstChild.setAttribute("viewBox", `${cx - W / 2} ${cy - HH / 2} ${W} ${HH}`); };
    function planszowo(f) { // f(ms) co klatkę
      cancelAnimationFrame(U.anim); const k = () => { if (!U || !U.root.isConnected) return; const t = (performance.now() - U.start) * U.v; f(t); U.anim = t < U.dur + 60 ? requestAnimationFrame(k) : 0; }; U.anim = 1; k();
    }
    function krokPlanszy(g, k) {
      const e = U.e, r = X.ruch(true), co = {rura: `${N(k.a)} dokłada rurę`, wybuch: "Rura zniszczona", sprzet: `${N(k.c)}: ${g.w.br && g.w.br[k.c] ? "awaria" : "sprzęt działa"}`, odrzut: `${N(k.a)} odrzuca kartę`}[k.pl];
      e.napis.textContent = k.pl === "jazda" ? opisRuchu({i: k.a, typ: k.id, dl: k.dl}, N) : co + (k.dl ? ` (kot ${k.dl > 0 ? "+" : "−"}${Math.abs(k.dl)}%)` : ""); e.napis.className = "sz-napis jest";
      if (k.pl === "rura") {
        rysuj(g, {nowa: k.p});
        const [x, y] = B.xy(k.p), n = e.pl.querySelector('[data-p="nowawT"]'); graj(8, U.od / 1000, k.dur);
        if (!r) return;
        planszowo(t => {
          const u = Math.min(1, t / 520), s = 1.9 - .9 * F.E.i(u) + (t > 520 ? .1 * Math.exp(-(t - 520) / 90) * Math.cos((t - 520) / 45) : 0);
          n.setAttribute("transform", `translate(${x} ${y - 90 * (1 - F.E.i(u))}) scale(${s.toFixed(3)}) translate(${-x} ${-y})`); n.style.opacity = Math.min(1, t / 160);
          kamera(x, y, F.E.io(Math.min(1, t / 420)) * (1 - F.E.io(Math.max(0, Math.min(1, (t - 980) / 480)))));
        });
      } else if (k.pl === "wybuch") {
        rysuj(g, {cel: k.p});
        if (!r) return;
        const [x, y] = B.xy(k.p), s = e.pl.firstChild, d = document.createElementNS("http://www.w3.org/2000/svg", "g");
        const dym = F.czastki({id: "wd", n: 8, x, y, t0: 0, dl: 900, v: 90, sk: u => .4 + u, svg: '<circle r="34" fill="url(#sz-dym)"/>'}); d.innerHTML = dym.svg; s.append(d);
        const m = {}; d.querySelectorAll("[data-p]").forEach(q => { m[q.dataset.p] = q; });
        planszowo(t => { dym.kl(t, i => m[i]); kamera(x, y, F.E.io(Math.min(1, t / 300)) * (1 - F.E.io(Math.max(0, Math.min(1, (t - 700) / 450))))); });
      } else if (k.pl === "jazda") {
        rysuj(g, {});
        if (g.pl.length > 5 && ["build", "drive", "wait"].includes(k.id)) graj({build: 8, drive: 9, wait: 14}[k.id], U.od / 1000, k.dur);
        const wz = e.pl.querySelector('[data-p="jazdaT"]'), kola = e.pl.querySelectorAll('[data-p^="wzT.k"]'), tr = [k.od].concat(k.tor);
        if (!r) return;
        const pocz = k.id === "build" ? 420 : 120;
        planszowo(t => {
          const u = Math.max(0, Math.min(tr.length - 1.0001, (t - pocz) / 420)), i = Math.max(0, Math.floor(u)), a = tr[i], b = tr[Math.min(tr.length - 1, i + 1)], q = tr.length < 2 ? 0 : F.E.io(u - i);
          const x = a[0] + (b[0] - a[0]) * q, [px, py] = B.punkt(x, a[1] || b[1]);
          wz.setAttribute("transform", `translate(${px.toFixed(1)} ${(py - Math.abs(Math.sin(px / 16)) * (tr.length > 1 && q > .02 && q < .98 ? 3 : 0)).toFixed(1)})`); kola.forEach(o => o.setAttribute("transform", `rotate(${(px * 5).toFixed(0)})`));
        });
      } else { rysuj(g, {}); if (k.pl === "sprzet") { e.gr.querySelectorAll(".puls").forEach(o => { o.classList.remove("puls"); void o.offsetWidth; o.classList.add("puls"); }); } }
    }

    /* ---------- FILM ---------- */
    function stopFilm() {
      if (!U.krok) return;
      U.krok = ""; cisza(); if (U.gracz) U.gracz.stop(); U.gracz = null; cancelAnimationFrame(U.anim); U.anim = 0; U.e.film.hidden = true; U.e.film.textContent = "";
      if (U.vb && U.e.pl.firstChild) U.e.pl.firstChild.setAttribute("viewBox", U.vb.join(" "));
    }
    function film(g) {
      const f = g.f, id = f.id + "/" + f.i;
      if (U.krok === id) return;
      stopFilm(); U.krok = id; U.v = f.v || 1; U.dur = f.k.dur;
      U.od = Math.max(0, (Number(X.T().g.t) || 0) + (Date.now() - X.recvAt()) * U.v); U.start = performance.now() - U.od / U.v;
      if (f.k.pl) return krokPlanszy(g, f.k);
      rysuj(g, {}); if (f.k.s === "tytul") tytul(U.e.film, f.k); else scenka(U.e.film, f.k, g.try, U);
    }
    // Jedna scena na całym ekranie. Używa jej gra i filmik; k.stop zatrzymuje obraz przed odsłonięciem.
    function scenka(box, k, tryb, u) {
      box.textContent = ""; box.hidden = false;
      const sc = SC.scena(Object.assign({flow: 1, nicki: (U || u).g.pl.map(p => p[0])}, k));
      if (!sc) return;
      sc.stop = k.stop;
      const svg = F.svg(sc), finalna = !!sc.vb; box.className = "sz-film" + (finalna ? " final" : "");
      let napisy, tyt, pod, blok;
      if (finalna) {
        svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
        napisy = napisyFinalu(k, N); tyt = h("h1", {}); pod = h("p", {}); box.append(svg, h("div", {class: "sz-tyt" + (k.s === "karty" || k.s === "home" ? " gora" : "") + (k.s === "karty" && k.n > 5 ? " maly" : "")}, tyt, pod));
      } else {
        const [t, kto, cel, skutek] = opisSceny(k, N, tryb), okno = k.s === "ser" || k.s === "skarpeta";
        tyt = h("h1", {}); pod = h("p", {class: "sz-skutek"}); napisy = okno ? [[0, "Co jest w środku?", ""], [1250, t, skutek]] : [[0, t, skutek]];
        blok = cel ? h("div", {class: "sz-cel-karta" + (cel.l ? " lod" : "")}) : null;
        if (cel && cel.l) blok.append(h("i", {text: cel.l}), h("b", {text: "Lodówka " + cel.l})); else if (cel) blok.append(osoba(cel.g));
        box.append(h("div", {class: "sz-opis"}, tyt, h("div", {class: "sz-kto"}, av(k.a), h("span", {text: kto})), blok, pod), h("div", {class: "sz-obraz"}, svg));
      }
      let ost = -1;
      const napisz = t => { let i = 0; napisy.forEach((x, j) => { if (t >= x[0]) i = j; }); if (i === ost) return; const nowy = ost >= 0; ost = i; tyt.textContent = napisy[i][1]; pod.textContent = napisy[i][2]; tyt.classList.toggle("dlugi", napisy[i][1].length > 18); if (nowy && X.ruch()) { tyt.classList.remove("hop"); void tyt.offsetWidth; tyt.classList.add("hop"); } };
      (sc.kl = sc.kl || []).push(napisz);
      const spok = !X.ruch(true); u.gracz = F.podlacz(svg, sc);
      u.gracz.graj(u.start, u.v, spok, null, document.body.classList.contains("lite"));
      if (spok) napisz(k.stop || 1e9);
      graj(sc.dz, u.od / 1000, (k.stop || k.dur) / u.v);
    }

    /* ---------- EKRANY ---------- */
    function ekranRol(box, g) {
      const M = window.SZCZURY_TRYBY[g.try], got = g.got || [], kto = h("p", {class: "sz-uwaga"}), zaczyna = () => { kto.textContent = ""; kto.append("Zaczyna ", h("b", {text: N(g.st)})); };
      if (g.lo) kto.textContent = "Losujemy, kto zaczyna…"; else zaczyna();
      box.append(h("div", {class: "sz-role"}, h("div", {class: "sz-kafel"}), h("div", {class: "sz-role-t"}, h("small", {text: g.try === "C" ? `Klasyczny • runda ${g.r} z 3` : "Chaos"}), h("h1", {text: M.tytul}), h("p", {text: "Sprawdźcie swoje role na telefonach"}),
        kto)),
      h("div", {class: "sz-gracze sz-gotowi" + (g.pl.length > 5 ? " dwa" : ""), style: `--kol:${g.pl.length > 5 ? Math.ceil(g.pl.length / 2) : g.pl.length}`}, g.pl.map((p, i) => { const o = osoba(i, got.includes(i) || p[2] ? "gotow" : ""); o.append(h("small", {text: g.of.includes(i) ? "offline" : got.includes(i) || p[2] ? "gotowe" : "sprawdza rolę"})); return o; })));
      box.querySelector(".sz-kafel").innerHTML = ilustracja(g.try);
      const pola = [...box.querySelectorAll(".sz-gotowi .sz-os")];
      if (g.lo) losowanie(pola, g, zaczyna); else pola[g.st].classList.add("los");
    }
    /* Losowanie: podświetlenie skacze po graczach, zwalnia i staje na osobie wybranej przez gospodarza.
       Początek pamiętamy na cały mecz, więc odświeżenie ekranu nie zaczyna go od nowa. */
    function losowanie(pola, g, koniec) {
      const n = pola.length, ile = n * Math.ceil(18 / n) + g.st, SKOKI = 3300, ZWLOKA = 500;
      if (U.los == null) U.los = X.recvAt() - (Number(g.t) || 0) + ZWLOKA;
      if (!X.ruch(true)) return;
      let byl = -1;
      const klatka = () => {
        if (!pola[0].isConnected) return;
        const u = Math.max(0, Math.min(1, (Date.now() - U.los) / SKOKI)), k = Math.min(ile, Math.floor((ile + 1) * (1 - (1 - u) * (1 - u))));
        if (k !== byl) {
          const pierwszy = byl < 0; byl = k;
          pola.forEach((o, i) => o.classList.toggle("los", i === k % n));
          if (!pierwszy) stuk(k === ile);
          if (k === ile) { pola[g.st].classList.add("puls"); return koniec(); }
        }
        requestAnimationFrame(klatka);
      };
      klatka();
    }
    // Krótkie stuknięcie przy każdym skoku, wyższe i dłuższe na koniec
    function stuk(ost) {
      const A = X.audio();
      if (!A || document.hidden) return;
      try {
        const t = A.ctx.currentTime, o = A.ctx.createOscillator(), v = A.ctx.createGain(), dl = ost ? .5 : .07;
        o.type = "triangle"; o.frequency.value = ost ? 880 : 520;
        v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(ost ? .16 : .07, t + .005); v.gain.exponentialRampToValueAtTime(.0001, t + dl);
        o.connect(v); v.connect(A.wyj); o.start(t); o.stop(t + dl);
      } catch (e) {}
    }
    function ekranWyniku(box, g) {
      const y = g.wy, H = g.try === "H", n = g.pl.length;
      const tyt = !y ? "Mecz przerwany" : y.win ? (H ? "Ekipa wygrywa!" : "Ekipa ma ser!") : y.ag.length ? (H ? "Kot i agenci wygrywają!" : "Runda dla kota!") : "Runda bez sera";
      const pod = !y ? "Bez wyniku" : (y.win ? (H ? "Ser jest w bazie." : `Ser był w lodówce ${"ABC"[y.ser]}.`) : ({karty: "Skończyły się karty.", kot: "Kot się obudził.", limit: "Skończył się czas."}[y.powod] + ` Ser był w lodówce ${"ABC"[y.ser]}.`));
      box.append(h("div", {class: "sz-wynik " + (y && y.win ? "dobrze" : "zle")}, h("small", {text: H ? "Koniec meczu" : `Runda ${g.r} z 3`}), h("h1", {text: tyt}), h("p", {text: pod}),
        y ? h("div", {class: "sz-gracze sz-ujawnione" + (n > 5 ? " dwa" : ""), style: `--kol:${n > 5 ? Math.ceil(n / 2) : n}`}, g.pl.map((p, i) => { const a = y.ag.includes(i), o = osoba(i, a ? "agent" : "ekipa"); o.append(h("small", {text: a ? "koci agent" : "ekipa"})); return o; })) : null,
        y ? h("p", {class: "sz-uwaga", text: !y.ag.length ? "Agenta nie było!" : H ? "" : "Porcje sera sprawdźcie na telefonach"}) : null));
    }
    function ekranFinalu(box, g) {
      if (g.try === "H") return ekranWyniku(box, g);
      if (!g.podium.some(p => p > 0)) return void box.append(h("div", {class: "sz-wynik zle"}, h("small", {text: "Koniec meczu"}), h("h1", {text: "Nikt nie zdobył sera"}), h("p", {text: "Kot dziękuje za wspólną grę"})));
      podium(box, g);
    }
    /* Podium: każdy stoi jako własny szczur. Przy remisie stopień się poszerza, a osoby stoją obok siebie.
       Miejsca odsłaniają się od trzeciego do pierwszego w tym samym rytmie co na podium platformy. */
    const KORONA = `<g transform="translate(0 -160) scale(1.5)"><g ${P.L} stroke-width="5"><path d="M-48 14L-54 -34L-24 -10L0 -48L24 -10L54 -34L48 14Z" fill="#ffd23f"/><circle cy="-2" r="7" fill="#ff4d5e"/><circle cx="-28" cy="3" r="5" fill="#7fe9ff"/><circle cx="28" cy="3" r="5" fill="#7fe9ff"/></g></g>`;
    let odsloniete = null;
    function podium(box, g) {
      const M = X.podium.miejsca(g.podium), czas = X.podium.czas(M.length), start = X.recvAt() + (g.t == null ? czas : g.t) - czas;
      // Szerokość na osobę w vw. Samotna osoba na stopniu ma zawsze miejsce na punkty.
      const waga = r => r === 1 ? 1.3 : 1, suma = l => l.reduce((s, m) => s + m.ids.length * waga(m.rank), 0), grupy = M.filter(m => m.ids.length > 1), solo = M.length - grupy.length;
      let u = Math.min(18, 84 / suma(M)); const ciasno = u < 13; if (ciasno && grupy.length) u = Math.min(18, (84 - 14.5 * solo) / suma(grupy));
      const nick = (t, w, stos, r) => `min(${r === 1 ? t.length > 11 ? 4.4 : 5.4 : t.length > 11 ? 3.4 : 4.2}vh,${((w - (stos ? .6 : 5)) / (.5 * Math.max(...t.split(/[\s-]+/).map(x => x.length + 1)))).toFixed(2)}vw)`;
      const stopnie = h("div", {class: "sz-stopnie"});
      box.append(h("div", {class: "sz-podium"}, h("h1", {text: "Królowie sera"}), stopnie));
      M.forEach(({rank, ids}, k) => {
        const w = ciasno && ids.length === 1 ? 14.5 : u * waga(rank), stos = w < 12, n = g.podium[ids[0]];
        const st = h("div", {class: "sz-stopien" + (stos ? " stos" : ""), "data-m": rank, style: `--w:${w.toFixed(2)}vw`},
          h("div", {class: "sz-osoby"}, ids.map((i, j) => {
            const o = h("div", {class: "sz-stoi", style: `--j:${j}`}, h("div", {class: "sz-postac"}));
            // Koronę noszą tylko zwycięzcy, więc trzeci gracz na niższym stopniu odkłada swoją.
            const strojenie = rank === 1 ? {usta: "u", rL: [62, 84], rP: [-62, -84], naGlowie: KORONA} : Object.assign({usta: "u"}, i % 10 === 2 ? {naGlowie: " "} : {});
            o.firstChild.innerHTML = `<svg viewBox="-175 -440 350 450" aria-hidden="true">${P.gracz("pod" + i, i, strojenie)}</svg>`;
            return o;
          })),
          h("div", {class: "sz-blok"},
            h("div", {class: "sz-tablice"}, ids.map(i => h("div", {class: "sz-tabl"}, X.avEl(g.pl[i][1]), h("b", {style: `font-size:${nick(g.pl[i][0], w, stos, rank)}`, text: g.pl[i][0]})))),
            h("div", {class: "sz-lokata"}, h("b", {text: String(rank)}), h("span", {text: `${ids.length > 1 ? "po " : ""}${n} ${X.plural(n, ids.length > 1 ? "porcji" : "porcja", "porcje", "porcji")}`}))));
        stopnie.append(st);
        const at = start + 420 + k * X.podium.odstep;
        const pokazStopien = () => {
          if (!st.isConnected) return;
          st.classList.add("jest");
          // Odświeżenie ekranu w trakcie nie powtarza wejścia, dźwięku ani konfetti.
          if (Date.now() - at > 320 || odsloniete && odsloniete.rank === rank && Math.abs(odsloniete.at - at) < 900) return;
          odsloniete = {rank, at};
          if (X.ruch(true) && st.animate) st.animate([{opacity: 0, transform: "translateY(14vh)"}, {opacity: 1, transform: "translateY(-1.2vh)", offset: .74}, {opacity: 1, transform: "none"}], {duration: 640, easing: "ease-out"});
          X.podium.medal(rank); if (rank === 1) X.podium.konfetti(box);
        };
        const za = at - Date.now(); if (za > 0) setTimeout(pokazStopien, za); else pokazStopien();
      });
    }
    /* ---------- FILMIK „JAK WYGLĄDA GRA” ---------- ten sam ekran co w meczu, dane z pokazPakiet() */
    let D = null;
    function pokaz(st) {
      if (!odswiez(st)) { koniecPokazu(); st.textContent = ""; tv(st); }
      D = U;
    }
    function koniecPokazu() { if (!D) return; if (U === D) { stopFilm(); U = null; } D.root.remove(); D = null; cisza(); }
    // Plansza tytułowa filmiku i zakończenie bez zdradzania wyniku
    function tytul(box, k) {
      const M = window.SZCZURY_TRYBY[k.tryb], il = h("div", {class: "sz-kafel"});
      box.textContent = ""; box.hidden = false; box.className = "sz-film sz-czolo"; il.innerHTML = ilustracja(k.tryb);
      box.append(il, h("div", {}, h("small", {text: k.koniec ? M.tytul : "Przykładowa partia"}), h("h1", {text: k.koniec ? "Co było w środku?" : M.tytul}), h("p", {text: k.koniec ? "Zagrajcie i sprawdźcie sami" : M.opis})));
    }
    // Wyjście z gry do menu: zatrzymaj dźwięk i klatki
    function wyjdz() { if (U) { stopFilm(); U = null; } }
    return {tv, odswiez, pokaz, koniecPokazu, wyjdz, scenka};
  };

  // Ilustracje trybów: kafle w poczekalni, ekran ról na TV
  function ilustracja(tryb) {
    const R = P.R, id = "il" + tryb;
    if (tryb === "C") return `<svg viewBox="0 0 400 260" aria-hidden="true"><rect width="400" height="260" fill="#123f4d"/><circle cx="286" cy="120" r="150" fill="url(#sz-cieplo)" opacity=".55"/><g transform="translate(46 172)">${[[0, 10], [1, 11], [2, 3]].map(([i, m]) => `<g transform="translate(${i * 100} 0)">${B.rura(m, 0, 0, true)}</g>`).join("")}</g><g transform="translate(246 72)">${B.rura(6, 0, 0, true)}</g><g transform="translate(318 240) scale(.5)">${R.lodowka(id, "A")}</g><g transform="translate(112 252) scale(.44)">${P.gracz(id + "s", 0, {nr: 0, rP: [-108, -20], wP: `<g transform="rotate(100) scale(.8)">${R.glowicaKlucza()}</g>`})}</g><g transform="translate(214 214) scale(.36)">${R.ser()}</g></svg>`;
    return `<svg viewBox="0 0 400 260" aria-hidden="true"><rect width="400" height="260" fill="#33205e"/><circle cx="110" cy="96" r="120" fill="#ff7a3d" opacity=".28"/><g transform="translate(100 100) scale(.56)">${P.kot(id + "k", {usta: "c"})}</g><path d="M-10 226H410" stroke="${P.INK}" stroke-width="42"/><path d="M-10 226H410" stroke="url(#sz-metal)" stroke-width="30"/><path d="M-10 226H410" stroke="#4fa39d" stroke-width="28"/><path d="M-10 218H410" stroke="#d9fff2" stroke-width="5" opacity=".7"/><path d="M150 70H214M136 104H196M158 138H204" stroke="#ffd45c" stroke-width="7" stroke-linecap="round"/><g transform="translate(286 196) rotate(-5) scale(.56)">${R.wozek(id, `<g transform="translate(-34 -66)">${P.gracz(id + "s", 3, {nr: 0, s: .84, rL: [108, 20], rP: [-108, -20]})}</g><g transform="translate(96 -170) scale(.6)">${R.ser()}</g>`)}</g></svg>`;
  }
  window.SZCZURY_OPIS = {opisRuchu, opisSceny, ilustracja, ikona, IKONA, OKO, esc};
})();
