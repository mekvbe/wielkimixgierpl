/* Szczury w kanale: kontroler na telefonie, poczekalnia i panel gospodarza.
   Telefon zna planszę publiczną i własne dane. Dozwolone pola liczy tą samą funkcją, której
   gospodarz używa do sprawdzenia ruchu, ale o wyniku zawsze decyduje gospodarz. */
(function () {
  "use strict";
  const Z = window.SZCZURY, P = window.SZCZURY_POSTACIE, B = window.SZCZURY_PLANSZA, O = window.SZCZURY_OPIS;
  const RURY = {17: "Korek", 18: "Korek", 21: "Zapora", 26: "Zapora", 19: "Ślepy łuk", 22: "Ślepy łuk", 5: "Prosta", 10: "Pozioma", 3: "Kolanko", 6: "Kolanko", 7: "Trójnik", 11: "Trójnik", 15: "Krzyżak"};
  const CO = {17: 1, 18: 1, 21: 1, 26: 1, 19: 1, 22: 1};
  const sprzet = v => [1, 2, 4].filter(x => v & x).map(x => ({1: "klucz", 2: "latarkę", 4: "kask"}[x])).join(" albo ");
  function karta(id) {
    if (typeof id === "number") return {n: RURY[id], o: CO[id] ? "Zablokowana w środku. Zajmuje pole i zamyka drogę." : "Połącz ją z czynną siecią. Możesz obrócić o 180°."};
    if (id === "bomb") return {n: "Petarda", o: "Usuń jedną rurę z planszy. Bazy i lodówek nie wysadzisz."};
    if (id === "nose") return {n: "Węch", o: "Sprawdź jedną lodówkę. Wynik zobaczysz tylko Ty."};
    return id[0] === "b" ? {n: "Awaria", o: `Zepsuj ${sprzet(+id[1])}. Ta osoba nie zbuduje rury, dopóki ktoś tego nie naprawi.`} : {n: "Naprawa", o: `Napraw ${sprzet(+id[1])} sobie albo komuś innemu.`};
  }
  const AKCJE = {
    build: ["Dobuduj tor", "Przedłuż wybraną trasę o 2 pola. Wózek rusza o 1."],
    drive: ["Jedź", "Jedź o 2 pola z prądem albo o 1 pod prąd."],
    rush: ["Sprint", "Jedź o 3 pola z prądem albo o 2 pod prąd. Hałas to dodatkowe 5%. Raz na mecz."],
    valve: ["Zakręć zawór", "Odwróć prąd wody. Wózek rusza o 1."],
    sniff: ["Powęsz", "Dowiedz się w sekrecie, gdzie jest ser. Wózek rusza o 1. Raz na mecz."],
    calm: ["Kocimiętka", "Uspokój kota. Wózek rusza o 1. Raz na mecz."],
    noise: ["Zawołaj kota", "Dodatkowe 10% czujności. Wózek stoi. Raz na mecz."],
    wait: ["Czekaj", "Wózek zostaje na miejscu."]
  };
  const ZASADY = {
    C: ["Trzy rundy. Na początku każdej dostajesz tajną rolę: szczur z ekipy albo koci agent. Jedna karta roli zostaje zakryta, więc agentów może być mniej, niż myślicie.",
      "W swojej turze zagraj jedną kartę albo odrzuć ją zakrytą. Potem dobierasz nową, dopóki są w talii.",
      "Ekipa buduje rury od bazy do trzech lodówek. Ser jest tylko w jednej. Rury odcięte od bazy szarzeją i nie działają.",
      "Zepsuty klucz, latarka lub kask blokują budowanie. Naprawa usuwa jedną awarię. Petarda usuwa rurę, a węch w sekrecie sprawdza lodówkę.",
      "Ekipa wygrywa rundę, gdy dotrze do sera. Jeśli wszystkim skończą się karty, wygrywają agenci.",
      "Za ser każda osoba z ekipy dostaje 3 porcje. Zamknięcie trasy i własna czynna rura na złotym polu dają po 1 porcji. Za porażkę ekipy agent dostaje od 3 do 5 porcji."],
    H: ["Wszyscy prowadzicie jeden wózek. Dojedźcie do lodówki z serem i wróćcie z nim do bazy, zanim kot się obudzi albo skończą się ruchy.",
      "W ekipie jest co najmniej jeden koci agent. Każdy zna tylko swoją rolę.",
      "Za polem 2 tor rozdziela się do lodówki A i B. Ser jest w jednej z nich. Pusta lodówka zmienia cel na drugą.",
      "Prawie każdy ruch budzi kota. Telefon pokazuje dokładny koszt, zanim zatwierdzisz.",
      "Prąd wody przyspiesza albo spowalnia wózek. Zawór odwraca jego kierunek.",
      "Raz na mecz możesz kogoś popilnować: w następnej turze ta osoba może tylko budować albo jechać. Dojazd z serem do bazy liczy się przed pobudką kota."]
  };

  window.SZCZURY_TELEFON = function (X, G) {
    const h = X.h, V = {klucz: "", sel: null, akc: null, d: 0, pil: null, zoom: 1, ox: 0, oy: 0, rola: false, lista: false, wyslano: "", widziana: ""};
    const pusc = () => { if (!V.trzymam) return; V.trzymam = false; document.querySelectorAll(".sz-rola.on").forEach(k => k.classList.remove("on")); };
    ["pointerup", "pointercancel", "blur", "keyup"].forEach(x => window.addEventListener && window.addEventListener(x, pusc));
    let kon = null, g = null, p = null, ja = -1;
    const N = i => (g.pl[i] || ["?"])[0];
    const btn = (txt, f, cls, o) => h("button", Object.assign({type: "button", class: "btn " + (cls || ""), text: txt, onclick: f}, o));
    const svgEl = (vb, s, cls) => { const d = h("div", {class: cls || "sz-ik"}); d.innerHTML = `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`; return d.firstChild; };
    const awatar = i => h("span", {class: "sz-av"}, X.avEl((g.pl[i] || [0, 0])[1]), h("i", {class: "sz-nr", style: `background:${P.kolor(i)}`, text: String(i + 1)}));

    /* ---------- WEJŚCIE ---------- */
    function telefon(root, stan) {
      P.defs(); g = stan;
      const PH = X.PH(), nick = PH.name.trim().toLowerCase(), gosp = X.gospodarz();
      ja = g.pl ? g.pl.findIndex(x => !x[2] && x[0].trim().toLowerCase() === nick) : -1;
      // Gospodarz bierze swoje dane prosto z silnika, bo jego telefon rysuje się przed wysyłką skrzynek.
      const pp = !gosp ? X.PP() : ja >= 0 && X.S().sz.key === g.key ? G.prywatne(ja) : null;
      p = pp && pp.sz && String(pp.sz.k).split(":")[0] === g.key ? pp.sz : null;
      kon = h("div", {class: "sz-tel"}); root.append(kon);
      if (g.ph === "setup" || !g.pl) return czekaj("Rozkładamy rury", "Za chwilę zaczynamy.");
      const kl = g.key + ":" + g.tk;
      if (V.klucz !== kl) { const nowaRunda = V.klucz.split(":")[0] !== g.key || V.runda !== g.r; Object.assign(V, {klucz: kl, sel: null, akc: null, pil: null, lista: false, d: 0, runda: g.r}); if (nowaRunda) Object.assign(V, {zoom: 1, ox: 0, oy: 0, rola: false, widziana: ""}); }
      maluj();
    }
    function czekaj(t, s) { kon.append(h("div", {class: "pcard pwait", style: "text-align:center"}, h("h2", {text: t}), s ? h("p", {class: "hint", text: s}) : null)); }
    function maluj() {
      if (!kon || !kon.isConnected) return;
      kon.textContent = ""; kon.className = "sz-tel f-" + g.ph;
      if (ja < 0) { czekaj("Trwa mecz", "Skład jest zamknięty do końca meczu. Dołączysz do następnego."); return panel(); }
      if (!p || g.ph === "role" && p.k !== V.klucz) { czekaj("Rozdaję karty…", ""); return panel(); }
      if (g.ph === "runda" && p.nag == null) { czekaj("Liczę porcje…", ""); return panel(); }
      if (g.ph === "role") ekranRoli();
      else if (g.ph === "runda") ekranRundy();
      else if (g.ph === "final") ekranKonca();
      else (g.try === "C" ? klasyczny : chaos)();
      if (V.rola) podgladRoli();
      if (V.lista) listaPilnowanych();
      panel();
    }
    const moja = () => g.ph === "tura" && g.w.tu === ja && V.wyslano !== V.klucz && p.k === V.klucz;
    function wyslij(v) {
      if (!moja() && v !== "gotowe") return;
      V.wyslano = v === "gotowe" ? V.wyslano : V.klucz;
      const k = V.klucz;
      X.phoneDo("sz", k, v);
      if (v !== "gotowe") setTimeout(() => { if (V.klucz === k && V.wyslano === k) { V.wyslano = ""; maluj(); } }, 6000);
      maluj();
    }

    /* ---------- ROLA ---------- */
    const opisRoli = a => a ? ["Koci agent", g.try === "C" ? "Nie pozwól ekipie dotrzeć do sera. Psuj sprzęt i ślepe rury podkładaj tak, żeby nikt nie nabrał podejrzeń." : "Nie pozwól ekipie wrócić z serem. Marnuj ruchy, zakręcaj zawór i budź kota, ale nie daj się rozpoznać."] : ["Szczur z ekipy", g.try === "C" ? "Doprowadź rury do lodówki z serem. Uważaj na kociego agenta." : "Pomóż dowieźć ser do bazy, zanim kot się obudzi. Uważaj na kociego agenta."];
    // Rola jest widoczna tylko, gdy trzymasz palec na karcie.
    function kartaRoli(po) {
      const [n, o] = opisRoli(p.rola), k = h("button", {type: "button", class: "sz-rola" + (V.trzymam ? " on" : ""), "aria-label": "Przytrzymaj, aby zobaczyć rolę"});
      const przod = h("div", {class: "sz-rola-p " + (p.rola ? "agent" : "ekipa")}), tyl = h("div", {class: "sz-rola-t"});
      przod.innerHTML = P.portret(ja, !!p.rola); przod.append(h("b", {text: n}), h("span", {text: o}));
      tyl.innerHTML = `<svg viewBox="-190 -210 380 370" aria-hidden="true">${P.kot("tk", {usta: "u"})}</svg>`; tyl.append(h("b", {text: "Przytrzymaj, aby zobaczyć rolę"}), h("span", {text: "Zasłoń ekran przed innymi"}));
      k.append(tyl, przod);
      const on = () => { V.trzymam = true; k.classList.add("on"); if (po) po(); };
      k.addEventListener("pointerdown", on); k.addEventListener("contextmenu", e => e.preventDefault());
      k.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); on(); } });
      return k;
    }
    function ekranRoli() {
      const ok = (g.got || []).includes(ja), start = g.st != null && g.st >= 0 ? (g.st === ja ? "Zaczynasz Ty" : "Zaczyna " + N(g.st)) : "";
      const b = btn(ok ? "Czekamy na resztę" : "Gotowe", () => wyslij("gotowe"), "primary big", {disabled: ok || V.widziana !== g.key + g.r});
      kon.append(h("div", {class: "sz-role-tel"}, h("small", {class: "eyebrow", text: g.try === "C" ? `Klasyczny • runda ${g.r} z 3` : "Chaos • Ucieczka z wózkiem"}), kartaRoli(() => { V.widziana = g.key + g.r; if (!ok) b.disabled = false; }), start ? h("p", {class: "sz-kto-start", text: start}) : null, b));
    }
    function podgladRoli() {
      const zamknij = () => { V.rola = false; maluj(); };
      kon.append(h("div", {class: "sz-nakladka", role: "dialog", "aria-label": "Moja rola"}, kartaRoli(), btn("Wróć do gry", zamknij, "big")));
    }
    function gora(dod) {
      const tu = g.w.tu, m = g.ph === "tura" && tu === ja;
      return h("div", {class: "sz-gora" + (m ? " moja" : "")}, awatar(g.ph === "film" && g.f && g.f.k.a != null ? g.f.k.a : tu), h("div", {}, h("b", {text: g.ph === "film" ? "Patrz na telewizor" : m ? (V.wyslano === V.klucz ? "Wysyłam ruch…" : "Twoja kolej") : "Kolej: " + N(tu)}), h("small", {text: dod})), btn("Moja rola", () => { V.rola = true; maluj(); }, "sz-rola-btn"));
    }

    /* ---------- PLANSZA: palec przesuwa, dwa palce powiększają ---------- */
    function plansza(r, stuk, wys) {
      const box = h("div", {class: "sz-tplansza", style: wys ? `min-height:${wys}px` : ""}), s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("preserveAspectRatio", "xMidYMid meet"); s.setAttribute("class", "sz-svg" + (X.ruch() ? "" : " stoi")); s.innerHTML = r.svg; box.append(s);
      const [x0, y0, w, hh] = r.vb;
      const ustaw = () => { V.zoom = Math.max(1, Math.min(4, V.zoom)); const W = w / V.zoom, H = hh / V.zoom, mx = (w - W) / 2, my = (hh - H) / 2; V.ox = Math.max(-mx, Math.min(mx, V.ox)); V.oy = Math.max(-my, Math.min(my, V.oy)); s.setAttribute("viewBox", `${x0 + mx + V.ox} ${y0 + my + V.oy} ${W} ${H}`); };
      const skala = () => { const b = s.getBoundingClientRect(); return 1 / Math.min(b.width / (w / V.zoom), b.height / (hh / V.zoom)); };
      const pal = new Map(); let ruszony = 0, dyst = 0;
      s.addEventListener("pointerdown", e => { try { s.setPointerCapture(e.pointerId); } catch (x) {} pal.set(e.pointerId, [e.clientX, e.clientY]); if (pal.size === 1) ruszony = 0; else dyst = 0; });
      s.addEventListener("pointermove", e => {
        const a = pal.get(e.pointerId); if (!a) return;
        const dx = e.clientX - a[0], dy = e.clientY - a[1]; pal.set(e.pointerId, [e.clientX, e.clientY]); ruszony += Math.abs(dx) + Math.abs(dy);
        if (pal.size === 1) { if (ruszony > 9) { const k = skala(); V.ox -= dx * k; V.oy -= dy * k; ustaw(); } }
        else { const [q, z] = [...pal.values()], d = Math.hypot(q[0] - z[0], q[1] - z[1]); if (dyst) { V.zoom *= d / dyst; ustaw(); } dyst = d; ruszony = 99; }
      });
      const koniec = e => {
        if (!pal.has(e.pointerId)) return; pal.delete(e.pointerId); dyst = 0;
        if (e.type !== "pointerup" || ruszony > 9 || pal.size || !stuk) return;
        const m = s.getScreenCTM(); if (!m) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); stuk(q.x, q.y);
      };
      s.addEventListener("pointerup", koniec); s.addEventListener("pointercancel", koniec);
      s.addEventListener("wheel", e => { e.preventDefault(); V.zoom *= e.deltaY < 0 ? 1.12 : .89; ustaw(); }, {passive: false});
      const ik = (d, t, f) => { const b = h("button", {type: "button", class: "iconbtn", "aria-label": t, title: t, onclick: () => { f(); ustaw(); }}); b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return b; };
      box.append(h("div", {class: "sz-lupy"}, ik('<path d="M12 5v14M5 12h14"/>', "Przybliż planszę", () => { V.zoom *= 1.4; }), ik('<path d="M5 12h14"/>', "Oddal planszę", () => { V.zoom /= 1.4; }), ik('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', "Pokaż całą planszę", () => { V.zoom = 1; V.ox = V.oy = 0; })));
      ustaw(); return box;
    }

    /* ---------- KLASYCZNY ---------- */
    const twarz = (id, m) => typeof id === "number" ? svgEl("-56 -56 112 112", B.rura(m || id, 0, 0, true)) :
      id === "bomb" ? svgEl("-90 -150 180 215", P.R.petarda("pk")) : id === "nose" ? svgEl("-190 -420 380 440", `<g>${P.szczur("wn", {f: "hsl(210 34% 66%)", k: "#ffb547", usta: "s"})}</g>`) :
      svgEl("-62 -62 124 124", [1, 2, 4].filter(v => +id[1] & v).map((v, i, a) => { const s = O.ikona(v), krzyz = id[0] === "b"; return `<g transform="translate(${a.length > 1 ? (i ? 25 : -25) : 0} ${a.length > 1 ? (i ? 20 : -20) : 0}) scale(${a.length > 1 ? .66 : 1})">${krzyz ? s.replace(/<\/?svg[^>]*>/g, "") : s.replace(/<\/?svg[^>]*>/g, "").replace(/<path d="M-44 44L44 -44"[^>]*>/g, "")}</g>`; }).join("") + (id[0] === "f" ? `<g transform="translate(36 36)"><circle r="19" fill="#36e08c" stroke="${P.INK}" stroke-width="5"/><path d="M-9 0L-2 8L10 -7" fill="none" stroke="#04331c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>` : ""));
    function klasyczny() {
      const w = g.w, m = moja(), s = V.sel, id = s ? p.reka[s.k] : null, rura = typeof id === "number", stan = {board: Object.fromEntries(w.b), broken: w.br, open: w.o};
      if (s && id === undefined) { V.sel = null; return klasyczny(); }
      const mozna = id != null && !s.precz ? Z.zagrania(stan, ja, id) : [], naPlanszy = rura || id === "bomb";
      const pola = naPlanszy && m ? [...new Set(mozna.map(a => a.p))] : [];
      const r = B.klasyczna({board: stan.board, open: w.o, ser: w.ser >= 0 ? w.ser : null, cele: pola, wybor: s && s.p != null && naPlanszy ? {p: s.p, m: rura ? s.m : 0} : null}, "P");
      const stuk = (x, y) => {
        if (!pola.length) return;
        let naj = null, dn = 95; pola.forEach(q => { const [a, b] = B.xy(q), d = Math.hypot(a - x, b - y); if (d < dn) { dn = d; naj = q; } });
        if (naj == null) return;
        if (rura) { const ms = mozna.filter(a => a.p === naj).map(a => a.m); s.m = s.p === naj && ms.length > 1 ? ms.find(q => q !== s.m) : ms.includes(s.m) ? s.m : ms[0]; }
        s.p = naj; maluj();
      };
      const zep = [1, 2, 4].filter(v => w.br[ja] & v), wech = Object.keys(p.wech || {});
      kon.append(gora(`Runda ${g.r} z 3 • Twoje porcje: ${p.suma}`), plansza(r, stuk));
      const stany = h("div", {class: "sz-stany"});
      zep.forEach(v => { const e = h("span", {class: "zly"}); e.innerHTML = O.ikona(v); e.append(O.IKONA[v] + ": awaria"); stany.append(e); });
      wech.forEach(n => stany.append(h("span", {class: p.wech[n] ? "ser" : ""}, `Lodówka ${"ABC"[n]}: ${p.wech[n] ? "ser" : "pusta"}`)));
      if (stany.firstChild) kon.append(stany);
      const reka = h("div", {class: "sz-reka", style: `--n:${p.reka.length > 4 ? 3 : 2}`}, p.reka.map((c, k) => {
        const b = h("button", {type: "button", class: "sz-karta" + (s && s.k === k ? " on" : "") + (typeof c === "number" ? " rura" : c === "bomb" ? " bomba" : c === "nose" ? " nos" : c[0] === "b" ? " awaria" : " naprawa"), "aria-pressed": String(!!(s && s.k === k)), "aria-label": karta(c).n, onclick: () => { V.sel = s && s.k === k ? null : {k, m: typeof c === "number" ? c : 0, p: null}; maluj(); }}, twarz(c, s && s.k === k ? s.m : 0), h("small", {text: karta(c).n}));
        return b;
      }));
      const dol = h("div", {class: "sz-dol"}, reka); kon.append(dol);
      if (!s) { dol.append(h("p", {class: "hint sz-podp", text: !p.reka.length ? "Nie masz już kart. Czekaj na koniec rundy." : m ? "Wybierz kartę" : g.os ? O.opisRuchu(g.os, N) : "Możesz obejrzeć swoje karty"})); return; }
      const K = karta(id); dol.append(h("div", {class: "sz-op"}, h("b", {text: K.n}), h("span", {text: s.precz ? "Karta trafi na stos zakryta. Nikt jej nie zobaczy." : K.o})));
      if (!m) return;
      if (!s.precz && !naPlanszy) {
        const cel = a => { const on = s.p === a.p && s.v === a.v; return h("button", {type: "button", class: "sz-cel-b" + (on ? " on" : ""), "aria-pressed": String(on), onclick: () => { s.p = a.p; s.v = a.v; maluj(); }}, id === "nose" ? h("i", {class: "sz-lit", text: "ABC"[a.p]}) : awatar(a.p), h("span", {}, id === "nose" ? "Lodówka " + "ABC"[a.p] : a.p === ja ? "Ty" : N(a.p), a.v ? h("small", {text: O.IKONA[a.v]}) : null)); };
        dol.append(mozna.length ? h("div", {class: "sz-cele"}, mozna.map(cel)) : h("p", {class: "why", text: id === "nose" ? "Wszystkie lodówki są otwarte." : id[0] === "f" ? "Nikt nie potrzebuje tej naprawy." : "Ten sprzęt jest już zepsuty u wszystkich."}));
      } else if (!s.precz && !mozna.length) dol.append(h("p", {class: "why", text: rura && w.br[ja] ? "Najpierw napraw sprzęt. Teraz nie możesz budować." : "Ta karta nie ma teraz wolnego miejsca."}));
      else if (!s.precz && s.p == null) dol.append(h("p", {class: "hint sz-podp", text: rura ? "Dotknij podświetlonego pola" : "Dotknij rury na planszy"}));
      const opc = rura && s.p != null ? mozna.filter(a => a.p === s.p).map(a => a.m) : null, gotow = s.precz || s.p != null;
      dol.append(h("div", {class: "sz-przyciski"},
        s.precz ? btn("Anuluj", () => { s.precz = false; maluj(); }) : btn("Odrzuć", () => { s.precz = true; s.p = null; maluj(); }),
        rura && !s.precz ? btn("Obróć", () => { s.m = opc ? opc.find(q => q !== s.m) || s.m : Z.obrot(s.m); maluj(); }, "", {disabled: opc ? opc.length < 2 : Z.obrot(s.m) === s.m}) : null,
        !s.precz && s.p != null ? btn("Cofnij", () => { s.p = null; s.v = undefined; maluj(); }) : null,
        btn(s.precz ? "Odrzuć kartę" : "Zatwierdź", () => wyslij(s.precz ? {k: s.k, p: -1} : {k: s.k, p: s.p, m: rura ? s.m : 0, v: s.v}), "primary", {disabled: !gotow})));
    }

    /* ---------- CHAOS ---------- */
    function chaos() {
      const w = g.w, u = g.u, m = moja(), uz = Object.fromEntries((p.uz || []).map(x => [x, 1])), pil = w.wa.includes(ja);
      const G0 = {n: g.pl.length, B: u.B, D: u.D, lim: u.lim, t: w.t, cat: w.cat, x: w.x, side: w.s, dest: w.de, built: {"1": w.bu[0], "-1": w.bu[1]}, got: !!w.got, wrong: w.wr, flow: w.fl, gold: null, watched: w.wa, start: w.st};
      if (!V.d) V.d = w.de;
      const d = Z.kierunek(G0, V.d), wolno = q => Z.wybory(G0, uz, pil, q), a = V.akc, plan = a ? Z.plan(G0, a, d) : null;
      const r = B.chaos({D: u.D, x: w.x, s: w.s, bu: a === "build" && plan ? {"1": d === 1 ? plan.b : w.bu[0], "-1": d === -1 ? plan.b : w.bu[1]} : {"1": w.bu[0], "-1": w.bu[1]}, de: a ? d : w.de, fl: plan ? plan.flow : w.fl, got: !!w.got, wr: w.wr, serW: w.got ? w.de : 0, duch: plan && plan.track.length ? plan.track[plan.track.length - 1] : null}, "P");
      kon.append(gora(`Ruch ${Math.min(w.t + 1, u.lim)} z ${u.lim}` + (p.ser ? ` • ser jest w ${p.ser === 1 ? "A" : "B"}` : "")), plansza(r, null, 130));
      const dl = a ? Z.koszt(G0, a) : 0, po = Math.max(0, Math.min(100, w.cat + dl));
      const pas = h("div", {class: "sz-tkot", "data-stan": (a ? po : w.cat) >= 75 ? "zle" : (a ? po : w.cat) >= 45 ? "uwaga" : "ok"}, h("span", {text: "Czujność kota"}), h("div", {class: "sz-pasek"}, h("i", {style: `transform:scaleX(${Math.min(w.cat, a ? po : 100) / 100})`}), a ? h("u", {style: `left:${Math.min(w.cat, po)}%;width:${Math.abs(po - w.cat)}%`, class: dl < 0 ? "mniej" : ""}) : null), h("b", {class: "num", text: a ? `${w.cat}% → ${po}%` : w.cat + "%"}));
      kon.append(pas);
      const dol = h("div", {class: "sz-dol"}); kon.append(dol);
      if (pil && g.ph === "tura" && w.tu === ja) dol.append(h("p", {class: "why", text: "Ktoś Cię pilnuje. W tej turze możesz tylko budować albo jechać."}));
      if (!a) {
        const lacznie = new Set(wolno(1).concat(wolno(-1)));
        dol.append(h("div", {class: "sz-akcje"}, Z.AKCJE.map(id => { const c = Z.koszt(G0, id); return h("button", {type: "button", class: "sz-akcja", disabled: !lacznie.has(id), onclick: () => { V.akc = id; if (!wolno(V.d).includes(id)) V.d = -V.d; maluj(); }}, h("b", {text: AKCJE[id][0]}), h("small", {text: uz[id] ? "zużyte" : (c > 0 ? "+" : c < 0 ? "−" : "") + Math.abs(c) + "%"})); })));
        if (!m) dol.append(h("p", {class: "hint sz-podp", text: g.os ? O.opisRuchu(g.os, N) : "Poczekaj na swoją kolej"}));
        return;
      }
      const wybor = !w.got && !w.wr, ost = plan.track[plan.track.length - 1], gdzie = q => q[0] === 0 ? "baza" : "pole " + q[0];
      dol.append(h("div", {class: "sz-op"}, h("b", {text: AKCJE[a][0]}), h("span", {text: AKCJE[a][1]})));
      if (wybor) dol.append(h("div", {class: "seg wide sz-trasa", role: "group", "aria-label": "Trasa"}, [1, -1].map(q => h("button", {type: "button", "aria-pressed": String(d === q), disabled: !wolno(q).includes(a), text: "Do lodówki " + (q === 1 ? "A" : "B"), onclick: () => { V.d = q; maluj(); }}))));
      const skutki = [ost ? `Wózek: ${gdzie([w.x])} → ${gdzie(ost)}` : "Wózek stoi", w.got ? "Wieziecie ser: +1% za ruch" : ""].filter(Boolean);
      const dom = ost && ost[0] === 0 && w.got;
      if (plan.dojazd) skutki.push(`Otworzycie lodówkę ${plan.dojazd === 1 ? "A" : "B"}`);
      if (dom) skutki.push("Ser trafi do bazy. Ekipa wygra!");
      dol.append(h("p", {class: "sz-skutki", text: skutki.join(" • ")}));
      if (!dom && po >= 100) dol.append(h("p", {class: "why", text: "Ten ruch obudzi kota!"})); else if (!dom && w.t + 1 >= u.lim) dol.append(h("p", {class: "why", text: "To ostatni ruch meczu."}));
      if (!m) { dol.append(h("div", {class: "sz-przyciski"}, btn("Wróć", () => { V.akc = null; maluj(); }))); return; }
      if (!uz.mark) dol.append(h("button", {type: "button", class: "sz-pilnuj" + (V.pil != null ? " on" : ""), onclick: () => { V.lista = true; maluj(); }}, svgEl("-60 -60 120 120", O.OKO.replace(/<\/?svg[^>]*>/g, "")), V.pil != null ? "Pilnujesz: " + N(V.pil) : "Popilnuj kogoś przy okazji"));
      dol.append(h("div", {class: "sz-przyciski"}, btn("Anuluj", () => { V.akc = null; V.pil = null; maluj(); }), btn("Zatwierdź", () => wyslij({id: a, d, mark: V.pil}), "primary", {disabled: !wolno(d).includes(a)})));
    }
    function listaPilnowanych() {
      const w = g.w, zam = i => { V.pil = i; V.lista = false; maluj(); };
      kon.append(h("div", {class: "sz-nakladka", role: "dialog", "aria-label": "Kogo pilnujesz?"}, h("h2", {text: "Kogo pilnujesz?"}), h("p", {class: "hint", text: "W następnej turze ta osoba może tylko budować albo jechać. Masz to raz na mecz."}),
        h("div", {class: "sz-cele jedna"}, g.pl.map((x, i) => i === ja ? null : h("button", {type: "button", class: "sz-cel-b" + (V.pil === i ? " on" : ""), disabled: w.wa.includes(i), onclick: () => zam(i)}, awatar(i), h("span", {}, N(i), w.wa.includes(i) ? h("small", {text: "już pilnowana osoba"}) : null)))),
        btn(V.pil != null ? "Nie pilnuję nikogo" : "Wróć", () => zam(null), "big")));
    }

    /* ---------- WYNIKI ---------- */
    const buzia = () => { const d = h("div", {class: "sz-buzia"}); d.innerHTML = P.portret(ja, g.ph === "runda" && !!p.rola || g.try === "H" && !!g.wy && !!p.rola); return d; };
    function ekranRundy() {
      const y = g.wy, a = p.rola, dobrze = y.win ? !a : a;
      kon.append(h("div", {class: "pcard pwait sz-koniec", style: "text-align:center"}, buzia(), h("small", {class: "eyebrow", text: `Runda ${g.r} z 3`}), h("h2", {text: y.win ? "Ekipa ma ser!" : y.ag.length ? "Kot wygrywa rundę" : "Runda bez sera"}), h("b", {class: "sz-nagroda" + (dobrze ? " ok" : ""), text: "+" + p.nag}), h("p", {text: "Twoje porcje: " + p.suma}), h("p", {class: "hint", text: y.ag.length ? (y.ag.length > 1 ? "Koci agenci: " : "Koci agent: ") + y.ag.map(N).join(", ") : "Agenta nie było!"})));
    }
    function ekranKonca() {
      const y = g.wy;
      if (g.try === "H") return void kon.append(h("div", {class: "pcard pwait sz-koniec", style: "text-align:center"}, buzia(), h("small", {class: "eyebrow", text: "Koniec meczu"}), h("h2", {text: !y ? "Mecz przerwany" : (y.win ? !p.rola : p.rola) ? "Wygrywasz!" : "Tym razem się nie udało"}), y ? h("p", {text: y.win ? "Ser wrócił do bazy." : "Kot i jego agenci są górą."}) : null, y ? h("p", {class: "hint", text: (y.ag.length > 1 ? "Koci agenci: " : "Koci agent: ") + y.ag.map(N).join(", ")}) : null));
      const m = 1 + g.podium.filter(x => x > g.podium[ja]).length, rem = g.podium.filter(x => x === g.podium[ja]).length > 1;
      kon.append(h("div", {class: "pcard pwait sz-koniec", style: "text-align:center"}, buzia(), h("small", {class: "eyebrow", text: "Koniec meczu"}), h("h2", {text: `${m}. miejsce${rem ? " ex aequo" : ""}`}), h("b", {class: "sz-nagroda ok", text: String(p.suma)}), h("p", {text: X.plural(p.suma, "porcja sera", "porcje sera", "porcji sera")})));
    }

    /* ---------- GOSPODARZ ---------- */
    function sterowanie() {
      const s = X.S().sz, b = [];
      if (!s || !s.players) return b;
      const lista = s.players.map((x, i) => i);
      if (s.phase === "role") {
        if (s.tryb === "C" && s.runda === 1) {
          b.push(btn(s.mlody == null ? "Kto jest najmłodszy?" : "Zaczyna " + s.players[s.mlody].name + ". Zmień", () => {
            const d = okno("Kto jest najmłodszy?", h("p", {class: "hint", text: "Ta osoba zaczyna pierwszą rundę."}), h("div", {class: "sz-cele"}, lista.map(i => h("button", {type: "button", class: "sz-cel-b" + (s.mlody === i ? " on" : ""), onclick: () => { d.close(); G.wskazMlodego(i); }}, X.avEl(s.players[i].av), h("span", {text: s.players[i].name})))));
          }, s.mlody == null ? "primary" : ""));
        }
        b.push(btn("Zacznij rundę", G.ruszaj, "", {disabled: s.tryb === "C" && s.runda === 1 && s.mlody == null}));
      } else if (s.phase === "film") b.push(btn("Pomiń animację", G.pomin));
      else if (s.phase === "tura" && G.poza().includes(G.tura())) b.push(btn(`${s.players[G.tura()].name} jest offline. Pomiń ruch`, G.zastap));
      else if (s.phase === "runda") b.push(btn(s.runda < 3 ? `Runda ${s.runda + 1}` : "Pokaż podium", G.dalej, "primary big"));
      return b;
    }
    function panel() { if (!X.gospodarz()) return; const b = sterowanie(); if (b.length) kon.append(h("div", {class: "sz-panel"}, h("small", {text: "Gospodarz"}), ...b)); }
    function host(root) {
      const s = X.S().sz; if (!s.players) return;
      const co = {role: "Gracze sprawdzają role", tura: "Kolej: " + s.players[s.phase === "tura" ? G.tura() : 0].name, film: "Animacja na telewizorze", runda: "Koniec rundy"}[s.phase] || "";
      root.append(h("div", {class: "setupwrap"}, h("section", {class: "sgroup"}, h("div", {class: "sgroup-b sgroup-pad"}, h("div", {class: "eyebrow", text: s.tryb === "C" ? `Klasyczny • runda ${s.runda} z 3` : "Chaos"}), h("p", {text: co}), h("div", {class: "sz-panel"}, ...sterowanie()))), h("p", {class: "hint", text: "Role i karty graczy są tajne także dla prowadzącego."})));
    }

    /* ---------- POCZEKALNIA ---------- */
    function kafle(c, zmien) {
      P.defs();
      return h("div", {class: "sz-tryby", role: "radiogroup", "aria-label": "Tryb gry"}, ["C", "H"].map(t => {
        const T = window.SZCZURY_TRYBY[t], on = c.tryb === t, k = h("div", {class: "sz-tryb" + (on ? " on" : "")});
        const wyb = h("button", {type: "button", class: "sz-tryb-w", role: "radio", "aria-checked": String(on), disabled: !zmien, onclick: () => zmien && !on && zmien(t)}, h("span", {class: "sz-il"}), h("small", {text: T.nazwa}), h("b", {text: T.tytul}), h("span", {class: "sz-tryb-o", text: T.opis}), h("em", {text: T.cechy}), zmien ? h("strong", {text: on ? "Wybrany" : "Wybierz"}) : null);
        wyb.querySelector(".sz-il").innerHTML = O.ilustracja(t);
        k.append(wyb, h("button", {type: "button", class: "linkbtn", "aria-haspopup": "dialog", text: "Zasady", onclick: () => zasady(t)})); return k;
      }));
    }
    function okno(tyt, ...tresc) {
      const d = h("dialog", {class: "family-note sz-okno", "aria-label": tyt, onclose: () => d.remove()}, h("h2", {text: tyt}), ...tresc, btn("Zamknij", () => d.close(), "primary"));
      d.addEventListener("keydown", e => e.stopPropagation()); document.body.append(d); d.showModal(); return d;
    }
    function zasady(t) { const T = window.SZCZURY_TRYBY[t]; okno(`${T.nazwa}: ${T.tytul}`, h("ol", {class: "sz-zasady"}, ZASADY[t].map(x => h("li", {text: x})))); }
    // Pokaz animacji: steruje telewizorem i ma mały podgląd w telefonie
    function pokaz() {
      const podgl = h("div", {class: "sz-podglad-demo"}), wybor = h("div", {class: "sz-dema"}), ster = h("div", {class: "sz-przyciski"});
      const D = G.demo; let gr = null;
      const odsw = () => {
        if (gr) gr.stop(); gr = null; podgl.textContent = ""; wybor.textContent = ""; ster.textContent = "";
        Object.entries(G.DEMA).forEach(([id, [n]]) => wybor.append(btn(n, () => G.pokaz(id), D.on && D.kind === id ? "on" : "")));
        if (!D.on) { podgl.append(h("p", {class: "hint", text: "Wybierz pokaz. Obejrzysz go tutaj i na telewizorze, z dźwiękiem na TV."})); return; }
        const k = D.lista[D.i], sc = window.SZCZURY_SCENY.scena(Object.assign({flow: 1, nicki: G.NICKI}, k)), e = window.SZCZURY_FILM.svg(sc); podgl.append(e);
        gr = window.SZCZURY_FILM.podlacz(e, sc); gr.graj(performance.now() - D.t, 1, !X.ruch(), null, true);
        ster.append(btn("Wstecz", () => G.pokazDalej(-1), "", {disabled: !D.i}), btn("Dalej", () => G.pokazDalej(1)), btn("Zatrzymaj", G.pokazStop));
      };
      D.zmiana = odsw;
      const d = okno("Zobacz, jak wygląda gra", podgl, ster, wybor); d.classList.add("sz-okno-demo"); d.addEventListener("close", () => { D.zmiana = null; if (gr) gr.stop(); G.pokazStop(); }); odsw();
    }
    function lobby(c, zmien) { return h("div", {class: "sz-lobby"}, kafle(c, zmien), h("button", {type: "button", class: "settings-link sz-zobacz", "aria-haspopup": "dialog", text: "Zobacz, jak wygląda gra", onclick: pokaz})); }
    // Telefon gościa w poczekalni: aktualny wybór gospodarza
    function poczekalnia(root, tryb) { root.append(h("div", {class: "pcard sz-gosc"}, h("small", {class: "eyebrow", text: "Szczury w kanale"}), h("h2", {text: "Gospodarz wybiera tryb"}), kafle({tryb}, null), h("p", {class: "hint", text: "Rolę dostaniesz na telefon po starcie."}))); }
    return {telefon, host, lobby, poczekalnia, zasady, pokaz};
  };
})();
