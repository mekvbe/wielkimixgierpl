/* Szczury w kanale: postacie i przedmioty. Każda ruchoma część ma własną grupę z data-p,
   a jej punkt obrotu leży w (0,0) grupy, więc animacje nie zależą od transform-box. */
(function () {
  "use strict";
  const INK = "#1b1226"; // ten sam kontur co awatary platformy
  const L = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
  const g = (x, y, tresc, r) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}">${tresc}</g>`;
  const p = (id, tresc, extra) => `<g data-p="${id}"${extra ? " " + extra : ""}>${tresc}</g>`;
  const hue = i => (i * 137.508 + 200) % 360;
  const kolor = i => `hsl(${hue(i).toFixed(0)} 90% 62%)`;
  const futro = i => `hsl(${hue(i).toFixed(0)} ${[34, 30, 38, 34, 28, 36, 32, 36, 30, 34][i % 10]}% ${[66, 60, 63, 68, 58, 64, 61, 66, 62, 59][i % 10]}%)`;

  // Wspólne gradienty wstawiane raz do dokumentu.
  function defs() {
    if (document.getElementById("sz-defs")) return;
    const d = document.createElement("div");
    d.id = "sz-defs";
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    const lin = (id, st, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 || 0}" y2="${y2 == null ? 1 : y2}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
    const rad = (id, st, cx, cy, r) => `<radialGradient id="${id}" cx="${cx || .5}" cy="${cy || .5}" r="${r || .5}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</radialGradient>`;
    d.innerHTML = `<svg width="0" height="0"><defs>
${rad("sz-bryla", [[0, "#fff", .34], [.45, "#fff", 0], [.62, "#1b1226", 0], [1, "#1b1226", .42]], .34, .24, .86)}
${rad("sz-oko", [[0, "#fff"], [.7, "#fff"], [1, "#cfd8ee"]], .42, .36, .66)}
${lin("sz-rudy", [[0, "#ffc26e"], [.55, "#f79a45"], [1, "#cf6330"]], .2)}
${lin("sz-ser", [[0, "#fff3a0"], [1, "#ffc62e"]], .3)}
${lin("sz-serbok", [[0, "#ffcf3f"], [1, "#e8921a"]], .2)}
${lin("sz-metal", [[0, "#eaf4ff"], [.42, "#a9bfd4"], [.55, "#7f97b0"], [1, "#54698a"]], .25)}
${lin("sz-rura", [[0, "#b9e6da"], [.3, "#6fb3aa"], [.7, "#3f7f80"], [1, "#24505c"]])}
${lin("sz-mosiadz", [[0, "#ffe6a1"], [.45, "#e7ad55"], [1, "#935a35"]])}
${lin("sz-drewno", [[0, "#f3b06a"], [.6, "#c97a3c"], [1, "#8d4a2a"]], .1)}
${lin("sz-lodowka", [[0, "#f2fbff"], [.5, "#c9e4ec"], [1, "#8fb6c8"]], .5)}
${lin("sz-wnetrze", [[0, "#2c4766"], [1, "#16273f"]])}
${lin("sz-czerwien", [[0, "#ff9076"], [.5, "#f2543f"], [1, "#a92b34"]], .3)}
${lin("sz-kask", [[0, "#fff1a6"], [.45, "#ffc935"], [1, "#d98a1c"]], .2)}
${lin("sz-woda", [[0, "#8ff5e2"], [1, "#2aa69c"]])}
${lin("sz-snop", [[0, "#fff4b8", .85], [1, "#fff4b8", 0]], 1, 0)}
${rad("sz-cieplo", [[0, "#fff0b0", .95], [.35, "#ffd35a", .5], [1, "#ffb020", 0]])}
${rad("sz-cien", [[0, "#05030c", .62], [.6, "#05030c", .34], [1, "#05030c", 0]])}
${rad("sz-dym", [[0, "#f4e9dd", .95], [.7, "#b9a8a4", .8], [1, "#8c7f88", .5]], .4, .35, .7)}
</defs></svg>`;
    document.body.append(d);
  }

  /* ---------- SZCZUR ----------
     Stopy w (0,0), wysokość ok. 400. Części: cialo, ogon, tulow, barkL/P, lokiecL/P, glowa,
     uchoL/P, powL/P, zrenL/P, brewL/P, nos, wasy, usta (data-m: u s o z c). */
  const DODATKI = [
    '<path d="M0 -8C-30 -44 -62 -30 -52 -4C-46 10 -20 6 0 -8C20 6 46 10 52 -4C62 -30 30 -44 0 -8Z" fill="#ff4f86"/><circle cy="-8" r="10" fill="#ffa0bd"/>',
    '<path d="M-66 12H66" stroke-width="13" stroke="#33415f" fill="none"/><circle cx="-26" cy="8" r="21" fill="#7fe9ff"/><circle cx="26" cy="8" r="21" fill="#7fe9ff"/><path d="M-36 2L-26 -6M16 2L26 -6" stroke="#fff" stroke-width="5"/>',
    '<path d="M-48 14L-54 -34L-24 -10L0 -48L24 -10L54 -34L48 14Z" fill="#ffd23f"/><circle cy="-2" r="7" fill="#ff4d5e"/>',
    '<path d="M-60 12C-56 -40 48 -46 60 10Z" fill="#ff6a4d"/><path d="M8 10C50 2 92 6 104 18C82 30 40 26 8 18Z" fill="#c93f3a"/>',
    '<path d="M-60 12C-58 -46 58 -46 60 12Z" fill="#4cc3ff"/><path d="M-66 4H66V24H-66Z" fill="#e8f7ff"/><circle cy="-40" r="16" fill="#fff"/>',
    '<g transform="translate(40 2)"><g fill="#fff"><circle cx="0" cy="-19" r="13"/><circle cx="18" cy="-6" r="13"/><circle cx="11" cy="15" r="13"/><circle cx="-11" cy="15" r="13"/><circle cx="-18" cy="-6" r="13"/></g><circle r="11" fill="#ffc93c"/></g>',
    '<path d="M-92 52C-96 -52 96 -52 92 52" fill="none" stroke-width="22"/><path d="M-92 52C-96 -52 96 -52 92 52" fill="none" stroke="#7a5cff" stroke-width="13"/><rect x="-112" y="34" width="32" height="52" rx="14" fill="#c9b8ff"/><rect x="80" y="34" width="32" height="52" rx="14" fill="#c9b8ff"/>',
    '<path d="M-40 6L-36 -62H36L40 6Z" fill="#3a2f5c"/><path d="M-38 -14H38L40 4H-40Z" fill="#ff4d5e"/><path d="M-70 6H70V20H-70Z" fill="#3a2f5c"/>',
    '<path d="M-78 22C-60 -36 60 -36 78 22C40 6 -40 6 -78 22Z" fill="#2fd08a"/><path d="M74 16L108 2L100 30L120 40L78 32Z" fill="#1f9d68"/><circle cx="-24" r="6" fill="#d9ffe9"/><circle cx="20" cy="-6" r="6" fill="#d9ffe9"/>',
    '<path d="M-56 12C-52 -38 52 -38 56 12Z" fill="#ffd23f"/><path d="M-19 -24C-16 -4 -16 4 -18 12H18C16 4 16 -4 19 -24" fill="#ff4d8d"/><path d="M0 -26V-44" stroke-width="8"/><ellipse cx="-26" cy="-47" rx="26" ry="8" fill="#4cc3ff"/><ellipse cx="26" cy="-47" rx="26" ry="8" fill="#ff6a4d"/>'
  ];
  const oko = (id, s, x, y, rx, ry, f) => g(x, y, `<ellipse rx="${rx}" ry="${ry}" fill="url(#sz-oko)" ${L} stroke-width="5"/>` +
    p(id + ".zren" + s, `<circle r="${rx * .58}" fill="${INK}"/><circle cx="${rx * .22}" cy="${-ry * .22}" r="${rx * .2}" fill="#fff"/><circle cx="${-rx * .2}" cy="${ry * .2}" r="${rx * .1}" fill="#fff" opacity=".7"/>`) +
    g(0, -ry - 2, p(id + ".pow" + s, `<path d="M${-rx - 2} ${ry * .72}C${-rx - 4} -6 ${rx + 4} -6 ${rx + 2} ${ry * .72}C${rx} ${ry * 2.1} ${-rx} ${ry * 2.1} ${-rx - 2} ${ry * .72}Z" fill="${f}" ${L} stroke-width="5"/>`, 'style="transform:scaleY(.001)"')));

  /* Ręka z dwóch odcinków, ale bez szwu: łatka w kolorze futra zakrywa kontur w łokciu, a druga ten na barku.
     Dłoń leży 56 pod łokciem (tak liczy ik w film.js). */
  const PALCE = '<ellipse cx="-14" cy="11" rx="8.5" ry="11" transform="rotate(24 -14 11)"/><ellipse cx="14" cy="11" rx="8.5" ry="11" transform="rotate(-24 14 11)"/><ellipse cy="16" rx="8.5" ry="12"/><ellipse cy="-1" rx="19" ry="17"/>';
  const DLON = `<g ${L} stroke-width="10" fill="${INK}">${PALCE}</g><g fill="#ffc2b8">${PALCE}</g><path d="M-7 11V18M7 11V18" ${L} stroke-width="3.5" fill="none"/><ellipse cx="-5" cy="-6" rx="8" ry="5" fill="#fff" opacity=".35"/>`;
  function ramie(id, s, x, y, r1, r2, f, wReku) {
    const kreska = (a, b, k, w) => `<path d="M0 ${a}V${b}" stroke="${k}" stroke-width="${w}" stroke-linecap="round"/>`, odc = b => kreska(0, b, INK, 42) + kreska(0, b, f, 31);
    return g(x, y, p(id + ".bark" + s, odc(50) + g(0, 50, p(id + ".lok" + s, odc(42) + g(0, 56, (wReku || "") + DLON)), r2) + kreska(36, 50, f, 31)), r1) +
      `<circle cx="${x + (x > 0 ? -9 : 9)}" cy="${y + 3}" r="17" fill="${f}"/>`;
  }

  /* o: {f futro, k kolor chusty, nr, dodatek, wL, wP: przedmiot w łapie, rL/rP: [bark, łokieć] pozy łap} */
  function szczur(id, o) {
    const f = o.f, rL = o.rL || [18, -8], rP = o.rP || [-18, 8];
    const usta = {
      u: '<path d="M-26 -8Q0 4 26 -8Q22 26 0 27Q-22 26 -26 -8Z" fill="#8d2b45"/><path d="M-14 17Q0 8 14 17Q8 27 0 27Q-8 27 -14 17Z" fill="#ff8a94" stroke="none"/><path d="M-10 -4H10V8Q0 12 -10 8Z" fill="#fff" stroke-width="3.5"/><path d="M0 -3V9" stroke-width="3"/>',
      s: '<path d="M-20 14Q0 -8 20 14" fill="none"/><path d="M-7 3V12H7V3" fill="#fff" stroke-width="3.5"/>',
      o: '<ellipse cy="9" rx="13" ry="17" fill="#8d2b45"/><ellipse cy="18" rx="8" ry="6" fill="#ff8a94" stroke="none"/>',
      z: '<path d="M-28 -4Q0 -10 28 -4Q30 16 0 18Q-30 16 -28 -4Z" fill="#fff"/><path d="M-27 6H27M-13 -6V17M0 -7V18M13 -6V17" stroke-width="3" fill="none"/>',
      c: '<path d="M-24 6Q4 20 30 -10" fill="none"/><path d="M4 11L12 8L11 20Z" fill="#fff" stroke-width="3"/>'
    };
    const ucho = s => g(74 * s, -140, p(`${id}.ucho${s < 0 ? "L" : "P"}`, `<g ${L} stroke-width="6"><circle cx="${16 * s}" cy="-24" r="46" fill="${f}"/><circle cx="${16 * s}" cy="-24" r="46" fill="url(#sz-bryla)" stroke="none"/><circle cx="${18 * s}" cy="-21" r="29" fill="#ff9eb0" stroke-width="4"/><path d="M${4 * s} -36A24 24 0 0 1 ${26 * s} -44" stroke="#ffd0d8" stroke-width="6" fill="none"/></g>`));
    return g(o.x || 0, o.y || 0, `<g transform="scale(${(o.lustro ? -1 : 1) * (o.s || 1)} ${o.s || 1})">` +
      p(id + ".cien", '<ellipse cy="4" rx="128" ry="20" fill="url(#sz-cien)"/>') +
      p(id + ".cialo",
        g(54, -46, p(id + ".ogon", `<path d="M0 0C74 26 142 4 136 -62C132 -112 88 -112 90 -76" fill="none" ${L} stroke-width="22"/><path d="M0 0C74 26 142 4 136 -62C132 -112 88 -112 90 -76" fill="none" stroke="#ff9eb0" stroke-width="13" stroke-linecap="round"/><path d="M20 4C74 18 130 0 128 -58" fill="none" stroke="#ffd0d8" stroke-width="4" stroke-linecap="round"/>`)) +
        (o.tyl || "") +
        `<g ${L} stroke-width="6" fill="#ffb3b0"><ellipse cx="-44" cy="-10" rx="38" ry="17"/><ellipse cx="44" cy="-10" rx="38" ry="17"/></g><path d="M-62 -6V-1M-50 -4V2M62 -6V-1M50 -4V2" ${L} stroke-width="4"/>` +
        p(id + ".tulow", `<path d="M-84 -26C-98 -116 -60 -196 0 -198C60 -196 98 -116 84 -26C74 2 -74 2 -84 -26Z" fill="${f}" ${L} stroke-width="6"/><ellipse cy="-70" rx="52" ry="60" fill="#fff2df" opacity=".92"/><path d="M-84 -26C-98 -116 -60 -196 0 -198C60 -196 98 -116 84 -26C74 2 -74 2 -84 -26Z" fill="url(#sz-bryla)"/>`) +
        (o.lapyZTylu ? "" : ramie(id, "P", 70, -152, rP[0], rP[1], f, o.wP) + ramie(id, "L", -70, -152, rL[0], rL[1], f, o.wL)) +
        g(0, -186, p(id + ".glowa",
          (o.zaGlowa || "") + ucho(-1) + ucho(1) +
          `<path d="M-108 -58C-110 -140 -56 -176 0 -176C56 -176 110 -140 108 -58C104 -8 58 16 0 16C-58 16 -104 -8 -108 -58Z" fill="${f}" ${L} stroke-width="6"/><path d="M-108 -58C-110 -140 -56 -176 0 -176C56 -176 110 -140 108 -58C104 -8 58 16 0 16C-58 16 -104 -8 -108 -58Z" fill="url(#sz-bryla)"/>` +
          `<ellipse cy="-28" rx="62" ry="37" fill="#fff2df"/><ellipse cx="-78" cy="-38" rx="17" ry="11" fill="#ff7d8c" opacity=".45"/><ellipse cx="78" cy="-38" rx="17" ry="11" fill="#ff7d8c" opacity=".45"/>` +
          oko(id, "L", -42, -92, 27, 32, f) + oko(id, "P", 42, -92, 27, 32, f) +
          g(-42, -136, p(id + ".brewL", `<path d="M-22 4Q0 -10 22 2" fill="none" ${L} stroke-width="9"/>`)) + g(42, -136, p(id + ".brewP", `<path d="M-22 2Q0 -10 22 4" fill="none" ${L} stroke-width="9"/>`)) +
          p(id + ".wasy", `<path d="M-48 -34L-116 -48M-48 -24L-120 -20M-46 -14L-108 8M48 -34L116 -48M48 -24L120 -20M46 -14L108 8" ${L} stroke-width="3.5" fill="none" opacity=".85"/>`) +
          g(0, -24, ["u", "s", "o", "z", "c"].map(k => `<g data-m="${id}.${k}" ${L} stroke-width="5"${k === (o.usta || "u") ? "" : ' style="opacity:0"'}>${usta[k]}</g>`).join("")) +
          g(0, -52, p(id + ".nos", `<path d="M-17 -8C-14 -17 14 -17 17 -8C16 6 6 12 0 12C-6 12 -16 6 -17 -8Z" fill="#ff6f86" ${L} stroke-width="5"/><ellipse cx="-5" cy="-7" rx="6" ry="3.5" fill="#fff" opacity=".8"/>`)) +
          (o.naGlowie || (o.dodatek == null ? "" : g(0, -164, p(id + ".dodatek", `<g ${L} stroke-width="5">${DODATKI[o.dodatek % 10]}</g>`)))))) +
        (o.lapyZTylu ? ramie(id, "P", 70, -152, rP[0], rP[1], f, o.wP) + ramie(id, "L", -70, -152, rL[0], rL[1], f, o.wL) : "") +
        // chusta z numerem gracza: stały znak rozpoznawczy obok koloru
        (o.nr ? `<g ${L} stroke-width="5"><path d="M-62 -178C-30 -158 30 -158 62 -178C58 -150 30 -138 0 -138C-30 -138 -58 -150 -62 -178Z" fill="${o.k}"/><circle cy="-134" r="24" fill="${o.k}"/></g><g transform="${o.lustro ? "translate(0 -134) scale(-1 1)" : "translate(0 -134)"}"><text y="11" text-anchor="middle" font-family="Big Shoulders Display,Arial Narrow,Impact,sans-serif" font-weight="900" font-size="33" fill="${INK}">${o.nr}</text></g>` : "")) + "</g>");
  }
  // Szczur konkretnego gracza: kolor, dodatek i numer z miejsca przy stole.
  const gracz = (id, i, o) => szczur(id, Object.assign({f: futro(i), k: kolor(i), nr: i + 1, dodatek: i}, o));

  /* ---------- KOT ---------- głowa w (0,0), promień ok. 170 */
  function kot(id, o) {
    o = o || {};
    const uchoK = s => g(96 * s, -88, p(`${id}.ucho${s < 0 ? "L" : "P"}`, `<g ${L} stroke-width="7"><path d="M${-40 * s} 14C${-30 * s} -30 ${-2 * s} -84 ${22 * s} -100C${40 * s} -70 ${54 * s} -10 ${50 * s} 48Z" fill="url(#sz-rudy)"/><path d="M${-14 * s} 8C${-6 * s} -24 ${8 * s} -52 ${20 * s} -66C${30 * s} -40 ${36 * s} -6 ${34 * s} 26Z" fill="#ff8f8f" stroke-width="4"/></g>`));
    const okoK = (s, x) => g(x, -10, `<ellipse rx="40" ry="42" fill="#ffe45e" ${L} stroke-width="6"/><ellipse cx="-6" cy="-8" rx="26" ry="26" fill="#fff7b8" opacity=".6"/>` +
      p(id + ".zren" + s, `<ellipse rx="10" ry="32" fill="${INK}"/><circle cx="9" cy="-15" r="8" fill="#fff"/>`) +
      g(0, -45, p(id + ".pow" + s, `<path d="M-44 30C-46 -8 46 -8 44 30C40 94 -40 94 -44 30Z" fill="#f79a45"/><path d="M-41 44C-34 84 34 84 41 44" fill="none" ${L} stroke-width="7"/>`, 'style="transform:scaleY(.001)"')));
    const usta = {
      u: '<path d="M0 58Q-18 86 -46 74M0 58Q18 86 46 74" fill="none"/>',
      m: '<path d="M-34 66Q0 52 34 66Q38 118 0 122Q-38 118 -34 66Z" fill="#8d2b45"/><path d="M-26 66L-18 84L-10 63M26 66L18 84L10 63" fill="#fff" stroke-width="3.5"/><path d="M-20 108Q0 88 20 108Q12 121 0 121Q-12 121 -20 108Z" fill="#ff8a94" stroke="none"/>',
      c: '<path d="M-62 60Q0 104 62 60Q48 108 0 110Q-48 108 -62 60Z" fill="#fff"/><path d="M-40 73L-32 98M-14 82L-12 109M14 82L12 109M40 73L32 98" stroke-width="3.5"/>',
      o: '<ellipse cy="82" rx="16" ry="20" fill="#8d2b45"/>'
    };
    return g(o.x || 0, o.y || 0, `<g transform="scale(${(o.lustro ? -1 : 1) * (o.s || 1)} ${o.s || 1})">` + (o.tyl || "") +
      p(id + ".glowa", uchoK(-1) + uchoK(1) +
        `<path d="M-172 4C-174 -86 -98 -132 0 -132C98 -132 174 -86 172 4C170 92 96 134 0 134C-96 134 -170 92 -172 4Z" fill="url(#sz-rudy)" ${L} stroke-width="8"/>` +
        '<g fill="#b9512a"><path d="M-14 -131L14 -131L6 -74Q0 -66 -6 -74Z"/><path d="M-58 -124L-32 -130L-34 -84Q-41 -78 -46 -86Z"/><path d="M58 -124L32 -130L34 -84Q41 -78 46 -86Z"/><path d="M-171 -8L-122 6Q-116 14 -124 20L-171 26Z"/><path d="M171 -8L122 6Q116 14 124 20L171 26Z"/><path d="M-166 44L-126 44Q-118 52 -128 58L-154 68Z"/><path d="M166 44L126 44Q118 52 128 58L154 68Z"/></g>' +
        '<ellipse cx="-36" cy="62" rx="50" ry="38" fill="#fff0d6"/><ellipse cx="36" cy="62" rx="50" ry="38" fill="#fff0d6"/><ellipse cy="86" rx="46" ry="34" fill="#fff0d6"/>' +
        okoK("L", -70) + okoK("P", 70) +
        g(-70, -72, p(id + ".brewL", `<path d="M-34 6Q0 -14 34 4" fill="none" stroke="#7a2f1c" stroke-width="12" stroke-linecap="round"/>`)) + g(70, -72, p(id + ".brewP", `<path d="M-34 4Q0 -14 34 6" fill="none" stroke="#7a2f1c" stroke-width="12" stroke-linecap="round"/>`)) +
        p(id + ".wasy", `<path d="M-76 50L-206 30M-78 64L-212 70M-72 78L-196 108M76 50L206 30M78 64L212 70M72 78L196 108" ${L} stroke-width="4.5" fill="none"/>`) +
        ["u", "m", "c", "o"].map(k => `<g data-m="${id}.${k}" ${L} stroke-width="6"${k === (o.usta || "u") ? "" : ' style="opacity:0"'}>${usta[k]}</g>`).join("") +
        p(id + ".nos", `<path d="M-19 32Q0 24 19 32Q14 52 0 56Q-14 52 -19 32Z" fill="#ff6f86" ${L} stroke-width="5"/><ellipse cx="-5" cy="35" rx="6" ry="3" fill="#fff" opacity=".8"/>`) +
        (o.naGlowie || "")) + (o.przod || "") + "</g>");
  }
  // Łapa z przodu: zaokrąglona, z palcami; sama zakrywa koniec ramienia
  const lapa = (id, x, y, r) => g(x, y, p(id, `<path d="M-82 4C-88 -50 -48 -80 0 -80C48 -80 88 -50 82 4C78 46 42 58 0 58C-42 58 -78 46 -82 4Z" fill="#fff0d6" ${L} stroke-width="8"/><path d="M-28 14V54M28 14V54" fill="none" ${L} stroke-width="7"/>`), r);

  /* ---------- PRZEDMIOTY ---------- środek w (0,0) */
  const R = {
    // latarka świeci w prawo
    latarka: id => p(id + ".snop", '<path d="M56 -26L520 -170V170L56 26Z" fill="url(#sz-snop)"/>') +
      `<g ${L} stroke-width="6"><rect x="-74" y="-19" width="92" height="38" rx="12" fill="url(#sz-metal)"/><path d="M14 -20L40 -36H60V36H40L14 20Z" fill="#ffb547"/><rect x="54" y="-38" width="14" height="76" rx="6" fill="#fff6cf"/><rect x="-42" y="-27" width="26" height="12" rx="5" fill="#ff5a4d"/></g><path d="M-66 -8H8" stroke="#fff" opacity=".7" stroke-width="5" stroke-linecap="round"/>`,
    kask: id => `<g ${L} stroke-width="6"><path d="M-94 26C-96 -62 -46 -94 0 -94C46 -94 96 -62 94 26Z" fill="url(#sz-kask)"/><path d="M-20 -94Q0 -108 20 -94L18 24H-18Z" fill="#fff2ab"/><path d="M-116 20Q0 -4 116 20Q120 44 96 42Q0 20 -96 42Q-120 44 -116 20Z" fill="#ffd75a"/></g><path d="M-70 -20C-66 -50 -50 -66 -34 -74" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".75"/>` +
      p(id + ".pekniecie", `<path d="M36 -88L20 -52L44 -36L26 -4L48 12L40 30" fill="none" ${L} stroke-width="8"/><path d="M44 -36L66 -26M26 -4L6 4" ${L} stroke-width="6" fill="none"/>`),
    glowicaKlucza: () => `<g ${L} stroke-width="7"><path d="M-22 96L-20 34C-52 22 -62 -10 -46 -40L-16 -18L18 -18L46 -40C62 -8 52 24 20 36L22 96Z" fill="url(#sz-metal)"/></g><path d="M-8 88V34" stroke="#fff" opacity=".65" stroke-width="6" stroke-linecap="round"/>`,
    trzonekKlucza: () => `<g ${L} stroke-width="7"><path d="M-22 0L22 0L20 96C34 116 18 140 0 140C-18 140 -34 116 -20 96Z" fill="url(#sz-metal)"/><circle cy="116" r="9" fill="#16273f"/></g><path d="M-8 8V90" stroke="#fff" opacity=".65" stroke-width="6" stroke-linecap="round"/>`,
    sruba: () => `<g ${L} stroke-width="7"><circle r="66" fill="#355b6c"/><path d="M-40 -23L0 -46L40 -23V23L0 46L-40 23Z" fill="url(#sz-mosiadz)"/></g><circle r="14" fill="#935a35" opacity=".6"/>`,
    mlotek: () => `<g ${L} stroke-width="6"><rect x="-9" y="-104" width="18" height="122" rx="7" fill="url(#sz-drewno)"/><path d="M-46 -134H34L52 -122V-104L34 -92H-46Z" fill="url(#sz-metal)"/></g><path d="M-38 -126H26" stroke="#fff" opacity=".7" stroke-width="5" stroke-linecap="round"/>`,
    petarda: id => `<g ${L} stroke-width="6"><path d="M4 -66C-8 -92 26 -94 14 -120" fill="none" stroke="#e8d2a8" stroke-width="7"/><rect x="-28" y="-68" width="56" height="116" rx="10" fill="url(#sz-czerwien)"/><path d="M-28 -44H28M-28 26H28" stroke="#ffd35a" stroke-width="10"/><path d="M8 -28L-13 0H1L-7 22L16 -8H2Z" fill="#ffe371" stroke-width="3"/></g>` +
      g(14, -120, p(id + ".iskra", '<circle r="34" fill="url(#sz-cieplo)"/><path d="M0 -24L6 -7L24 -8L9 3L16 20L0 9L-16 20L-9 3L-24 -8L-6 -7Z" fill="#fff3a0" stroke="#ff8a2b" stroke-width="4" stroke-linejoin="round"/>')),
    // ser: klin 3/4, wysokość ok. 200
    ser: () => `<g ${L} stroke-width="8"><path d="M-150 -14L16 -96L158 -26V92L-6 122L-150 78Z" fill="url(#sz-serbok)"/><path d="M-150 -14L-6 24V122L-150 78Z" fill="#ffc22e"/><path d="M-6 24L158 -26V92L-6 122Z" fill="url(#sz-serbok)"/><path d="M-150 -14L16 -96L158 -26L-6 24Z" fill="url(#sz-ser)"/></g><g fill="#c9780f"><ellipse cx="52" cy="62" rx="21" ry="26"/><ellipse cx="118" cy="28" rx="13" ry="18"/><ellipse cx="110" cy="76" rx="9" ry="11"/><ellipse cx="-104" cy="34" rx="15" ry="19"/><ellipse cx="-58" cy="74" rx="11" ry="13"/><ellipse cx="-44" cy="34" rx="8" ry="10"/></g><g fill="#eab325"><ellipse cx="8" cy="-52" rx="27" ry="12"/><ellipse cx="66" cy="-24" rx="17" ry="8"/><ellipse cx="-50" cy="-18" rx="16" ry="7"/></g><path d="M-138 -10L-8 24" stroke="#fffbd0" stroke-width="6" stroke-linecap="round"/>`,
    skarpeta: id => p(id + ".skarpeta", `<g ${L} stroke-width="8"><path d="M-46 0H54V104C54 176 6 186 -42 186H-98C-150 176 -148 112 -102 104L-46 96Z" fill="#8fb84a"/><path d="M-100 104Q-74 140 -98 186Q-150 176 -148 138Q-140 108 -100 104Z" fill="#e2606a"/><path d="M-46 0H54V34H-46Z" fill="#f6dc79"/><circle cx="8" cy="116" r="15" fill="#2c4a35"/><path d="M-46 60H54" stroke="#f6dc79" stroke-width="13"/></g><path d="M-30 8V96" stroke="#fff" opacity=".3" stroke-width="8" stroke-linecap="round"/>`),
    // lodówka: podstawa w (0,0), wysokość 420, drzwi z zawiasem po prawej
    lodowka: (id, litera, wSrodku) => `<ellipse cy="6" rx="190" ry="24" fill="url(#sz-cien)"/><g ${L} stroke-width="8"><path d="M-118 -400H140V-6H-118Z" fill="#7da3b8"/><rect x="-136" y="-412" width="250" height="406" rx="30" fill="url(#sz-lodowka)"/></g><rect x="-112" y="-388" width="202" height="358" rx="16" fill="url(#sz-wnetrze)"/>` +
      p(id + ".blask", '<rect x="-112" y="-388" width="202" height="358" rx="16" fill="#fff0b0"/>', 'style="opacity:0"') +
      `<path d="M-112 -262H90M-112 -120H90" stroke="#6f93ab" stroke-width="8"/>` + (wSrodku || "") +
      g(116, -210, p(id + ".drzwi", `<g ${L} stroke-width="8"><rect x="-252" y="-202" width="250" height="406" rx="30" fill="url(#sz-lodowka)"/><path d="M-250 -78H-4" fill="none"/><path d="M-216 -150V-108M-216 -46V60" stroke="#54698a" stroke-width="15"/></g><path d="M-236 -170Q-234 -188 -214 -188H-60" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".9"/><circle cx="-112" cy="42" r="52" fill="${INK}"/><circle cx="-112" cy="42" r="45" fill="#ffd45c"/><text x="-112" y="69" text-anchor="middle" font-family="Big Shoulders Display,Arial Narrow,Impact,sans-serif" font-weight="900" font-size="78" fill="${INK}">${litera}</text>`)),
    kolo: id => p(id, `<circle r="37" fill="#24344f" ${L} stroke-width="7"/><circle r="22" fill="url(#sz-metal)"/><path d="M0 -21V21M-21 0H21" stroke="#24344f" stroke-width="6"/><circle r="7" fill="#ffd45c"/>`),
    // wózek kopalniany: koła na wysokości y=0, środek x=0
    wozek: (id, przed) => '<ellipse cy="36" rx="200" ry="20" fill="url(#sz-cien)"/>' + p(id + ".pudlo", (przed || "") + `<g ${L} stroke-width="8"><path d="M-166 -140H166L134 -26H-134Z" fill="url(#sz-drewno)"/><path d="M-154 -98H154M-144 -62H144" stroke="#7b3f23" stroke-width="6"/><path d="M-92 -136L-76 -30M92 -136L76 -30" stroke="#54698a" stroke-width="18"/><path d="M-92 -136L-76 -30M92 -136L76 -30" stroke="#a9bfd4" stroke-width="9"/><rect x="-182" y="-158" width="364" height="28" rx="12" fill="url(#sz-metal)"/></g><path d="M-164 -150H150" stroke="#fff" opacity=".75" stroke-width="5" stroke-linecap="round"/>`) + g(-88, 0, R.kolo(id + ".k1")) + g(88, 0, R.kolo(id + ".k2")),
    zawor: id => p(id + ".kolo", `<circle r="122" fill="none" ${L} stroke-width="52"/><path d="M-118 0H118M0 -118V118" ${L} stroke-width="38"/><circle r="122" fill="none" stroke="url(#sz-czerwien)" stroke-width="37"/><path d="M-112 0H112M0 -112V112" stroke="#d5433a" stroke-width="24"/><path d="M-104 -66A124 124 0 0 1 66 -104" fill="none" stroke="#ffc2ae" stroke-width="8" stroke-linecap="round"/><circle r="36" fill="url(#sz-mosiadz)" ${L} stroke-width="7"/><circle cy="-122" r="12" fill="#fff4cc" ${L} stroke-width="5"/>`),
    gwiazda: (r, f) => `<path d="M0 ${-r}L${r * .26} ${-r * .26}L${r} 0L${r * .26} ${r * .26}L0 ${r}L${-r * .26} ${r * .26}L${-r} 0L${-r * .26} ${-r * .26}Z" fill="${f || "#fff6c8"}"/>`,
    // odcinek rury widziany z boku, od x=0 do x=dl
    rura: (dl, woda) => `<rect y="-62" width="${dl}" height="124" fill="url(#sz-rura)" ${L} stroke-width="8"/><rect y="-28" width="${dl}" height="56" fill="#143846"/>` + (woda || "") + `<rect y="-28" width="${dl}" height="56" fill="none" ${L} stroke-width="5"/><path d="M10 -46H${dl - 10}" stroke="#eafff8" opacity=".75" stroke-width="7" stroke-linecap="round"/>`,
    kolnierz: () => `<rect x="-20" y="-78" width="40" height="156" rx="10" fill="url(#sz-mosiadz)" ${L} stroke-width="7"/><path d="M-8 -64V64" stroke="#fff6d2" opacity=".7" stroke-width="5" stroke-linecap="round"/><g fill="#7a4a2c"><circle cy="-56" r="7"/><circle cy="56" r="7"/></g>`
  };

  /* Miniatura: dwa szczury, ser, rury i kot patrzący z ciemności. Czytelna też w małym rozmiarze. */
  function miniatura() {
    return `<svg viewBox="0 0 400 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<g transform="translate(200 118) scale(.62)">${kot("mk", {usta: "c"})}</g>
<rect x="-20" y="196" width="440" height="60" fill="#0b2530" opacity=".55"/>
<g transform="translate(-16 226) scale(.62)">${R.rura(700)}</g><g transform="translate(40 226) scale(.62)">${R.kolnierz()}</g><g transform="translate(360 226) scale(.62)">${R.kolnierz()}</g>
<g transform="translate(112 414) scale(.6)">${gracz("m1", 0, {nr: 0, rP: [-108, -20], dodatek: 0})}</g>
<g transform="translate(296 416) scale(.6)">${gracz("m2", 3, {nr: 0, rL: [108, 20], dodatek: 3, usta: "c", f: "hsl(150 34% 62%)", k: "#ffd45c"})}</g>
<g transform="translate(204 300) scale(.56)">${R.ser()}</g></svg>`;
  }
  // Głowa i ramiona: mała ikona gry
  const ikona = () => `<svg viewBox="-160 -420 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${szczur("ikona", {f: futro(0), usta: "u"})}</svg>`;
  // Mały portret (telefon: karta roli)
  const portret = (i, agent) => `<svg viewBox="-190 -430 380 440" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${gracz("pr" + i, i, {usta: agent ? "c" : "u", dodatek: agent ? null : i, naGlowie: agent ? maska() : ""})}</svg>`;
  function maska() {
    return `<g ${L} stroke-width="6"><path d="M-104 -132L-96 -232L-34 -172Z" fill="url(#sz-rudy)"/><path d="M104 -132L96 -232L34 -172Z" fill="url(#sz-rudy)"/><path d="M-88 -152L-84 -204L-52 -172ZM88 -152L84 -204L52 -172Z" fill="#ff8f8f" stroke-width="4"/><path fill-rule="evenodd" d="M-98 -118C-60 -144 60 -144 98 -118C96 -76 66 -58 40 -62Q14 -68 0 -80Q-14 -68 -40 -62C-66 -58 -96 -76 -98 -118ZM-64 -92C-60 -112 -24 -110 -18 -90C-26 -74 -56 -74 -64 -92ZM64 -92C60 -112 24 -110 18 -90C26 -74 56 -74 64 -92Z" fill="#2b2145"/></g><path d="M-84 -120Q-40 -136 0 -132" stroke="#7d6bb8" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  }
  window.SZCZURY_POSTACIE = {INK, L, g, p, hue, kolor, futro, defs, szczur, gracz, kot, lapa, R, miniatura, ikona, portret, maska};
})();
