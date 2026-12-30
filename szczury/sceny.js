/* Szczury w kanale: reżyseria scen. Każda funkcja zwraca opis dla SZCZURY_FILM.
   Kadr 1000x640, podłoga na y=570. d: {a: wykonawca, c: cel, v: sprzęt, lit: litera lodówki, n: liczba graczy, ...} */
(function () {
  "use strict";
  const P = window.SZCZURY_POSTACIE, F = window.SZCZURY_FILM, R = P.R, {g, p, L, INK, gracz, kot, lapa} = P, {czastki, fala, tor, E, szum} = F;
  const PODLOGA = 570;
  const swiatlo = (x, y, r, k, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sz-cieplo)" opacity="${o == null ? .3 : o}"${k ? ` style="filter:hue-rotate(${k}deg)"` : ""}/>`;
  // Spokojne tło kanału: łuk tunelu, cegły, podłoga. Kolor niesie nastrój sceny.
  const tlo = (h, x) => {
    x = x || 500;
    const c = (l, s) => `hsl(${h} ${s || 38}% ${l}%)`;
    return `<rect x="0" y="0" width="1000" height="640" rx="44" fill="${c(13)}"/><ellipse cx="${x}" cy="330" rx="470" ry="330" fill="${c(20)}" opacity=".8"/><ellipse cx="${x}" cy="330" rx="330" ry="250" fill="${c(27)}" opacity=".7"/>` +
      `<g fill="none" stroke="${c(29)}" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M70 120H140M100 156H170M846 96H920M880 132H944M60 392H120M884 372H950M856 408H910M96 428H150"/></g>` +
      `<path d="M0 ${PODLOGA - 12}H1000V596a44 44 0 0 1-44 44H44A44 44 0 0 1 0 596Z" fill="${c(9)}"/><path d="M0 ${PODLOGA - 12}H1000" stroke="${c(33)}" stroke-width="6" opacity=".7"/>`;
  };
  const sz = (id, i, x, o) => gracz(id, i, Object.assign({x, y: PODLOGA, s: 1, rL: [0, 0], rP: [0, 0]}, o));
  // domyślne ułożenie łap: opuszczone wzdłuż ciała
  const DOL = {L: [-28, 94], P: [28, 94]};
  const spocz = (id, s) => ({[id + "." + s]: [[0, DOL[s][0], DOL[s][1]]]});
  const gwiazdki = (id, n, x, y, t0, dl, v, f) => czastki({id, n, x, y, t0, dl: dl || 700, v: v || 170, wach: 360, sk: u => 1 - u * .6, obr: 200, svg: R.gwiazda(20, f)});
  const klaps = (t, sila, ms) => [[t - 90, 1], [t, 1 - sila, "o"], [t + ms * .35, 1 + sila * .4, "o"], [t + ms, 1, "o"]];
  const S = {};

  /* ---------- AWARIE ---------- */
  S.awaria2 = d => {
    const id = "r", isk = gwiazdki("i", 6, 520, 392, 1130, 500, 110, "#ffd35a");
    return {
      dur: 2500, foto: 1900, dz: 0,
      svg: tlo(228, 420) + p("noc", `<rect width="1000" height="640" rx="44" fill="#070a1c"/>`, 'style="opacity:0"') + sz(id, d.c, 330, {s: 1.12, wP: g(0, 6, p("lat", R.latarka("l")), 90)}) + isk.svg,
      zywe: [[id, 1]],
      rece: Object.assign(spocz(id, "L"), {[id + ".P"]: [[0, 88, 30], [350, 96, 10], [1200, 96, 10], [1330, 74, -22, "o"], [1420, 92, 34], [1510, 74, -22], [1600, 92, 34], [1690, 78, -10], [2150, 58, 66]]}),
      t: {
        "l.snop": {o: [[0, 1], [420, 1], [460, .15, "s"], [540, .9, "s"], [640, .2, "s"], [700, 1, "s"], [860, .1, "s"], [930, .55, "s"], [1010, .12, "s"], [1080, .8, "s"], [1140, 0, "s"]], sy: [[0, 1], [900, .9], [1130, .5]]},
        noc: {o: [[0, 0], [420, 0], [460, .35, "s"], [540, 0, "s"], [640, .35, "s"], [700, 0, "s"], [860, .4, "s"], [930, .2, "s"], [1010, .4, "s"], [1080, .1, "s"], [1140, .55, "s"], [2500, .45]]},
        [id + ".cialo"]: {r: [[0, 0], [380, 3], [1140, 3], [1260, -5, "o"], [1800, 0], [2300, 0]], sy: [[1750, 1], [2050, .95]]},
        [id + ".glowa"]: {r: [[1700, 0], [2050, 8]], y: [[1700, 0], [2050, 10]]},
        [id + ".uchoL"]: {r: [[0, 0], [1140, 0], [1200, 14, "o"], [1750, 0], [2100, -34]]}, [id + ".uchoP"]: {r: [[0, 0], [1140, 0], [1200, -14, "o"], [1750, 0], [2100, 34]]},
        [id + ".ogon"]: {r: [[1750, 0], [2200, 16]]}
      },
      usta: {[id]: [[0, "u"], [450, "o"], [1750, "s"]]},
      wzrok: {[id]: [[0, 7, 2], [1140, 7, 2], [1260, 7, 8], [2000, 5, 9], [2300, 0, 4]]},
      brwi: {[id]: [[0, 0, 0], [450, -10, 0], [1700, -8, 0], [2000, 0, -18]]},
      kl: [isk.kl]
    };
  };
  S.awaria1 = d => {
    const id = "r", isk = gwiazdki("i", 8, 575, 418, 1040, 620, 190, "#fff0b0"), od = czastki({id: "o", n: 5, x: 575, y: 418, t0: 1040, dl: 800, v: 210, kat: -80, wach: 150, g: 260, obr: 900, svg: `<path d="M-9 -7L11 -3L4 9Z" fill="url(#sz-metal)" ${L} stroke-width="4"/>`});
    return {
      dur: 2500, foto: 1900, dz: 0,
      svg: tlo(206, 560) + g(660, 370, `<rect x="-62" y="-400" width="124" height="800" fill="url(#sz-rura)" ${L} stroke-width="8"/><path d="M-40 -400V400" stroke="#eafff8" opacity=".5" stroke-width="8"/>` + g(0, 0, R.sruba())) +
        g(660, 370, p("klucz", g(0, 10, R.glowicaKlucza()) + p("trz", g(0, 104, p("gnie", R.trzonekKlucza()))))) +
        sz(id, d.c, 360, {s: 1.1, wP: g(0, 4, p("reszta", g(0, -110, R.trzonekKlucza()), 'style="opacity:0"'), 150)}) + isk.svg + od.svg,
      zywe: [[id, 2]],
      rece: {[id + ".P"]: [[0, 92, 44], [300, 92, 44], [900, 100, 18], [1030, 100, 14], [1130, 40, -40, "o"], [1500, 74, 6], [2200, 70, 24]], [id + ".L"]: [[0, 88, 66], [300, 88, 66], [900, 100, 40], [1040, 100, 36], [1150, -70, 10, "o"], [1600, -34, 88]]},
      t: {
        klucz: {r: [[0, 66], [300, 66], [900, 84], [960, 82], [1030, 88]]},
        gnie: {r: [[0, 0], [500, 0], [1030, 26, "i"]]}, trz: {o: [[0, 1], [1040, 0, "s"]]}, reszta: {o: [[0, 0], [1040, 1, "s"]]},
        [id + ".cialo"]: {r: [[0, 4], [300, 8], [1030, -7, "i"], [1160, -16, "o"], [1420, 0, "b"]], x: [[0, 0], [1030, 0], [1180, -34, "o"], [1420, -24]], sx: klaps(1160, .06, 320)},
        [id + ".glowa"]: {r: [[1500, 0], [1850, 10]], y: [[1500, 0], [1850, 6]]},
        [id + ".uchoL"]: {r: [[1000, 0], [1080, 20, "o"], [1700, 0], [2050, -34]]}, [id + ".uchoP"]: {r: [[1000, 0], [1080, -20, "o"], [1700, 0], [2050, 34]]}
      },
      usta: {[id]: [[0, "z"], [1040, "o"], [1750, "s"]]},
      wzrok: {[id]: [[0, 8, 0], [1040, 8, 0], [1300, 8, -2], [1700, 8, 2]]},
      brwi: {[id]: [[0, 6, 16], [1000, 8, 20], [1080, -12, 0], [1700, -6, 0], [2000, 0, -18]]},
      kl: [isk.kl, od.kl, (t, daj) => { if (t > 300 && t < 1030) { const e = daj("klucz"); e.setAttribute("transform", e.getAttribute("transform") + ` rotate(${(1.6 * Math.sin(t / 18) * (t - 300) / 730).toFixed(2)})`); } }]
    };
  };
  S.awaria4 = d => {
    const id = "r", gw = czastki({id: "k", n: 7, x: 500, y: 190, t0: 720, dl: 760, v: 230, kat: -90, wach: 170, g: 330, obr: 700, svg: `<path d="M-14 -9L15 -5L3 13Z" fill="url(#sz-kask)" ${L} stroke-width="4"/>`});
    return {
      dur: 2500, foto: 1700, dz: 0,
      svg: tlo(262) + sz(id, d.c, 500, {s: 1.12, naGlowie: g(0, -152, p("kask", g(0, 0, R.kask("kk"), 0)))}) + p("nakr", g(0, 0, R.sruba())) + gw.svg +
        g(500, 158, p("orb", [0, 1, 2, 3].map(i => p("g" + i, R.gwiazda(22, "#ffe371"))).join(""), 'style="opacity:0"')),
      zywe: [[id, 3]],
      rece: {[id + ".L"]: [[0, -28, 94], [680, -28, 94], [820, -84, 20, "o"], [1250, -30, 90], [1700, -44, -72], [2500, -44, -72]], [id + ".P"]: [[0, 28, 94], [680, 28, 94], [820, 84, 20, "o"], [1250, 30, 90], [1700, 44, -72], [2500, 44, -72]]},
      t: {
        nakr: {x: [[0, 500], [710, 500, "l"], [1500, 800, "l"]], y: [[0, -90], [260, -90], [710, 158, "i"], [980, 60, "o"], [1330, 520, "i"], [1500, 470, "o"], [1660, 522, "i"]], r: [[260, 0], [710, 80, "l"], [1660, 460, "o"]], s: [[0, .8]]},
        "kk.pekniecie": {o: [[0, 0], [715, 1, "s"]]},
        kask: {r: [[0, 0], [710, 0], [800, -9, "o"], [1200, 7], [1500, 5]], y: [[700, 0], [740, 14, "o"], [900, -16, "o"], [1080, 0, "bo"]]},
        [id + ".cialo"]: {sy: [[0, 1], [700, 1], [770, .8, "o"], [980, 1.06, "o"], [1200, 1]], sx: [[0, 1], [700, 1], [770, 1.12, "o"], [980, .97, "o"], [1200, 1]], r: [[1200, 0], [1450, 4], [1700, -4], [1950, 3], [2200, 0]]},
        [id + ".uchoL"]: {r: [[700, 0], [780, -40, "o"], [1200, -16], [2300, -26]]}, [id + ".uchoP"]: {r: [[700, 0], [780, 40, "o"], [1200, 16], [2300, 26]]},
        orb: {o: [[850, 0], [1000, 1], [2200, 1], [2450, 0]]}
      },
      usta: {[id]: [[0, "u"], [420, "o"], [720, "z"], [1200, "s"]]},
      wzrok: {[id]: [[0, 0, 0], [260, 0, -9], [710, 0, -9], [900, -7, 3], [1150, 7, 3], [1400, -7, 3], [1650, 5, 2], [1900, 0, 0]]},
      brwi: {[id]: [[0, 0, 0], [350, -10, 0], [720, 6, 16], [1200, 0, -16]]},
      pow: {[id]: [[700, 0], [760, .85, "o"], [1000, .2], [2500, .25]]},
      kl: [gw.kl, (t, daj) => { for (let i = 0; i < 4; i++) { const k = t / 260 + i * 1.571, e = daj("g" + i); e.setAttribute("transform", `translate(${(Math.cos(k) * 150).toFixed(1)} ${(Math.sin(k) * 34).toFixed(1)}) scale(${(.75 + Math.sin(k) * .3).toFixed(2)})`); } }]
    };
  };

  /* ---------- NAPRAWY ---------- warsztat na beczce, wykonawca po lewej */
  const beczka = `<g transform="translate(680 ${PODLOGA})"><ellipse cy="6" rx="170" ry="18" fill="url(#sz-cien)"/><g ${L} stroke-width="8"><path d="M-128 -150H128Q146 -76 128 0H-128Q-146 -76 -128 -150Z" fill="url(#sz-drewno)"/><path d="M-138 -112H138M-138 -36H138" stroke="#54698a" stroke-width="16"/><path d="M-56 -148Q-64 -76 -56 -2M56 -148Q64 -76 56 -2" stroke="#7b3f23" stroke-width="5" fill="none"/><ellipse cy="-150" rx="134" ry="26" fill="#e0a062"/></g></g>`;
  function naprawa(d, przedmiot, extra) {
    const id = "r", isk = gwiazdki("i", 9, 680, 340, 1560, 760, 230, "#fff3b0");
    return {
      dur: 2500, foto: 2100, dz: 1,
      svg: tlo(186, 640) + p("blask", swiatlo(680, 340, 280, 0, 1), 'style="opacity:0"') + beczka + przedmiot + sz(id, d.a, 350, {s: 1.08, wP: extra.narz || "", lapyZTylu: true}) + isk.svg + (extra.svg || ""),
      zywe: [[id, 4]],
      rece: Object.assign(spocz(id, "L"), {[id + ".L"]: [[0, -28, 94], [1560, -28, 94], [1760, -60, -80, "b"], [2500, -56, -78]]}, extra.rece),
      t: Object.assign({
        blask: {o: [[1500, 0], [1680, .85, "o"], [2500, .4]]},
        [id + ".cialo"]: {r: [[0, 0], [300, 5], [1450, 5], [1650, 0]], y: [[1560, 0], [1720, -34, "o"], [1890, 0, "i"], [2020, -14, "o"], [2140, 0, "i"]]},
        [id + ".uchoL"]: {r: [[1500, 0], [1650, 14, "b"]]}, [id + ".uchoP"]: {r: [[1500, 0], [1650, -14, "b"]]}, [id + ".ogon"]: {r: [[1500, 0], [1700, -22, "b"]]}
      }, extra.t),
      usta: {[id]: [[0, "z"], [1500, "u"]]}, wzrok: {[id]: [[0, 8, 5], [1500, 8, 5], [1700, 0, 0]]}, brwi: {[id]: [[0, 4, 12], [1480, 4, 12], [1650, -9, 0, "b"]]},
      kl: [isk.kl].concat(extra.kl || [])
    };
  }
  const mlot = g(0, 2, p("mlot", g(0, 0, R.mlotek())), 180);
  const stuk = {"r.P": [[0, 84, 20], [360, 72, -66], [520, 96, -6, "i"], [600, 94, -14, "o"], [860, 72, -66], [1020, 96, -6, "i"], [1120, 92, -16, "o"], [1500, 70, 20], [1760, 60, -80, "b"], [2500, 56, -78]]};
  S.naprawa1 = d => {
    const st = gwiazdki("u", 5, 660, 390, 520, 380, 130, "#ffe371"), st2 = gwiazdki("w", 5, 660, 390, 1020, 380, 130, "#ffe371");
    return naprawa(d, g(680, 392, p("item", p("lewa", g(-60, 0, R.glowicaKlucza(), -90)) + p("prawa", g(38, 0, R.trzonekKlucza(), -90)) + p("szew", `<path d="M-4 -30V30M10 -28V28" stroke="#ffe08a" stroke-width="8" stroke-linecap="round"/>`, 'style="opacity:0"'))), {
      narz: mlot, rece: stuk, svg: st.svg + st2.svg, kl: [st.kl, st2.kl],
      t: {mlot: {r: [[0, 24], [360, 34], [520, -8, "i"], [860, 34], [1020, -8, "i"], [1500, 20]], o: [[1480, 1], [1600, 0]]},
        lewa: {x: [[0, -46], [520, -46], [560, -22, "o"], [1020, -22], [1060, 0, "o"]], r: [[0, -9], [560, -4], [1060, 0]]}, prawa: {x: [[0, 40], [520, 40], [560, 20, "o"], [1020, 20], [1060, 0, "o"]], r: [[0, 12], [560, 5], [1060, 0]]},
        szew: {o: [[1040, 0], [1120, 1]]}, item: {y: [[1500, 0], [1760, -52, "b"], [2500, -46]], sy: klaps(540, .12, 200)}}
    });
  };
  S.naprawa2 = d => naprawa(d, g(640, 366, p("item", g(0, 0, R.latarka("l")) + p("klapka", `<rect x="-84" y="-20" width="14" height="40" rx="5" fill="#7f97b0" ${L} stroke-width="6"/>`) + p("bat", `<g ${L} stroke-width="6"><rect x="-62" y="-14" width="58" height="28" rx="6" fill="#58d68d"/><rect x="-4" y="-7" width="9" height="14" rx="3" fill="#ffd45c"/></g><path d="M-44 0H-26M-35 -8V8" stroke="${INK}" stroke-width="5"/>`))), {
    rece: {"r.P": [[0, 60, 30], [420, 88, -20], [760, 90, -8, "b"], [980, 104, -6, "i"], [1100, 84, -10, "o"], [1330, 100, -8], [1420, 92, -10, "o"], [1560, 60, 20], [1760, 60, -80, "b"], [2500, 56, -78]]},
    t: {bat: {x: [[0, -170], [420, -120], [760, -104], [980, -4, "i"]], o: [[0, 0], [300, 1], [1000, 1], [1040, 0]]}, klapka: {r: [[0, -70], [1020, -70], [1140, 0, "b"]]},
      "l.snop": {o: [[0, 0], [1420, 0], [1450, .7, "s"], [1510, .1, "s"], [1570, 1, "s"]], sy: [[1420, .5], [1700, 1, "e"]]}, item: {r: [[0, 5], [1500, 5], [1700, -7, "b"]], x: klaps(990, .0, 200).map(k => [k[0], k[0] > 980 && k[0] < 1100 ? 12 : 0, "o"])}}
  });
  S.naprawa4 = d => naprawa(d, g(680, 408, p("item", g(0, -8, R.kask("kk")) + ["t1", "t2"].map((k, i) => p(k, g(28, -34, `<rect x="-52" y="-13" width="104" height="26" rx="6" fill="#f7f0da" ${L} stroke-width="5"/><path d="M-34 -4V4M-22 -4V4M22 -4V4M34 -4V4" stroke="#c9b98f" stroke-width="4"/>`, i ? -42 : 42))).join(""))), {
    rece: {"r.P": [[0, 60, 20], [340, 50, -80], [520, 98, 4, "i"], [620, 90, -10, "o"], [880, 50, -80], [1060, 98, 4, "i"], [1160, 90, -6, "o"], [1560, 60, 20], [1760, 60, -80, "b"], [2500, 56, -78]]},
    t: {t1: {o: [[0, 0], [340, 1]], y: [[340, -150], [520, 0, "i"]], x: [[340, -110], [520, 0, "i"]]}, t2: {o: [[0, 0], [880, 1]], y: [[880, -150], [1060, 0, "i"]], x: [[880, -110], [1060, 0, "i"]]},
      "kk.pekniecie": {o: [[0, 1], [1080, .35]]}, item: {sy: [[0, 1], [520, 1], [570, .88, "o"], [680, 1, "o"], [1060, 1], [1110, .88, "o"], [1230, 1, "o"]], y: [[1500, 0], [1760, -46, "b"], [2500, -40]]}}
  });

  /* ---------- PETARDA ---------- */
  S.petarda = d => {
    const id = "r", ex = 1330, ox = 740, oy = 420;
    const isk = gwiazdki("i", 12, ox, oy, ex, 700, 330, "#ffe371"), od = czastki({id: "o", n: 8, x: ox, y: oy, t0: ex, dl: 950, v: 330, kat: -90, wach: 200, g: 420, obr: 1000, svg: i => `<path d="${i % 2 ? "M-22 -14L24 -8L14 16L-18 12Z" : "M-14 -18L16 -6L4 18Z"}" fill="url(#sz-rura)" ${L} stroke-width="5"/>`});
    const dym = czastki({id: "d", n: 11, x: ox, y: oy, t0: ex + 30, dl: 900, v: 190, kat: -90, wach: 330, g: -60, sk: u => .5 + u * 1.5, svg: '<circle r="62" fill="url(#sz-dym)"/>'});
    return {
      dur: 2600, foto: 1460, dz: 2,
      svg: tlo(16, 640) + g(520, oy, R.rura(500)) + p("luka", `<path d="M${ox - 112} ${oy - 74}L${ox - 96} ${oy - 20}L${ox - 118} ${oy + 22}L${ox - 100} ${oy + 74}H${ox + 104}L${ox + 88} ${oy + 26}L${ox + 112} ${oy - 18}L${ox + 94} ${oy - 74}Z" fill="hsl(16 38% 21%)"/><path d="M${ox - 112} ${oy - 66}L${ox - 96} ${oy - 20}L${ox - 118} ${oy + 22}L${ox - 102} ${oy + 64}M${ox + 102} ${oy + 64}L${ox + 88} ${oy + 26}L${ox + 112} ${oy - 18}L${ox + 96} ${oy - 66}" fill="none" ${L} stroke-width="9"/>`, 'style="opacity:0"') +
        sz(id, d.a, 240, {s: 1.05, lapyZTylu: true}) + g(0, 0, p("bomba", g(0, 6, R.petarda("b")))) + dym.svg + p("blysk", `<circle r="240" fill="url(#sz-cieplo)"/><circle r="104" fill="#fffbe6"/>`, 'style="opacity:0"') + od.svg + isk.svg,
      zywe: [[id, 5]],
      rece: {[id + ".P"]: [[0, 62, -30], [420, 62, -30], [760, -20, -100], [880, 92, -46, "i"], [1060, 80, 40, "o"], [1250, 44, -84, "o"], [2000, 44, -84], [2400, 28, 90]], [id + ".L"]: [[0, -28, 94], [760, -80, 40], [1060, -34, 88], [1250, -44, -84, "o"], [2000, -44, -84], [2400, -28, 90]]},
      t: {
        bomba: {x: [[0, 378], [420, 378], [760, 292], [880, 410, "i"], [ex, ox, "l"]], y: [[0, 372], [420, 372], [760, 300], [880, 350, "i"], [1080, 190, "o"], [ex, oy - 30, "i"]], r: [[0, 8], [420, 8], [760, -30], [880, 30, "i"], [ex, 560, "l"]], s: [[0, .92]], o: [[ex - 1, 1], [ex, 0, "s"]]},
        blysk: {x: [[0, ox]], y: [[0, oy]], s: [[ex, .2], [ex + 130, 1.15, "o"], [ex + 420, 1.4]], o: [[ex - 1, 0], [ex, 1, "s"], [ex + 160, .9], [ex + 440, 0]]},
        luka: {o: [[ex + 60, 0], [ex + 90, 1, "s"]]},
        [id + ".cialo"]: {r: [[0, 0], [420, 0], [760, -13], [880, 14, "i"], [1060, 6], [ex, 0], [ex + 120, -10, "o"], [1900, 0]], sy: [[1060, 1], [1260, .82, "o"], [1900, .82], [2300, 1, "b"]], x: [[ex, 0], [ex + 140, -30, "o"], [2100, -10]]},
        [id + ".uchoL"]: {r: [[ex - 100, 0], [ex + 100, -50, "o"], [2000, -40], [2350, 0]]}, [id + ".uchoP"]: {r: [[ex - 100, 0], [ex + 100, 50, "o"], [2000, 40], [2350, 0]]}
      },
      usta: {[id]: [[0, "c"], [1060, "z"], [2200, "u"]]}, pow: {[id]: [[1180, 0], [1260, 1, "o"], [2000, 1], [2200, 0]]}, wzrok: {[id]: [[0, 6, -4], [880, 6, -4], [1100, 9, 0]]}, brwi: {[id]: [[0, 2, 14], [1060, 2, 14], [1240, 8, 18], [2200, -8, 0]]},
      kl: [isk.kl, od.kl, dym.kl, (t, daj) => { const e = daj("b.iskra"); e.setAttribute("transform", `scale(${(.85 + .3 * Math.abs(Math.sin(t / 45))).toFixed(2)}) rotate(${t / 4 % 360})`); }]
    };
  };

  /* ---------- WĘCH ---------- celowo identyczny bez względu na zawartość lodówki */
  const zapach = (id, x, y, kat) => czastki({id, n: 7, x, y, t0: 350, dl: 1100, v: 200, kat, wach: 34, co: 190, o: .75, sk: u => .7 + u * .5, svg: '<path d="M-26 0Q-13 -14 0 0T26 0" fill="none" stroke="#d9fff2" stroke-width="9" stroke-linecap="round"/>'});
  const nosy = (id, od, doo) => (t, daj) => { const e = daj(id + ".nos"); if (t > od && t < doo) e.setAttribute("transform", `translate(0 ${(-3 + 3 * Math.sin(t / 34)).toFixed(1)}) scale(${(1.08 + .12 * Math.sin(t / 34)).toFixed(3)})`); };
  S.wech = d => {
    const id = "r", z = zapach("z", 600, 400, 180);
    return {
      dur: 2500, foto: 1500, dz: 3,
      svg: tlo(172, 560) + g(740, PODLOGA, `<g transform="scale(1.06)">${R.lodowka("f", d.lit || "A")}</g>`) + z.svg + sz(id, d.a, 330, {s: 1.1, usta: "o"}),
      zywe: [[id, 6]],
      rece: {[id + ".P"]: [[0, 28, 94], [500, 76, 40], [1900, 76, 40], [2300, 48, -40, "o"]], [id + ".L"]: [[0, -28, 94], [500, -50, 70], [2300, -28, 94]]},
      t: {
        [id + ".cialo"]: {x: [[0, -60], [500, 20], [1900, 34], [2300, 0]], r: [[0, 0], [500, 9], [1900, 11], [2300, 0]]},
        [id + ".glowa"]: {x: [[0, 0], [520, 16], [1900, 18], [2300, 0]], r: [[0, 0], [520, 6], [900, 2], [1300, 9], [1900, 6], [2300, 0]]},
        [id + ".uchoL"]: {r: [[400, 0], [700, 16], [2000, 16], [2300, 0]]}, [id + ".uchoP"]: {r: [[400, 0], [700, -16], [2000, -16], [2300, 0]]}
      },
      usta: {[id]: [[0, "s"], [2000, "o"]]}, wzrok: {[id]: [[0, 7, 0], [1900, 9, 0], [2250, 0, -8]]}, brwi: {[id]: [[0, 0, 0], [600, 5, 10], [1900, 5, 10], [2250, -9, 0]]}, pow: {[id]: [[600, 0], [800, .55], [1800, .55], [2100, 0]]},
      kl: [z.kl, nosy(id, 450, 1950)]
    };
  };
  S.sniff = d => {
    const id = "r", z1 = zapach("z", 300, 390, 0), z2 = zapach("y", 700, 390, 180);
    return {
      dur: 2500, foto: 1700, dz: 3,
      svg: tlo(172) + g(160, PODLOGA, `<g transform="scale(.92)">${R.lodowka("f", "A")}</g>`) + g(850, PODLOGA, `<g transform="scale(.92)">${R.lodowka("h", "B")}</g>`) + z1.svg + z2.svg + sz(id, d.a, 500, {s: 1.08, usta: "s"}),
      zywe: [[id, 6]],
      rece: {[id + ".P"]: [[0, 28, 94], [1000, 28, 94], [1300, 76, 40], [1950, 76, 40], [2250, 42, -50, "o"]], [id + ".L"]: [[0, -28, 94], [350, -76, 40], [1000, -76, 40], [1300, -28, 94]]},
      t: {
        [id + ".cialo"]: {x: [[0, 0], [380, -46], [1000, -50], [1300, 46], [1950, 50], [2250, 0]], r: [[0, 0], [380, -9], [1000, -9], [1300, 9], [1950, 9], [2250, 0]]},
        [id + ".glowa"]: {r: [[0, 0], [380, -7], [1000, -5], [1300, 7], [1950, 5], [2250, 0]]}
      },
      usta: {[id]: [[0, "s"], [2050, "o"]]}, wzrok: {[id]: [[0, 0, 0], [350, -9, 0], [1000, -9, 0], [1300, 9, 0], [1950, 9, 0], [2200, 0, -8]]}, brwi: {[id]: [[0, 0, 0], [400, 5, 10], [1950, 5, 10], [2200, -9, 0]]},
      kl: [z1.kl, z2.kl, nosy(id, 380, 1950)]
    };
  };

  /* ---------- LODÓWKI ---------- to samo otwarcie, dopiero światło zdradza wynik */
  const otwarcie = {"f.drzwi": {sx: [[0, 1], [520, 1], [640, .93], [980, -.34, "io"]], x: [[0, 0]]}};
  S.ser = d => {
    const id = "r", okr = czastki({id: "o", n: 14, x: 640, y: 330, t0: 1150, dl: 1500, v: 330, kat: -90, wach: 260, g: 340, obr: 500, svg: i => i % 3 ? R.gwiazda(17, "#fff3a0") : `<path d="M-11 -7L12 -3L2 11Z" fill="#ffc62e" ${L} stroke-width="4"/>`});
    return {
      dur: 3200, foto: 2100, dz: 4,
      svg: tlo(38, 640) + p("sl", g(640, 330, Array.from({length: 12}, (_, i) => `<path d="M0 0L-46 -470L46 -470Z" fill="#ffd35a" opacity=".16" transform="rotate(${i * 30})"/>`).join("")), 'style="opacity:0"') +
        g(690, PODLOGA, `<g transform="scale(1.08)">${R.lodowka("f", d.lit || "A")}</g>`) + p("aura", swiatlo(640, 330, 290, 0, 1), 'style="opacity:0"') + g(666, 420, p("ser", g(0, 0, R.ser()), 'style="opacity:0"')) + okr.svg + sz(id, d.a, 260, {s: 1.08}),
      zywe: [[id, 7]],
      rece: {[id + ".P"]: [[0, 60, 66], [900, 78, 30], [1250, 62, -84, "b"], [3200, 62, -84]], [id + ".L"]: [[0, -28, 94], [900, -40, 84], [1250, -62, -84, "b"], [3200, -62, -84]]},
      t: Object.assign({}, otwarcie, {
        "f.blask": {o: [[560, 0], [980, 1]]}, aura: {o: [[700, 0], [1250, .8], [3200, .65]]}, sl: {o: [[1100, 0], [1500, 1]]},
        ser: {o: [[760, 0], [880, 1]], s: [[760, .3], [1180, .72], [1420, 1.12, "b"], [1650, 1.02]], y: [[760, 0], [1180, -30], [1420, -92, "o"], [1650, -84], [2400, -98], [3200, -84]], x: [[760, 0], [1420, -26]], r: [[1180, -4], [1420, 5], [2100, -4], [2800, 4]]},
        [id + ".cialo"]: {y: [[0, 0], [1180, 0], [1360, -64, "o"], [1560, 0, "i"], [1740, -44, "o"], [1920, 0, "i"], [2100, -26, "o"], [2270, 0, "i"]], sy: [[1080, 1], [1180, .88], [1300, 1.08, "o"], [1560, .92], [1740, 1.05], [1920, .94], [2100, 1.03], [2270, .97], [2450, 1]]},
        [id + ".uchoL"]: {r: [[1100, 0], [1300, 22, "b"]]}, [id + ".uchoP"]: {r: [[1100, 0], [1300, -22, "b"]]}, [id + ".ogon"]: {r: [[1100, 0], [1300, -30, "b"]]}
      }),
      usta: {[id]: [[0, "s"], [700, "o"], [1180, "u"]]}, wzrok: {[id]: [[0, 9, 0], [1200, 9, -5], [3200, 9, -5]]}, brwi: {[id]: [[0, 2, 0], [700, -10, 0], [3200, -10, 0]]},
      kl: [okr.kl, (t, daj) => daj("sl").setAttribute("transform", `translate(640 330) rotate(${(t / 60).toFixed(1)}) translate(-640 -330)`)]
    };
  };
  S.skarpeta = d => {
    const id = "r", sm = czastki({id: "s", n: 9, x: 640, y: 300, t0: 1250, dl: 1300, v: 210, kat: -90, wach: 120, co: 110, petla: false, o: .85, sk: u => .7 + u * .6, svg: '<path d="M0 26Q-18 13 0 0T0 -26" fill="none" stroke="#b6dc6a" stroke-width="10" stroke-linecap="round"/>'});
    const mucha = `<g ${L} stroke-width="4"><ellipse cx="-9" cy="-9" rx="13" ry="7" fill="#e8f4ff" transform="rotate(-30)"/><ellipse cx="9" cy="-9" rx="13" ry="7" fill="#e8f4ff" transform="rotate(30)"/><circle r="9" fill="#24304f"/></g>`;
    return {
      dur: 3000, foto: 2100, dz: 16,
      svg: tlo(84, 640) + g(690, PODLOGA, `<g transform="scale(1.08)">${R.lodowka("f", d.lit || "A")}</g>`) + sm.svg + g(664, 276, p("sk", R.skarpeta("x"), 'style="opacity:0"')) + p("m1", mucha) + p("m2", mucha) + sz(id, d.a, 270, {s: 1.08}),
      zywe: [[id, 8]],
      rece: {[id + ".P"]: [[0, 60, 66], [900, 78, 30], [1450, 78, 30], [1700, -52, -70, "o"], [3000, -52, -70]], [id + ".L"]: [[0, -28, 94], [1450, -28, 94], [1700, -80, 30, "o"], [3000, -70, 50]]},
      t: Object.assign({}, otwarcie, {
        sk: {o: [[760, 0], [880, 1]], s: [[760, .3], [1180, .7], [1420, 1.06, "b"]], y: [[760, 60], [1180, 40], [1420, -20, "o"]], r: [[1180, 0], [1420, 9, "o"], [1750, -6], [2100, 4], [2500, 0]]},
        [id + ".cialo"]: {r: [[0, 0], [1420, 0], [1650, -11, "o"], [3000, -8]], x: [[1420, 0], [1650, -46, "o"]]},
        [id + ".glowa"]: {r: [[1420, 0], [1650, -10, "o"], [2200, -6], [2600, -11]]},
        [id + ".uchoL"]: {r: [[1300, 0], [1650, -36, "o"]]}, [id + ".uchoP"]: {r: [[1300, 0], [1650, 36, "o"]]}
      }),
      usta: {[id]: [[0, "s"], [700, "o"], [1420, "z"], [2200, "s"]]}, wzrok: {[id]: [[0, 9, 0], [1500, 9, -2], [1900, -8, 3], [2500, 9, 0]]}, brwi: {[id]: [[0, 2, 0], [700, -10, 0], [1500, 6, 18]]}, pow: {[id]: [[1500, 0], [1650, .5], [3000, .4]]},
      kl: [sm.kl, (t, daj) => ["m1", "m2"].forEach((k, i) => { const e = daj(k), q = t / (260 + i * 70) + i * 3; e.style.opacity = t > 1350 ? 1 : 0; e.setAttribute("transform", `translate(${(640 + Math.cos(q) * 150).toFixed(1)} ${(330 + Math.sin(q * 1.7) * 90).toFixed(1)})`); })]
    };
  };

  /* ---------- CHAOS ---------- */
  const fale = (id, w, h) => `<g data-p="${id}">${Array.from({length: Math.ceil(w / 80) + 3}, (_, i) => `<path d="M${i * 80 - 160} 0q20 -14 40 0t40 0" fill="none" stroke="#d6fff4" stroke-width="8" stroke-linecap="round" opacity=".75"/>`).join("")}</g>`;
  const plynie = (id, v) => (t, daj) => daj(id).setAttribute("transform", `translate(${((t * v) % 80 + 80) % 80} 0)`);
  const woda = (id, w) => `<g data-p="${id}w"><rect y="-24" width="${w}" height="48" fill="url(#sz-woda)"/>${fale(id, w)}</g>`;
  S.build = d => {
    const id = "r", isk = gwiazdki("i", 9, 424, 400, 1020, 600, 200, "#fff3b0"), kr = czastki({id: "k", n: 8, x: 676, y: 410, t0: 1500, dl: 800, v: 130, kat: 0, wach: 120, g: 240, svg: `<path d="M0 -13C11 2 12 15 0 16C-12 15 -11 2 0 -13Z" fill="#8ff5e2" ${L} stroke-width="4"/>`});
    return {
      dur: 2300, foto: 1500, dz: 8,
      svg: tlo(178, 480) + `<clipPath id="sz-c1"><rect x="-20" y="340" width="444" height="120"/></clipPath><clipPath id="sz-c2"><rect data-p="cw" x="424" y="340" width="250" height="120"/></clipPath>` +
        g(-20, 400, R.rura(444)) + g(-20, 400, `<svg x="0" y="-24" width="444" height="48" viewBox="0 -24 444 48">${woda("w1", 444)}</svg>`) +
        p("nowa", g(424, 400, R.rura(250) + g(250, 0, R.kolnierz()))) + p("wn", `<g clip-path="url(#sz-c2)">${g(424, 400, woda("w2", 250))}</g>`, 'style="opacity:0"') + g(424, 400, p("kol", R.kolnierz())) + sz(id, d.a, 846, {s: 1.06, lustro: true, lapyZTylu: true}) + isk.svg + kr.svg,
      zywe: [[id, 9]],
      rece: {[id + ".P"]: [[0, 92, 6], [1100, 92, 6], [1500, 60, -84, "b"]], [id + ".L"]: [[0, 98, 30], [1100, 98, 30], [1500, -60, -84, "b"]]},
      t: {
        nowa: {x: [[0, 210], [340, 190], [980, 0, "i"], [1040, 8, "o"], [1120, 0]]}, wn: {o: [[1320, 0], [1360, 1]]}, cw: {sx: [[0, 1]]},
        kol: {x: [[0, -46], [980, -46], [1240, 0, "b"]], sy: klaps(1240, .16, 260)},
        [id + ".cialo"]: {x: [[0, -204], [340, -184], [980, 0, "i"], [1120, 0], [1500, -20]], r: [[0, 10], [900, 16], [1000, 5, "o"], [1200, 0]], y: [[1320, 0], [1490, -46, "o"], [1660, 0, "i"], [1800, -20, "o"], [1930, 0, "i"]]},
        [id + ".uchoL"]: {r: [[0, -14], [1000, -14], [1300, 14, "b"]]}, [id + ".uchoP"]: {r: [[0, 14], [1000, 14], [1300, -14, "b"]]}
      },
      usta: {[id]: [[0, "z"], [1150, "u"]]}, wzrok: {[id]: [[0, 9, 2], [1200, 9, 2], [1500, 0, 0]]}, brwi: {[id]: [[0, 6, 16], [1000, 6, 16], [1250, -9, 0]]},
      kl: [isk.kl, kr.kl, plynie("w1", .12), plynie("w2", .12), (t, daj) => daj("cw").setAttribute("width", Math.max(0, Math.min(250, (t - 1320) * .75)))]
    };
  };
  // Jazda: tło przesuwa się pod wózkiem, więc wózek zostaje w centrum uwagi
  function jazda(d, szybko) {
    const id = "r", v = szybko ? 1.15 : .55, zp = d.got, sm = Array.from({length: 9}, (_, i) => p("s" + i, `<path d="M0 0H${120 + i % 3 * 70}" stroke="#eafcff" stroke-width="${6 + i % 3 * 3}" stroke-linecap="round" opacity=".6"/>`)).join("");
    const wnetrze = g(zp ? -40 : 0, -66, gracz(id, d.a, {s: .86, rL: [0, 0], rP: [0, 0]})) + (zp ? g(98, -166, `<g transform="scale(.62)">${R.ser()}</g>`) : "");
    const para = czastki({id: "q", n: 8, x: 330, y: 500, t0: 250, dl: 700, v: 190, kat: 185, wach: 30, co: 130, petla: true, o: .6, sk: u => .3 + u * .6, svg: '<circle r="40" fill="url(#sz-dym)"/>'});
    return {
      dur: szybko ? 2200 : 2100, foto: 1200, dz: szybko ? 10 : 9,
      svg: `<clipPath id="sz-kadr"><rect width="1000" height="640" rx="44"/></clipPath><g clip-path="url(#sz-kadr)">` + tlo(szybko ? 22 : 196) + `<g transform="${d.wstecz ? "translate(1000 0) scale(-1 1)" : ""}">` +
        p("dal", Array.from({length: 7}, (_, i) => `<g transform="translate(${i * 260} 0)" opacity=".5"><path d="M0 60V470" stroke="hsl(200 34% 30%)" stroke-width="46"/><rect x="-34" y="150" width="68" height="24" rx="8" fill="hsl(200 34% 38%)"/></g>`).join("")) +
        `<rect y="536" width="1000" height="60" fill="url(#sz-rura)" ${L} stroke-width="8"/>` + p("tor", Array.from({length: 9}, (_, i) => g(i * 170, 566, `<rect x="-14" y="-40" width="28" height="80" rx="8" fill="url(#sz-mosiadz)" ${L} stroke-width="6"/>`)).join("")) +
        (szybko ? sm : "") + para.svg + g(500, 498, p("woz", `<g transform="scale(1.06)">${R.wozek("w", wnetrze)}</g>`)) + "</g></g>",
      zywe: [[id, 10]],
      rece: {[id + ".P"]: szybko ? [[0, 60, 20], [300, 70, -76, "b"], [2200, 74, -70]] : [[0, 70, 40], [2100, 70, 40]], [id + ".L"]: szybko ? [[0, -60, 20], [300, -84, -50, "b"], [2200, -90, -40]] : [[0, -66, 46], [2100, -66, 46]]},
      t: {
        woz: {x: [[0, szybko ? -120 : -60], [260, szybko ? -150 : -70], [800, szybko ? 60 : 20, "o"], [2200, 0]], r: [[0, 0], [260, szybko ? 3 : 1], [620, szybko ? -7 : -2, "o"], [1500, szybko ? -4 : 0]]},
        [id + ".cialo"]: {r: [[0, 0], [260, 8], [650, szybko ? -14 : -6, "o"], [1500, szybko ? -8 : 0]]},
        [id + ".uchoL"]: {r: [[260, 0], [620, szybko ? -38 : -14, "o"]]}, [id + ".uchoP"]: {r: [[260, 0], [620, szybko ? -30 : -10, "o"]]}
      },
      usta: {[id]: [[0, szybko ? "o" : "u"], [500, "u"]]}, wzrok: {[id]: [[0, 8, 0]]}, brwi: {[id]: [[0, 0, 0], [400, szybko ? -10 : -3, 0]]},
      kl: [para.kl, (t, daj) => {
        const s = v * (t < 260 ? 0 : t - 260 + 90 * (Math.exp(-(t - 260) / 90) - 1));
        daj("dal").setAttribute("transform", `translate(${-(s * .45 % 260)} 0)`); daj("tor").setAttribute("transform", `translate(${-(s % 170)} 0)`);
        ["w.k1", "w.k2"].forEach(k => daj(k).setAttribute("transform", `rotate(${(s * 1.4).toFixed(1)})`));
        daj("w.pudlo").setAttribute("transform", `translate(0 ${(t > 260 ? Math.abs(Math.sin(s / 42)) * (szybko ? -9 : -5) : 0).toFixed(1)})`);
        if (szybko) for (let i = 0; i < 9; i++) { const e = daj("s" + i), q = ((t * 1.7 + szum(i) * 1500) % 1500); e.style.opacity = t < 420 ? 0 : 1; e.setAttribute("transform", `translate(${(1100 - q).toFixed(0)} ${110 + i * 46})`); }
      }]
    };
  }
  S.drive = d => jazda(d, false); S.rush = d => jazda(d, true);
  S.valve = d => {
    const id = "r", obr = t => tor([[0, 0], [340, -22], [1500, 450, "io"], [1640, 436], [1760, 450]], t), wx = 665, wy = 310, sx = 380, sy = PODLOGA + 34;
    const przechyl = [[0, 0], [340, -3], [900, 6], [1500, 4], [1760, 0]], krok = [[0, 0], [340, -4], [900, 8], [1760, 0]];
    const strz = k => p(k, Array.from({length: 8}, (_, i) => `<path d="M${i * 150 - 20} -16L${i * 150 + 14} 0L${i * 150 - 20} 16" fill="none" stroke="#eafff8" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`).join(""));
    return {
      dur: 2300, foto: 1700, dz: 11,
      svg: tlo(196, 600) + `<clipPath id="sz-vk"><rect x="0" y="466" width="1000" height="68"/></clipPath>` + g(wx, 300, `<path d="M0 0V170" ${L} stroke-width="60"/><path d="M0 0V170" stroke="url(#sz-metal)" stroke-width="44"/>`) + g(0, 500, `<rect y="-46" width="1000" height="92" fill="url(#sz-rura)" ${L} stroke-width="8"/><rect y="-28" width="1000" height="56" fill="url(#sz-woda)"/><rect y="-28" width="1000" height="56" fill="none" ${L} stroke-width="5"/>`) + `<g clip-path="url(#sz-vk)"><g transform="translate(0 500)">${strz("st")}</g></g>` +
        g(wx, wy, `<g transform="scale(1.12)">${R.zawor("z")}</g>`) + g(0, 34, sz(id, d.a, sx, {s: 1.1, lapyZTylu: true})),
      zywe: [[id, 11]],
      rece: {[id + ".P"]: [[0, 90, -40], [2300, 90, -40]], [id + ".L"]: [[0, -40, 86], [340, -66, 58], [900, -84, 30], [1500, -70, 50], [1720, -72, -62, "b"]]},
      t: {[id + ".cialo"]: {r: przechyl, x: krok}, [id + ".uchoL"]: {r: [[1500, 0], [1700, 14, "b"]]}, [id + ".uchoP"]: {r: [[1500, 0], [1700, -14, "b"]]}},
      usta: {[id]: [[0, "s"], [300, "z"], [1650, "u"]]}, wzrok: {[id]: [[0, 8, -5], [1500, 8, -5], [1800, 6, 8]]}, brwi: {[id]: [[0, 0, 0], [340, 6, 16], [1500, 6, 16], [1700, -9, 0]]},
      kl: [(t, daj) => {
        daj("z.kolo").setAttribute("transform", `rotate(${obr(t).toFixed(1)})`);
        // Strzałki zwalniają, zatrzymują się i ruszają w nową stronę.
        const k = d.flow || 1, x = t < 900 ? -k * (t * .2 - t * t / 9000) : k * ((t - 900) * .1 + (t - 900) * (t - 900) / 8000) - k * 90, f = Math.max(-1, Math.min(1, (t - 900) / 260)) * k;
        daj("st").setAttribute("transform", `translate(${((x % 150) + 150) % 150 - 150 + (f < 0 ? 0 : 0)} 0)`);
        daj("st").querySelectorAll("path").forEach((e, i) => { const c = i * 150; e.setAttribute("transform", `translate(${c} 0) scale(${(Math.abs(f) < .08 ? .08 : f).toFixed(2)} 1) translate(${-c} 0)`); });
        // Prawa łapa trzyma obręcz i chodzi po niej małym łukiem. Cel liczymy w układzie pochylonego ciała, żeby się nie odrywała.
        const q = 2.68 + .26 * Math.sin(obr(t) * Math.PI / 180 * 1.6), n = -tor(przechyl, t) * Math.PI / 180;
        const x0 = (wx + Math.cos(q) * 137 - sx) / 1.1 - tor(krok, t), y0 = (wy + Math.sin(q) * 137 - sy) / 1.1;
        const a = F.ik(x0 * Math.cos(n) - y0 * Math.sin(n) - 70, x0 * Math.sin(n) + y0 * Math.cos(n) + 152, 1);
        daj(id + ".barkP").setAttribute("transform", `rotate(${a[0].toFixed(1)})`); daj(id + ".lokP").setAttribute("transform", `rotate(${a[1].toFixed(1)})`);
      }]
    };
  };
  const ziolo = `<g ${L} stroke-width="5"><path d="M0 40C-4 0 2 -40 0 -84" fill="none" stroke="#3b9b56" stroke-width="10"/><path d="M0 -8C-40 -14 -50 -40 -48 -56C-20 -52 -4 -34 0 -8ZM0 -24C40 -30 50 -56 48 -72C20 -68 4 -50 0 -24ZM0 -56C-26 -62 -34 -82 -32 -96C-12 -92 -2 -78 0 -56Z" fill="#5fd07a"/><circle cx="0" cy="-92" r="13" fill="#c79bff"/><circle cx="-14" cy="-106" r="10" fill="#c79bff"/><circle cx="13" cy="-108" r="10" fill="#c79bff"/><circle cx="0" cy="-122" r="10" fill="#e0c5ff"/></g>`;
  S.calm = d => {
    const id = "r", ls = czastki({id: "l", n: 10, x: 520, y: 330, t0: 500, dl: 1500, v: 260, kat: -20, wach: 130, co: 90, obr: 500, svg: i => i % 2 ? `<path d="M0 -15C16 -8 14 12 0 17C-14 12 -16 -8 0 -15Z" fill="#7fe39a" ${L} stroke-width="4"/>` : '<path d="M0 16C-26 -2 -14 -22 0 -9C14 -22 26 -2 0 16Z" fill="#ff8fb0" stroke="#1b1226" stroke-width="4"/>'});
    return {
      dur: 2400, foto: 1800, dz: 12,
      svg: tlo(140, 640) + kot("k", {x: 700, y: 350, s: 1.18}) + sz(id, d.a, 270, {s: 1.05, wP: g(0, 6, p("zi", ziolo), 160)}) + ls.svg,
      zywe: [[id, 12], ["k", 3, "kot"]],
      rece: {[id + ".P"]: [[0, 60, 40], [420, 96, -34, "b"], [700, 98, -20], [950, 94, -48], [1200, 98, -20], [1500, 94, -44], [2400, 92, -34]], [id + ".L"]: [[0, -28, 94], [1500, -28, 94], [1800, -50, 60]]},
      t: {"k.glowa": {x: [[0, 30], [500, 30], [800, -26], [1400, -20], [2400, 0]], r: [[500, 0], [820, -6], [1300, 6], [1750, -7], [2400, -9]], y: [[1300, 0], [2100, 18]]}, "k.uchoL": {r: [[1100, 0], [1700, -14]]}, "k.uchoP": {r: [[1100, 0], [1700, 14]]}, [id + ".cialo"]: {r: [[0, 0], [420, 6], [1500, 6], [1800, 0]]}},
      usta: {[id]: [[0, "s"], [1400, "u"]], k: [[0, "u"], [650, "o"], [1200, "u"], [1600, "c"]]}, pow: {k: [[0, .25], [650, 0], [1200, .35], [1700, .86], [2400, .92]]}, wzrok: {[id]: [[0, 9, -4]], k: [[0, -12, 2], [2400, -12, 6]]}, brwi: {[id]: [[0, 0, -8], [1400, -8, 0]], k: [[0, 6, 14], [900, -10, 0], [2400, -4, -8]]},
      kl: [ls.kl]
    };
  };
  S.noise = d => {
    const id = "r", patel = `<g ${L} stroke-width="7"><path d="M-12 0H12V74H-12Z" fill="#54698a"/><circle cy="-56" r="66" fill="url(#sz-metal)"/><circle cy="-56" r="46" fill="#8fa8bf"/></g>`, lyzka = `<g ${L} stroke-width="6"><rect x="-8" y="-60" width="16" height="96" rx="7" fill="url(#sz-drewno)"/><ellipse cy="-78" rx="23" ry="30" fill="url(#sz-drewno)"/></g>`;
    const hit = [380, 640, 900, 1160, 1420];
    const luki = hit.map((_, i) => p("h" + i, `<path d="M-60 -60A85 85 0 0 0 -60 60M60 -60A85 85 0 0 1 60 60" fill="none" stroke="#ffe08a" stroke-width="12" stroke-linecap="round"/>`, 'style="opacity:0"')).join("");
    return {
      dur: 2400, foto: 1750, dz: 13,
      svg: tlo(286, 640) + kot("k", {x: 730, y: 360, s: 1.12}) + p("cm", `<rect width="1000" height="640" rx="44" fill="#0b0722"/>`, 'style="opacity:0"') + sz(id, d.a, 290, {s: 1.08, wL: g(0, 4, p("pat", patel), 180), wP: g(0, 2, p("lyz", lyzka), 180), lapyZTylu: true}) + luki,
      zywe: [[id, 13]],
      rece: {[id + ".L"]: [[0, -66, -40], [2400, -66, -40]], [id + ".P"]: [[0, 70, -30]].concat(...hit.map(h => [[h - 120, 74, -56], [h, 8, -66, "i"], [h + 70, 46, -60, "o"]]), [[2000, 60, 40]])},
      t: Object.assign({"k.powL": {}, cm: {o: [[0, .15], [1650, .15], [1800, 0]]},
        pat: {r: [[0, 0]].concat(...hit.map(h => [[h, 0], [h + 40, -9, "o"], [h + 160, 0]]))},
        "k.glowa": {y: [[0, 40], [1500, 40], [1720, -14, "b"], [2400, 0]], r: [[0, 9], [1500, 9], [1720, 0, "b"]], s: [[0, .94], [1560, .94], [1760, 1.08, "b"]]},
        "k.uchoL": {r: [[0, -20], [900, -20], [980, 8, "o"], [1100, -12], [1420, -12], [1600, 12, "b"]]}, "k.uchoP": {r: [[0, 20], [640, 20], [720, -8, "o"], [860, 12], [1420, 12], [1600, -12, "b"]]},
        [id + ".cialo"]: {r: [[0, 0], [380, 4], [640, -4], [900, 4], [1160, -4], [1420, 3], [1800, -8, "o"]]}}, Object.fromEntries(hit.map((h, i) => ["h" + i, {x: [[0, 238]], y: [[0, 292]], s: [[h, .5], [h + 480, 1.9, "o"]], o: [[h - 1, 0], [h, .95, "s"], [h + 480, 0]]}]))),
      usta: {[id]: [[0, "u"], [1650, "z"]], k: [[0, "u"], [1600, "o"], [2000, "m"]]}, pow: {k: [[0, 1], [900, 1], [980, .8], [1100, 1], [1520, 1], [1640, 0, "o"]]}, wzrok: {k: [[0, -14, 4]], [id]: [[0, -3, -4], [1500, -3, -4], [1720, 9, -3]]}, brwi: {k: [[0, 6, 0], [1520, 6, 0], [1700, 6, 24]], [id]: [[0, -8, 0], [1650, -14, 0]]}
    };
  };
  S.wait = d => {
    const id = "r", zeg = `<g ${L} stroke-width="6"><path d="M0 -58V-74" stroke-width="12"/><circle r="52" fill="url(#sz-mosiadz)"/><circle r="40" fill="#fffbe9"/></g><path d="M0 -33V-26M33 0H26M0 33V26M-33 0H-26" ${L} stroke-width="5"/>` + p("wsk", `<path d="M0 6V-28" ${L} stroke-width="6"/>`) + `<circle r="5" fill="${INK}"/>`;
    return {
      dur: 1900, foto: 1100, dz: 14,
      svg: tlo(222) + `<rect y="536" width="1000" height="60" fill="url(#sz-rura)" ${L} stroke-width="8"/>` + g(500, 498, `<g transform="scale(1.08)">${R.wozek("w", g(0, -66, gracz(id, d.a, {s: .9, rL: [0, 0], rP: [0, 0], usta: "s"})))}</g>`) + g(676, 282, p("zeg", `<g transform="scale(1.35)">${zeg}</g>`)),
      zywe: [[id, 14]],
      rece: {[id + ".P"]: [[0, 40, 60], [300, 22, -44, "o"], [1900, 22, -44]], [id + ".L"]: [[0, -60, 50]]},
      t: {[id + ".glowa"]: {r: [[0, 0], [350, 9], [1000, 9], [1300, -5], [1900, 4]]}, zeg: {s: [[0, 0], [260, 1, "b"]], r: [[260, -5], [600, 5], [950, -5], [1300, 5], [1650, -5]]}, [id + ".ogon"]: {r: [[0, 0]]}},
      usta: {[id]: [[0, "s"], [1200, "o"], [1600, "s"]]}, pow: {[id]: [[0, 0], [500, .4], [1100, .4], [1300, .7], [1700, .3]]}, wzrok: {[id]: [[0, 0, 0], [400, 8, -6], [1100, 8, -6], [1500, -6, 0]]},
      kl: [(t, daj) => daj("wsk").setAttribute("transform", `rotate(${Math.floor(t / 210) * 30 + 30 * E.b(Math.min(1, (t % 210) / 110))})`)]
    };
  };
  S.mark = d => {
    const id = "r", ce = "c", lupa = `<g ${L} stroke-width="7"><rect x="-11" y="-6" width="22" height="74" rx="9" fill="url(#sz-drewno)"/><circle cy="-58" r="60" fill="#bff3ff" fill-opacity=".34"/><circle cy="-58" r="60" fill="none" stroke-width="24"/></g><circle cy="-58" r="60" fill="none" stroke="url(#sz-mosiadz)" stroke-width="13"/><path d="M-34 -84A44 44 0 0 1 4 -100" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
    return {
      dur: 2100, foto: 1300, dz: 15,
      svg: tlo(250, 700) + p("snop", `<path d="M330 330L880 100V${PODLOGA}H560Z" fill="url(#sz-snop)" opacity=".5"/>`, 'style="opacity:0"') + p("krag", `<ellipse cx="730" cy="${PODLOGA + 4}" rx="190" ry="28" fill="#ffe38a" opacity=".5"/>`, 'style="opacity:0"') + sz(ce, d.c, 730, {s: 1.02}) +
        g(730, 372, p("cel", `<g fill="none" stroke="#ffd35a" stroke-width="13" stroke-linecap="round"><path d="M-170 -120V-170H-120M170 -120V-170H120M-170 120V170H-120M170 120V170H120"/></g>`, 'style="opacity:0"')) + sz(id, d.a, 270, {s: 1.08, wP: g(0, 4, p("lup", lupa), 175), lapyZTylu: true}),
      zywe: [[id, 15], [ce, 4]],
      rece: {[id + ".P"]: [[0, 40, 70], [420, 40, -92, "b"], [1600, 44, -90], [2100, 44, -88]], [id + ".L"]: [[0, -28, 94], [1000, -28, 94], [1300, -58, 40]], [ce + ".L"]: [[0, -28, 94], [900, -28, 94], [1120, -74, -58, "b"]], [ce + ".P"]: [[0, 28, 94], [900, 28, 94], [1120, 74, -58, "b"]]},
      t: {snop: {o: [[600, 0], [820, 1]]}, krag: {o: [[600, 0], [820, 1]]}, cel: {o: [[780, 0], [860, 1]], s: [[780, 1.6], [1060, 1, "b"], [1500, 1.04], [1900, 1]]}, [id + ".cialo"]: {r: [[0, 0], [420, 6], [2100, 8]]}, [ce + ".cialo"]: {y: [[880, 0], [1000, -26, "o"], [1140, 0, "i"]]}, [ce + ".uchoL"]: {r: [[900, 0], [1050, 20, "b"]]}, [ce + ".uchoP"]: {r: [[900, 0], [1050, -20, "b"]]}},
      usta: {[id]: [[0, "s"], [500, "c"]], [ce]: [[0, "u"], [900, "o"], [1500, "z"]]}, wzrok: {[id]: [[0, 9, 0]], [ce]: [[0, 6, 0], [860, 6, 0], [980, -9, 0], [1500, -9, 0], [1700, 9, 0], [1950, -9, 0]]}, brwi: {[id]: [[0, 3, 12]], [ce]: [[0, 0, 0], [900, -12, 0]]}, pow: {[id]: [[400, 0], [600, .3]]}
    };
  };

  /* ---------- FINAŁY ---------- kadr 1600x900, na cały ekran */
  const tloF = (h, l) => `<rect x="-400" y="-300" width="2400" height="1500" fill="hsl(${h} 44% ${l || 9}%)"/><ellipse cx="800" cy="450" rx="900" ry="600" fill="hsl(${h} 44% ${(l || 9) + 7}%)"/><ellipse cx="800" cy="450" rx="560" ry="400" fill="hsl(${h} 44% ${(l || 9) + 13}%)"/><rect x="-400" y="770" width="2400" height="500" fill="hsl(${h} 44% ${Math.max(4, (l || 9) - 3)}%)"/><path d="M-400 770H2000" stroke="hsl(${h} 44% ${(l || 9) + 18}%)" stroke-width="8"/>`;
  // Grupa rozstawiona w jednym lub dwóch rzędach, od tyłu do przodu
  function grupa(n, szer, x0, y0) {
    const w = [], dwa = n > 5, a = dwa ? Math.ceil(n / 2) : n, s = dwa ? .66 : n > 3 ? .84 : .95;
    for (let i = 0; i < n; i++) { const tyl = dwa && i >= a, m = tyl ? n - a : a, k = tyl ? i - a : i; w.push({i, x: x0 + (k - (m - 1) / 2) * szer / Math.max(m, dwa ? 5 : 4) + (dwa && m === a && !tyl && n % 2 === 0 ? 0 : 0) + (tyl && a === m ? szer / 12 : 0), y: tyl ? y0 - 120 : y0, s: tyl ? s * .92 : s}); }
    return w.sort((q, r) => q.y - r.y);
  }
  S.home = d => {
    const G = grupa(d.n, 1360, 800, 800), t = {}, rece = {}, usta = {}, zywe = [];
    const konf = czastki({id: "q", n: 34, x: 800, y: 330, t0: 1350, dl: 2300, v: 760, kat: -90, wach: 230, g: 620, obr: 1400, svg: i => `<rect x="-10" y="-15" width="20" height="30" rx="5" fill="${["#ffd35a", "#ff6f96", "#5ce892", "#7fd3ff", "#b98aff"][i % 5]}"/>`});
    G.forEach(({i}) => { const id = "g" + i, o = 1150 + szum(i) * 350; zywe.push([id, i]); usta[id] = [[0, "s"], [o, "u"]]; rece[id + ".L"] = [[0, -28, 94], [o, -28, 94], [o + 260, -62, -84, "b"]]; rece[id + ".P"] = [[0, 28, 94], [o, 28, 94], [o + 260, 62, -84, "b"]];
      const y = [[o, 0]]; for (let k = 0; k < 8; k++) y.push([o + 190 + k * 400, -46, "o"], [o + 400 + k * 400, 0, "i"]); t[id + ".cialo"] = {y}; });
    t.woz = {x: [[0, -700], [1300, 0, "o"]], r: [[0, 3], [900, 3], [1300, 0, "e"]], y: [[0, 0]]};
    t.sl = {o: [[1100, 0], [1500, 1]]};
    return {
      dur: 4200, foto: 2600, dz: 17, vb: "0 0 1600 900",
      svg: tloF(42, 12) + p("sl", g(800, 400, Array.from({length: 14}, (_, i) => `<path d="M0 0L-60 -1000L60 -1000Z" fill="#ffd35a" opacity=".13" transform="rotate(${i * 25.7})"/>`).join("")), 'style="opacity:0"') + G.filter(o => o.y < 760).map(o => gracz("g" + o.i, o.i, {x: o.x, y: o.y - 70, s: o.s, rL: [0, 0], rP: [0, 0]})).join("") + G.filter(o => o.y >= 760).map(o => gracz("g" + o.i, o.i, {x: o.x, y: o.y - 70, s: o.s, rL: [0, 0], rP: [0, 0]})).join("") +
        g(800, 852, p("woz", R.wozek("w", g(0, -176, p("ss", `<g transform="scale(1.02)">${R.ser()}</g>`))))) + konf.svg,
      zywe, t, rece, usta, kl: [konf.kl, (q, daj) => { daj("sl").setAttribute("transform", `translate(800 400) rotate(${(q / 70).toFixed(1)}) translate(-800 -400)`); const v = 700 * (1 - E.o(Math.min(1, q / 1300))); ["w.k1", "w.k2"].forEach(k => daj(k).setAttribute("transform", `rotate(${(-v * 1.5).toFixed(0)})`)); daj("ss").setAttribute("transform", `translate(0 ${(-10 * Math.abs(Math.sin(Math.max(0, q - 1300) / 260))).toFixed(1)})`); }]
    };
  };
  // Oczy w ciemności, pościg za całą grupą, skok i pyszczki pod łapą
  /* Kot w biegu, z boku: tułów, ogon i cztery nogi rysowane co klatkę od biodra do stopy.
     Kontur bliższych nóg leży pod tułowiem, a wypełnienie na nim, więc nogi wyrastają z ciała bez szwu. */
  const RUDY = "#f79a45", RUDY2 = "#d4743a", PASY = "#b9512a", ZIEMIA = 232;
  const NOGI = [{x: -96, y: 78, kier: -1, faza: .55, dal: 1}, {x: -452, y: 62, kier: 1, faza: .5, dal: 1}, {x: -140, y: 88, kier: -1, faza: 0}, {x: -478, y: 78, kier: 1, faza: 0}];
  const stopa = (i, dal) => p("st" + i, `<path d="M-36 -20C-46 14 -34 32 4 32C48 32 66 20 60 0C54 -22 24 -32 -2 -32C-20 -32 -32 -30 -36 -20Z" fill="${dal ? "#e2cfae" : "#fff0d6"}" ${L} stroke-width="8"/><path d="M26 12V28M44 8V23" ${L} stroke-width="6"/>`);
  const nogaD = (o, i, kolor, gr) => `<path data-p="${o}${i}" fill="none" stroke="${kolor}" stroke-width="${gr}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const biegnacy = () => p("ogB", `<path d="M0 0C-90 30 -170 -30 -150 -150" fill="none" stroke="${INK}" stroke-width="66" stroke-linecap="round"/><path d="M0 0C-90 30 -170 -30 -150 -150" fill="none" stroke="${RUDY}" stroke-width="50" stroke-linecap="round"/><path d="M-151 -122L-150 -150" stroke="#fff0d6" stroke-width="50" stroke-linecap="round"/><path d="M-76 32L-84 -14M-134 0L-172 -26" stroke="${PASY}" stroke-width="15" stroke-linecap="round" transform="translate(4 -6)"/>`) +
    [0, 1].map(i => nogaD("ko", i, INK, 84) + nogaD("no", i, RUDY2, 68) + stopa(i, 1)).join("") + [2, 3].map(i => nogaD("ko", i, INK, 92)).join("") +
    `<path d="M-570 40C-580 -70 -470 -112 -330 -92C-220 -78 -140 -130 -20 -96C60 -40 50 110 -60 142C-190 160 -330 128 -450 146C-530 150 -566 110 -570 40Z" fill="${RUDY}" ${L} stroke-width="9"/><path d="M-90 136C-200 152 -330 122 -436 140C-380 104 -180 92 -90 136Z" fill="#fff0d6"/>` +
    `<path d="M-250 -88L-262 -26M-318 -92L-328 -18M-388 -96L-400 -26M-456 -94L-474 -34" stroke="${PASY}" stroke-width="20" stroke-linecap="round"/>` + [2, 3].map(i => nogaD("no", i, RUDY, 76) + stopa(i)).join("");
  // Kot z przodu: tułów za szczurami i ramiona, które je obejmują. Łapy leżą osobno, przed szczurami.
  const obejmuje = x => {
    const ramie = `M560 610C${x + 40} 560 ${x - 70} 660 ${x} 800`, oba = (k, gr) => ["", ' transform="matrix(-1 0 0 1 1600 0)"'].map(t => `<path d="${ramie}" fill="none" stroke="${k}" stroke-width="${gr}" stroke-linecap="round"${t}/>`).join("");
    const pasy = ["", ' transform="matrix(-1 0 0 1 1600 0)"'].map(t => `<path d="M${x - 72} 690L${x - 24} 704M${x - 66} 742L${x - 18} 742" stroke="${PASY}" stroke-width="20" stroke-linecap="round"${t}/>`).join("");
    return oba(INK, 138) + `<path d="M440 1700C440 800 500 500 800 500C1100 500 1160 800 1160 1700Z" fill="${RUDY}" ${L} stroke-width="10"/><path d="M610 1700V860C610 600 990 600 990 860V1700Z" fill="#fff0d6"/>` + oba(RUDY, 120) + pasy;
  };
  function galop(daj, f) {
    NOGI.forEach((o, i) => {
      const a = 2 * f + o.faza, w = o.kier * Math.cos(a), x = o.x + 30 + w * 165, y = ZIEMIA - 24 - Math.max(0, -o.kier * Math.sin(a)) * 74 - (o.dal ? 14 : 0), kx = (o.x + x) / 2 + (o.kier > 0 ? 46 : -34), ky = (o.y + y) / 2 + 8;
      const d = `M${o.x} ${o.y}Q${kx.toFixed(1)} ${ky.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      daj("ko" + i).setAttribute("d", d); daj("no" + i).setAttribute("d", d);
      daj("st" + i).setAttribute("transform", `translate(${(x + 6).toFixed(1)} ${y.toFixed(1)}) rotate(${(-w * o.kier * 4 + (w < 0 ? -w * 26 : -w * 14)).toFixed(1)})`);
    });
  }
  S.catch = d => {
    const n = d.n, zywe = [["k", 2, "kot"], ["K", 5, "kot"]], t = {}, usta = {k: [[0, "c"], [1500, "m"]], K: [[0, "m"], [3700, "c"]]}, rece = {}, brwi = {k: [[0, 8, 22]], K: [[0, 8, 22], [3700, 0, 6]]}, pow = {K: [[0, 0], [3900, 0], [4200, .45]]}, wzrok = {K: [[0, 0, 8], [3700, 0, 14]], k: [[0, 12, 4]]};
    const s = n > 6 ? .5 : n > 4 ? .58 : .68, kol = Math.ceil(n / 2);
    const bieg = Array.from({length: n}, (_, i) => { const r = i % 2, k = Math.floor(i / 2); return {i, x: 660 + k * 760 / Math.max(3, kol), y: r ? 800 : 690, s: r ? s : s * .9}; }).sort((a, b) => a.y - b.y);
    bieg.forEach(({i}) => { const id = "g" + i; zywe.push([id, i]); usta[id] = [[0, "o"], [1400 + szum(i) * 500, "z"]]; wzrok[id] = [[0, -8, 0], [1900, 8, 0], [2300, -8, 0]]; brwi[id] = [[0, -14, 0]]; rece[id + ".L"] = [[0, -76, -56]]; rece[id + ".P"] = [[0, 76, -56]]; });
    const m = Math.min(n, 5), m2 = n - m, pyszcz = Array.from({length: n}, (_, i) => { const r = i < m ? 0 : 1, c = r ? m2 : m, k = r ? i - m : i; return {i, x: 800 + (k - (c - 1) / 2) * (n > 5 ? 150 : 170), y: r ? 905 : (n > 5 ? 800 : 860)}; });
    pyszcz.forEach(({i}) => { const id = "h" + i; zywe.push([id, i + 20]); usta[id] = [[0, "z"], [3900 + szum(i) * 300, "s"]]; brwi[id] = [[0, -6, -16]]; wzrok[id] = [[0, 0, -8]]; });
    const pyl = czastki({id: "p", n: 16, x: 800, y: 760, t0: 3080, dl: 1000, v: 640, kat: -90, wach: 230, g: 60, sk: u => .7 + u * 1.7, svg: '<circle r="66" fill="url(#sz-dym)"/>'});
    Object.assign(t, {
      oczy: {o: [[0, 1], [1080, 1], [1200, 0]], s: [[0, 1], [700, 1], [1100, 1.35, "i"]]}, ok: {sy: [[0, .02], [260, .02], [520, 1, "o"], [640, .08], [740, 1, "o"]]}, noc: {o: [[0, 1], [1000, 1], [1250, 0]]},
      scena1: {o: [[0, 0], [1000, 0], [1050, 1], [3060, 1], [3090, 0, "s"]]}, stado: {x: [[1000, -330], [2100, 160, "l"], [3060, 270, "i"]]},
      kot1: {x: [[1000, -700], [2100, 310, "l"], [3060, 450, "i"]]},
      cien: {o: [[2500, 0], [3060, .85]], s: [[2500, .3], [3060, 1.4, "i"]]},
      scena2: {o: [[3060, 0], [3080, 1, "s"]]}, "K.glowa": {y: [[3080, -318], [3250, 0, "i"], [3310, 26, "o"], [3480, -8, "io"], [3700, 0]], sy: [[3260, 1], [3330, .84, "o"], [3560, 1.04], [3800, 1]], r: [[3900, 0], [4300, -5], [4800, 4]]},
      tul: {y: [[3080, -620], [3250, 0, "i"], [3330, 0]]}, LL: {y: [[3080, -620], [3250, 0, "i"], [3330, 0]], sy: [[3250, 1], [3310, .8, "o"], [3480, 1]]}, LP: {y: [[3080, -620], [3250, 0, "i"], [3330, 0]], sy: [[3250, 1], [3310, .8, "o"], [3480, 1]]}
    });
    return {
      dur: 4900, foto: 4300, dz: 5, vb: "0 0 1600 900",
      svg: tloF(262, 9) + g(800, 820, p("cien", '<ellipse rx="560" ry="70" fill="#05030c"/>', 'style="opacity:0"')) + p("scena1", p("stado", bieg.map(o => gracz("g" + o.i, o.i, {x: o.x, y: o.y, s: o.s, rL: [0, 0], rP: [0, 0]})).join("")) + p("kot1", g(200, 606, `<g transform="scale(.8)">${p("podsk", biegnacy() + kot("k", {x: 20, y: -70, s: 1.18}))}</g>`)), 'style="opacity:0"') +
        p("scena2", pyl.svg + p("tul", obejmuje(n > 5 ? 330 : 380)) + kot("K", {x: 800, y: 420, s: 1.95}) + g(0, 0, pyszcz.map(o => g(o.x, o.y, `<g transform="scale(${n > 5 ? .56 : .64})">${gracz("h" + o.i, o.i, {rL: [60, 60], rP: [-60, -60]})}</g>`)).join("")) + g(n > 5 ? 330 : 380, 860, p("LL", lapa("ll", 0, -56, 6))) + g(n > 5 ? 1270 : 1220, 860, p("LP", lapa("lp", 0, -56, -6))), 'style="opacity:0"') +
        p("noc", '<rect x="-400" y="-300" width="2400" height="1500" fill="#05030f"/>') + g(800, 430, p("oczy", p("ok", '<g fill="#ffe45e"><ellipse cx="-130" rx="86" ry="78"/><ellipse cx="130" rx="86" ry="78"/></g><g fill="#120b20"><ellipse cx="-130" rx="17" ry="62"/><ellipse cx="130" rx="17" ry="62"/></g><circle cx="-112" cy="-28" r="13" fill="#fff"/><circle cx="148" cy="-28" r="13" fill="#fff"/>'))),
      zywe, t, usta, rece, brwi, pow, wzrok,
      kl: [pyl.kl, (q, daj) => {
        bieg.forEach(({i}) => { const e = daj(`g${i}.cialo`), f = q / 62 + i * 1.3; e.setAttribute("transform", `translate(0 ${(-Math.abs(Math.sin(f)) * 46).toFixed(1)}) rotate(${(9 + 5 * Math.sin(f)).toFixed(1)})`); });
        const f = q / 135; daj("podsk").setAttribute("transform", `translate(0 ${(-Math.abs(Math.sin(f)) * 46).toFixed(1)}) rotate(${(-3 * Math.sin(2 * f)).toFixed(1)} -260 60)`);
        galop(daj, f); daj("ogB").setAttribute("transform", `translate(-540 0) rotate(${(12 * Math.sin(2 * f + 1)).toFixed(1)})`);
      }]
    };
  };
  // Agenta nie było: kot rozgląda się podejrzliwie i goni własny ogon
  S.ogon = () => {
    const og = `<path d="M0 0C120 40 210 -20 190 -130" fill="none" ${L} stroke-width="62"/><path d="M0 0C120 40 210 -20 190 -130" fill="none" stroke="#f79a45" stroke-width="46" stroke-linecap="round"/><path d="M192 -96L190 -130" stroke="#fff0d6" stroke-width="46" stroke-linecap="round"/><path d="M70 26L78 -8M132 14L112 -22" stroke="#b9512a" stroke-width="14" stroke-linecap="round"/>`;
    const gw = [0, 1, 2, 3, 4].map(i => p("z" + i, R.gwiazda(34, "#ffe371"))).join("");
    return {
      dur: 4400, foto: 4000, dz: 7, vb: "0 0 1600 900",
      svg: tloF(206, 11) + p("ref", '<path d="M800 -200L420 800H1180Z" fill="#fff4c0" opacity=".13"/><ellipse cx="800" cy="800" rx="390" ry="54" fill="#fff4c0" opacity=".2"/>') + '<ellipse cx="800" cy="806" rx="330" ry="40" fill="url(#sz-cien)"/>' +
        g(800, 560, p("krec", p("cz", g(90, 130, p("ogo", og)) + `<path d="M-190 40C-210 180 -120 236 0 236C120 236 210 180 190 40Z" fill="url(#sz-rudy)" ${L} stroke-width="9"/><path d="M-190 100L-128 118M190 100L128 118M-176 160L-120 164M176 160L120 164" stroke="#b9512a" stroke-width="20" stroke-linecap="round"/><ellipse cy="150" rx="104" ry="76" fill="#fff0d6"/>` + lapa("a1", -92, 214) + lapa("a2", 92, 214) + kot("k", {y: -70, s: 1.32})))) + g(800, 250, p("orb", gw, 'style="opacity:0"')),
      zywe: [["k", 1, "kot"]],
      t: {krec: {r: [[0, 0], [1650, 0], [1800, 16], [2500, -360, "io"], [3150, -720, "io"], [3350, -712, "o"], [3500, -720]], y: [[1650, 0], [1800, 20], [2100, -50], [2500, 0], [2800, -50], [3150, 0]]}, cz: {sy: [[3150, 1], [3260, .9, "o"], [3480, 1]]}, "k.glowa": {r: [[0, 0], [300, -9], [800, -9], [1050, 9], [1450, 9], [1650, 0], [3300, 7], [3700, -7], [4100, 5], [4400, 0]]}, ref: {o: [[0, 0], [300, 1]]}, orb: {o: [[3150, 0], [3350, 1]]}},
      wzrok: {k: [[0, 0, 0], [300, -14, 0], [800, -14, 0], [1050, 14, 0], [1450, 14, 0], [1650, 14, 8], [3150, 0, 0], [3400, -10, 4], [3700, 10, 4], [4000, 0, 0]]}, pow: {k: [[0, .35], [1450, .35], [1650, 0], [3150, 0], [3350, .35]]}, brwi: {k: [[0, 6, 14], [1450, 6, 14], [1650, -12, 0], [3300, -4, -12]]}, usta: {k: [[0, "u"], [1650, "m"], [3200, "o"], [3800, "u"]]},
      kl: [(t, daj) => { daj("ogo").setAttribute("transform", `rotate(${(14 * fala(t, 640)).toFixed(1)})`); for (let i = 0; i < 5; i++) { const k = t / 330 + i * 1.2566; daj("z" + i).setAttribute("transform", `translate(${(Math.cos(k) * 330).toFixed(1)} ${(Math.sin(k) * 64).toFixed(1)}) scale(${(.8 + Math.sin(k) * .3).toFixed(2)})`); } }]
    };
  };
  /* Odsłonięcie ról: rzędy po najwyżej 5 kart. Najpierw wszystkie role, potem naraz podświetleni agenci. */
  function rozklad(n) { const r = n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)]; return {r, porcja: n <= 5 ? 1 : 2, krok: n <= 5 ? 430 : 560}; }
  function czasKart(n) { const {porcja, krok} = rozklad(n), wsz = 700 + Math.ceil(n / porcja) * krok; return {wsz, final: wsz + 650, dur: wsz + 650 + 2200 + n * 110}; }
  S.karty = d => {
    const n = d.n, {r, porcja, krok} = rozklad(n), C = czasKart(n), jest = d.agenci.length > 0, w = 250, h = 344, s = n <= 5 ? 1.12 : .96, odst = (w + 26) * s;
    const t = {}, usta = {}, wzrok = {}, brwi = {}, zywe = [];
    let k = 0;
    const karty = r.map((m, rz) => Array.from({length: m}, () => {
      const i = k, ag = d.agenci.includes(i), x = 800 + (i - (rz ? r[0] : 0) - (m - 1) / 2) * odst, y = r.length === 1 ? 520 : rz ? 716 : 352, t0 = 700 + Math.floor(i / porcja) * krok, id = "a" + i;
      k++; zywe.push([id, i]); usta[id] = [[0, "s"], [t0 + 260, ag ? "c" : "u"]]; brwi[id] = [[0, 0, 0], [t0 + 260, ag ? 3 : -6, ag ? 16 : 0]];
      if (ag) wzrok[id] = [[0, 0, 0], [C.final, 0, 0], [C.final + 300, -8, 0], [C.final + 900, -8, 0], [C.final + 1200, 8, 0], [C.final + 1700, 0, 0]];
      t["k" + i] = {s: [[0, 0], [120 + i * 40, 0], [420 + i * 40, 1, "b"], [C.final, 1], [C.final + 420, ag ? 1.07 : jest ? .93 : 1, "b"]], y: [[C.final, 0], [C.final + 420, ag ? -10 : 0, "b"]], o: [[C.final, 1], [C.final + 420, ag || !jest ? 1 : .38]]};
      t["o" + i] = {sx: [[0, 1], [t0, 1], [t0 + 170, .02, "i"], [t0 + 380, 1, "b"]]};
      t["ty" + i] = {o: [[0, 1], [t0 + 170, 0, "s"]]}; t["pr" + i] = {o: [[0, 0], [t0 + 170, 1, "s"]]};
      if (ag) t["bl" + i] = {o: [[C.final, 0], [C.final + 350, 1]]};
      const nick = P.esc ? P.esc(d.nicki[i]) : "", dl = String(d.nicki[i] || "").length;
      return g(x, y, `<g transform="scale(${s})">` + p("k" + i, (ag ? p("bl" + i, '<circle r="300" fill="url(#sz-cieplo)" opacity=".8"/>', 'style="opacity:0"') : "") + p("o" + i,
        p("ty" + i, `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="26" fill="#1f3a4a" ${L} stroke-width="8"/><rect x="${-w / 2 + 16}" y="${-h / 2 + 16}" width="${w - 32}" height="${h - 32}" rx="16" fill="none" stroke="#4f8f93" stroke-width="6"/><g transform="translate(0 6) scale(.42)" opacity=".85">${kot("t" + i, {usta: "u"})}</g>`) +
        p("pr" + i, `<clipPath id="sz-kr${i}"><rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 90}" rx="20"/></clipPath><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="26" fill="${ag ? "#7a2447" : "#17604f"}" ${L} stroke-width="8"/><circle cy="-50" r="104" fill="${ag ? "#ff9a4d" : "#6fe0b0"}" opacity=".32"/><g clip-path="url(#sz-kr${i})"><g transform="translate(0 146) scale(.74)">${gracz(id, i, {dodatek: ag ? null : i, naGlowie: ag ? P.maska() : "", rL: [18, -8], rP: [-18, 8]})}</g></g><path d="M${-w / 2 + 4} ${h / 2 - 84}H${w / 2 - 4}V${h / 2 - 28}a24 24 0 0 1 -24 24H${-w / 2 + 28}a24 24 0 0 1 -24 -24Z" fill="#0e1322"/><text y="${h / 2 - 48}" text-anchor="middle" font-family="Big Shoulders Display,Arial Narrow,Impact,sans-serif" font-weight="900" font-size="34" fill="#fff"${dl > 13 ? ` textLength="${w - 34}" lengthAdjust="spacingAndGlyphs"` : ""}>${nick}</text><text y="${h / 2 - 17}" text-anchor="middle" font-family="Manrope,Arial,sans-serif" font-weight="800" font-size="22" letter-spacing="1" fill="${ag ? "#ffb06b" : "#7ff0bd"}">${ag ? "KOCI AGENT" : "EKIPA"}</text>`, 'style="opacity:0"'))) + "</g>");
    }).join("")).join("");
    return {dur: C.dur, foto: C.dur, dz: 6, vb: "0 0 1600 900", svg: tloF(jest ? 268 : 206, 9) + karty, zywe, t, usta, wzrok, brwi, final: C.final};
  };

  // Czas trwania liczy też telefon gospodarza, który prowadzi kolejkę zdarzeń.
  const CZAS = {awaria: 2500, naprawa: 2500, petarda: 2600, wech: 2500, sniff: 2500, ser: 3200, skarpeta: 3000, build: 2300, drive: 2100, rush: 2200, valve: 2300, calm: 2400, noise: 2400, wait: 1900, mark: 2100, home: 4200, catch: 4900, ogon: 4400};
  const czas = k => k.s === "karty" ? czasKart(k.n).dur : CZAS[k.s] || 2400;
  const scena = k => { const f = S[k.s === "awaria" || k.s === "naprawa" ? k.s + k.v : k.s]; return f ? f(k) : null; };
  window.SZCZURY_SCENY = {scena, czas, czasKart, CZAS, S};
})();
