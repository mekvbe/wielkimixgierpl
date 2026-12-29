/* Szczury w kanale: odtwarzacz animacji.
   Scena to czysta funkcja czasu: klatka(t) zawsze daje ten sam obraz. Dzięki temu można ją
   pominąć, wznowić w połowie po odświeżeniu TV i pokazać jako stop-klatkę (mniej ruchu). */
(function () {
  "use strict";
  const P = window.SZCZURY_POSTACIE, SVGNS = "http://www.w3.org/2000/svg";
  const E = {
    l: x => x, i: x => x * x * x, o: x => 1 - Math.pow(1 - x, 3), io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2,
    b: x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2),
    a: x => x * x * (2.4 * x - 1.4),
    e: x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin((x * 8 - .75) * 2.094) + 1,
    bo: x => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375; },
    s: x => x < 1 ? 0 : 1
  };
  // Klatki kluczowe [ms, wartość, krzywa dojścia]
  function tor(k, t, j) {
    j = j || 1;
    if (t <= k[0][0]) return k[0][j];
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) {
      const a = k[i - 1], b = k[i], e = E[b[b.length - 1]] || E.io;
      return a[j] + (b[j] - a[j]) * e((t - a[0]) / (b[0] - a[0]));
    }
    return k[k.length - 1][j];
  }
  const skok = (k, t) => { let v = k[0][1]; for (const x of k) if (t >= x[0]) v = x[1]; return v; };
  const szum = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const fala = (t, okres, faza) => Math.sin(t / okres * Math.PI * 2 + (faza || 0));

  // Kąty barku i łokcia, przy których dłoń trafia w (x, y) względem barku
  function ik(x, y, zgiecie) {
    const a = 50, b = 56, d = Math.max(12, Math.min(a + b - .5, Math.hypot(x, y)));
    const kier = Math.atan2(-x, y), w = Math.acos((a * a + d * d - b * b) / (2 * a * d)), l = Math.acos((a * a + b * b - d * d) / (2 * a * b));
    return [(kier + w * zgiecie) * 57.2958, (Math.PI - l) * -zgiecie * 57.2958];
  }

  /* Cząstki: n kopii kształtu lecących po torze zależnym tylko od numeru i czasu. */
  function czastki(o) {
    const id = o.id;
    return {
      svg: Array.from({length: o.n}, (_, i) => `<g data-p="${id}${i}" style="opacity:0">${typeof o.svg === "function" ? o.svg(i) : o.svg}</g>`).join(""),
      kl(t, daj) {
        for (let i = 0; i < o.n; i++) {
          const e = daj(id + i);
          if (!e) continue;
          const s1 = szum(i + 1 + (o.z || 0)), s2 = szum(i * 7 + 3 + (o.z || 0)), s3 = szum(i * 13 + 5), op = (o.co || 0) * i;
          let u = (t - o.t0 - op) / (o.dl * (.75 + s3 * .5));
          if (o.petla && u > 0) u %= 1;
          if (u <= 0 || u >= 1) { e.style.opacity = 0; continue; }
          const kat = (o.kat || 0) + (s1 - .5) * (o.wach == null ? 360 : o.wach), v = o.v * (.45 + s2 * .55), r = kat * Math.PI / 180;
          const x = o.x + Math.cos(r) * v * E.o(u), y = o.y + Math.sin(r) * v * E.o(u) + (o.g || 0) * u * u, sk = (o.sk ? o.sk(u, i) : 1);
          e.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((o.obr || 0) * (s1 - .5) * u).toFixed(1)}) scale(${sk.toFixed(3)})`);
          e.style.opacity = (o.o == null ? 1 : o.o) * (u < .12 ? u / .12 : u > .65 ? (1 - u) / .35 : 1);
        }
      }
    };
  }

  /* Podłącza scenę do elementu <svg> i zwraca {klatka, zatrzymaj, graj} */
  function podlacz(root, sc) {
    const mapa = {}, tory = sc.t || {}, stany = {};
    root.querySelectorAll("[data-p]").forEach(e => { mapa[e.getAttribute("data-p")] = e; e.style.transform = ""; });
    root.querySelectorAll("[data-m]").forEach(e => { mapa["m:" + e.getAttribute("data-m")] = e; });
    const daj = id => mapa[id], kres = t => sc.stop ? Math.min(t, sc.stop) : t;
    // id -> przesunięcia "życia": oddech, uszy, ogon, wąsy
    function klatka(t) {
      const w = {};
      const dod = (id, k, v) => { const o = w[id] || (w[id] = {x: 0, y: 0, r: 0, sx: 1, sy: 1, o: null}); if (k === "sx" || k === "sy") o[k] *= v; else if (k === "s") { o.sx *= v; o.sy *= v; } else if (k === "o") o.o = v; else o[k] += v; };
      (sc.zywe || []).forEach(([id, z, kto]) => {
        const f = z * 1.7, T = t + z * 613;
        if (kto === "kot") {
          dod(id + ".glowa", "sy", 1 + .012 * fala(T, 2600, f)); dod(id + ".wasy", "r", 1.4 * fala(T, 900, f));
          dod(id + ".uchoL", "r", -5 * Math.pow(Math.max(0, fala(T, 1900, f)), 8)); dod(id + ".uchoP", "r", 5 * Math.pow(Math.max(0, fala(T, 2300, f)), 8));
        } else {
          dod(id + ".tulow", "sx", 1 + .014 * fala(T, 1700, f)); dod(id + ".tulow", "sy", 1 + .01 * fala(T, 1700, f + 1));
          dod(id + ".glowa", "y", 2.4 * fala(T, 1700, f + .6)); dod(id + ".glowa", "r", 1 * fala(T, 2900, f));
          dod(id + ".ogon", "r", 6 * fala(T, 1500, f)); dod(id + ".wasy", "r", 1.6 * fala(T, 480, f));
          dod(id + ".uchoL", "r", -7 * Math.pow(Math.max(0, fala(T, 1700, f)), 6)); dod(id + ".uchoP", "r", 7 * Math.pow(Math.max(0, fala(T, 2100, f + 2)), 6));
        }
        // Mrugnięcie co ok. 2 s
        const m = (T % 2100) / 150, zam = m < 1 ? Math.sin(m * Math.PI) : 0;
        dod(id + ".powL", "sy", 1); dod(id + ".powP", "sy", 1);
        stany[id] = zam;
      });
      const pow = Object.assign({}, stany);
      for (const id in sc.pow || {}) pow[id] = Math.max(pow[id] || 0, tor(sc.pow[id], t));
      for (const id in pow) { dod(id + ".powL", "sy", Math.max(.001, pow[id])); dod(id + ".powP", "sy", Math.max(.001, pow[id])); }
      for (const id in sc.wzrok || {}) { const k = sc.wzrok[id], x = tor(k, t, 1), y = tor(k, t, 2); ["L", "P"].forEach(s => { dod(id + ".zren" + s, "x", x); dod(id + ".zren" + s, "y", y); }); }
      for (const id in sc.brwi || {}) { const k = sc.brwi[id], y = tor(k, t, 1), r = tor(k, t, 2); dod(id + ".brewL", "y", y); dod(id + ".brewP", "y", y); dod(id + ".brewL", "r", r); dod(id + ".brewP", "r", -r); }
      for (const id in sc.usta || {}) { const v = skok(sc.usta[id], t); for (const m of "uszocm") { const e = mapa["m:" + id + "." + m]; if (e) e.style.opacity = m === v ? 1 : 0; } }
      for (const k in sc.rece || {}) {
        const i = k.lastIndexOf("."), id = k.slice(0, i), s = k.slice(i + 1), q = sc.rece[k];
        const a = ik(tor(q, t, 1), tor(q, t, 2), s === "P" ? 1 : -1);
        dod(`${id}.bark${s}`, "r", a[0]); dod(`${id}.lok${s}`, "r", a[1]);
      }
      for (const id in tory) for (const k in tory[id]) dod(id, k, tor(tory[id][k], t));
      for (const id in w) {
        const e = mapa[id], o = w[id];
        if (!e) continue;
        e.setAttribute("transform", `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${o.r.toFixed(1)}) scale(${o.sx.toFixed(3)} ${o.sy.toFixed(3)})`);
        if (o.o != null) e.style.opacity = o.o.toFixed(3);
      }
      (sc.kl || []).forEach(f => f(t, daj));
    }
    let raf = 0, ost = 0;
    const api = {
      klatka,
      stop() { cancelAnimationFrame(raf); raf = 0; },
      /* start: znacznik performance.now() początku sceny; tempo: przyspieszenie; spokojnie: stop-klatka */
      graj(start, tempo, spokojnie, koniec, oszczednie) {
        api.stop();
        if (spokojnie) { klatka(kres(sc.foto || sc.dur * .7)); return; }
        const krok = now => {
          if (!root.isConnected) return api.stop();
          const t = Math.max(0, (now - start) * (tempo || 1));
          if (!oszczednie || now - ost > 30) { klatka(sc.petla ? t % sc.dur : kres(Math.min(t, sc.dur + 4000))); ost = now; }
          if (koniec && t >= sc.dur) { const k = koniec; koniec = null; k(); }
          raf = requestAnimationFrame(krok);
        };
        klatka(kres(Math.max(0, (performance.now() - start) * (tempo || 1))));
        raf = requestAnimationFrame(krok);
      }
    };
    return api;
  }
  function svg(sc, klasa) {
    P.defs();
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", sc.vb || "0 0 1000 640"); s.setAttribute("class", klasa || "sz-scena"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = sc.svg;
    return s;
  }
  window.SZCZURY_FILM = {E, tor, skok, szum, fala, ik, czastki, podlacz, svg};
})();
