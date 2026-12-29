/* Szczury w kanale: rysowanie plansz obu trybów. TV i telefon używają tych samych funkcji.
   Pole ma 100 jednostek. Wszystkie rury jednego stanu tworzą wspólne ścieżki warstw (kontur, korpus,
   światło, woda), więc na łączeniach nie ma szczelin ani podwójnych końców. */
(function () {
  "use strict";
  const Z = window.SZCZURY, P = window.SZCZURY_POSTACIE, F = window.SZCZURY_FILM, {INK, L, g, p, R} = P;
  const KON = [[0, -50], [50, 0], [0, 50], [-50, 0]], CZYNNE = ["#1d4954", "#3c8485", "#76c3b8", "#c9f4e6"], MARTWE = ["#262f42", "#414d63", "#5d6a80", "#8490a3"];
  const SZER = [40, 32, 18, 5];
  const xy = q => [Z.X(q) * 100, Z.Y(q) * 100];
  const ramiona = m => [0, 1, 2, 3].filter(j => m & (1 << j));

  // Ścieżka rury na polu. Kolanko to łuk, ślepa rura kończy się przed środkiem.
  function rysPole(q, m, wejscie) {
    const [x, y] = xy(q), a = ramiona(m), pt = j => `${x + KON[j][0]} ${y + KON[j][1]}`;
    if (m & 16) return a.map(j => `M${pt(j)}L${x + KON[j][0] * .34} ${y + KON[j][1] * .34}`).join("");
    if (a.length === 2 && a[1] - a[0] !== 2) { const [i, k] = wejscie === a[1] ? [a[1], a[0]] : a; return `M${pt(i)}Q${x} ${y} ${pt(k)}`; }
    return a.map(j => j === wejscie ? `M${pt(j)}L${x} ${y}` : `M${x} ${y}L${pt(j)}`).join("");
  }
  const warstwy = (d, kol, extra) => !d ? "" : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="50"${extra || ""}/>` + SZER.map((w, i) => `<path d="${d}" fill="none" stroke="${kol[i]}" stroke-width="${w}"${i === 3 ? ' opacity=".55"' : ""}/>`).join("");
  const kolnierz = (x, y, pion, zywy) => `<g transform="translate(${x} ${y})${pion ? " rotate(90)" : ""}"><rect x="-7" y="-28" width="14" height="56" rx="4" fill="${zywy ? "url(#sz-mosiadz)" : "#6b7385"}" stroke="${INK}" stroke-width="4"/><path d="M-2 -20V20" stroke="#fff" opacity=".5" stroke-width="2.5" stroke-linecap="round"/></g>`;
  const otwarty = (x, y, j, zywy) => `<g transform="translate(${x + KON[j][0] * .9} ${y + KON[j][1] * .9}) rotate(${[270, 0, 90, 180][j]})"><rect x="-9" y="-28" width="14" height="56" rx="5" fill="${zywy ? "url(#sz-mosiadz)" : "#6b7385"}" stroke="${INK}" stroke-width="4"/><path d="M5 -15V15" stroke="#0a1a22" stroke-width="5" stroke-linecap="round"/></g>`;
  // Zaślepka: gruba czerwona tarcza w środku pola
  const korek = (x, y, zywy) => `<g transform="translate(${x} ${y})"><circle r="21" fill="${zywy ? "url(#sz-czerwien)" : "#6d4a55"}" stroke="${INK}" stroke-width="5"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#fff3e6" stroke-width="6.5" stroke-linecap="round"/></g>`;

  // Baza: szczurza nora z pompą
  function baza(x, y) {
    return `<g transform="translate(${x} ${y})"><circle r="41" fill="#2b2145" stroke="${INK}" stroke-width="5"/><circle r="41" fill="none" stroke="#ffb547" stroke-width="5" stroke-dasharray="9 8.17"/><g transform="translate(0 46) scale(.2)">${mini("bz", "hsl(210 34% 66%)")}</g></g>`;
  }
  const mini = (id, f) => P.szczur(id, {f, k: "#ffb547", dodatek: null});
  function lodowka(n, o, id) {
    const [x, y] = xy(Z.LODOWKI[n]), st = o.open.includes(n) ? (o.ser === n ? "ser" : "pusta") : "";
    let s = `<g transform="translate(${x} ${y + 45}) scale(.215)">`;
    if (!st) s += R.lodowka("fr" + n + id, Z.LITERY[n]);
    else s += `<g ${L} stroke-width="9"><rect x="-136" y="-412" width="250" height="406" rx="30" fill="url(#sz-lodowka)"/></g><rect x="-112" y="-388" width="202" height="358" rx="16" fill="${st === "ser" ? "#ffe27a" : "url(#sz-wnetrze)"}"/><path d="M118 -400L196 -372V22L118 -10Z" fill="#8fb6c8" ${L} stroke-width="9"/>` + (st === "ser" ? `<g transform="translate(-10 -190) scale(.72)">${R.ser()}</g>` : `<g transform="translate(0 -330) scale(1)">${R.skarpeta("sk" + n + id)}</g>`);
    return s + "</g>";
  }
  function granice(o) {
    let x0 = 0, x1 = 8, y0 = 0, y1 = 4;
    for (const q in o.board) { const x = Z.X(+q), y = Z.Y(+q); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    (o.cele || []).forEach(q => { const x = Z.X(q), y = Z.Y(q); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    return {x: x0 * 100 - 62, y: y0 * 100 - 62, w: (x1 - x0) * 100 + 124, h: (y1 - y0) * 100 + 124, x0, x1, y0, y1};
  }
  /* o: {board, open:[], ser, cele:[pola dozwolone], wybor:{p,m}, nowa: pole pokazywane osobno, cel: podświetlone pole} */
  function klasyczna(o, id) {
    id = id || "";
    const b = o.board, s = Z.siec(b), G = granice(o), jest = q => b[q] !== undefined, odl = {[Z.BAZA]: 0}, kol = [Z.BAZA];
    for (const q of kol) for (let j = 0; j < 4; j++) { const r = Z.obok(q, j); if (s.has(r) && s.has(q) && odl[r] === undefined && (b[q] & Z.bit(j)) && (b[r] & Z.naprzeciw(j))) { odl[r] = odl[q] + 1; kol.push(r); } }
    let pola = "", zywe = "", martwe = "", woda = "", zl = "", konce = "", korki = "", nowa = "";
    for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) {
      const q = Z.pole(x, y), zlote = Z.ZLOTE.includes(q);
      if (Z.LODOWKI.includes(q)) continue;
      pola += `<rect x="${x * 100 - 46}" y="${y * 100 - 46}" width="92" height="92" rx="15" fill="${zlote ? "#6b4d12" : "#fff"}" fill-opacity="${zlote ? .8 : .035}" stroke="${zlote ? "#ffcf45" : "#8fb0c9"}" stroke-opacity="${zlote ? 1 : .2}" stroke-width="${zlote ? 5 : 2.5}"/>`;
      if (zlote && !jest(q)) pola += `<g transform="translate(${x * 100} ${y * 100})"><g transform="translate(0 -9) scale(.17)">${R.ser()}</g><text y="34" text-anchor="middle" font-family="Big Shoulders Display,Arial Narrow,Impact,sans-serif" font-weight="900" font-size="28" fill="#ffe08a">+1</text></g>`;
    }
    for (const k in b) {
      const q = +k, m = b[k], [x, y] = xy(q), ak = s.has(q);
      if (Z.LODOWKI.includes(q)) {
        // Otwarta lodówka jest skrzyżowaniem, więc rury dochodzą do jej ścianek.
        const d = ramiona(m).map(j => `M${x + KON[j][0]} ${y + KON[j][1]}L${x} ${y}`).join(""); zywe += d; continue;
      }
      if (q === o.nowa) { nowa = `<g data-p="nowa${id}"><g data-p="nowaw${id}">${rura(m, x, y, !!(m & 16) || ak)}</g></g>`; }
      else {
        // Ślepa rura jest zamknięta w środku: świeci, gdy styka się z czynną siecią.
        const zyw = ak || (m & 16) && ramiona(m).some(j => { const r = Z.obok(q, j); return s.has(r) && (b[r] & Z.naprzeciw(j)); });
        const we = ramiona(m).find(j => odl[Z.obok(q, j)] === odl[q] - 1);
        const d = rysPole(q, m, we);
        if (zyw) zywe += d; else martwe += d;
        if (ak) woda += d;
        if (m & 16) korki += korek(x, y, zyw);
        ramiona(m).forEach(j => { if (!jest(Z.obok(q, j)) && !(Z.LODOWKI.includes(Z.obok(q, j)))) konce += otwarty(x, y, j, zyw); });
      }
      [1, 2].forEach(j => { const r = Z.obok(q, j); if ((m & Z.bit(j)) && jest(r) && (b[r] & Z.naprzeciw(j)) && q !== o.nowa && r !== o.nowa) zl += kolnierz(x + KON[j][0], y + KON[j][1], j === 2, s.has(q) || s.has(r)); });
    }
    const cele = (o.cele || []).map(q => { const [x, y] = xy(q); return `<g class="sz-cel${o.wybor && o.wybor.p === q ? " on" : ""}" data-pole="${q}"><rect x="${x - 46}" y="${y - 46}" width="92" height="92" rx="16"/>${b[q] === undefined && !Z.LODOWKI.includes(q) ? `<path d="M${x - 13} ${y}H${x + 13}M${x} ${y - 13}V${y + 13}"/>` : ""}</g>`; }).join("");
    const wyb = o.wybor && o.wybor.m ? `<g class="sz-podglad">${rura(o.wybor.m, ...xy(o.wybor.p), true)}</g>` : "";
    return {vb: [G.x, G.y, G.w, G.h], svg: `<g>${pola}</g>${warstwy(martwe, MARTWE)}${warstwy(zywe, CZYNNE)}<path class="sz-prad" d="${woda}" fill="none" stroke="#b9fff0" stroke-width="7" stroke-linecap="round" stroke-dasharray="7 18"/>${konce}${zl}${korki}${baza(...xy(Z.BAZA))}${[0, 1, 2].map(n => lodowka(n, o, id)).join("")}${nowa}${wyb}${cele}${o.cel != null ? celownik(...xy(o.cel)) : ""}`};
  }
  const celownik = (x, y) => `<g class="sz-celownik" transform="translate(${x} ${y})"><path d="M-50 -30V-50H-30M50 -30V-50H30M-50 30V50H-30M50 30V50H30"/></g>`;
  // Pojedyncza rura w punkcie (karta w ręce, podgląd, animacja dokładania)
  function rura(m, x, y, zywa) {
    const q = Z.BAZA, [bx, by] = xy(q), d = rysPole(q, m), a = ramiona(m);
    return `<g transform="translate(${(x || 0) - bx} ${(y || 0) - by})">${warstwy(d, zywa === false ? MARTWE : CZYNNE)}${a.map(j => otwarty(bx, by, j, zywa !== false)).join("")}${m & 16 ? korek(bx, by, zywa !== false) : ""}</g>`;
  }

  /* ---------- CHAOS ---------- */
  // Położenie na trasie dla ułamkowego pola u; między 2 i 3 jest rozwidlenie.
  function punkt(u, side) {
    if (u <= 2 || !side) return [u * 100, 0, 0];
    const Y = side === 1 ? -150 : 150;
    if (u >= 3) return [u * 100, Y, 0];
    const t = u - 2, a = 1 - t, x = a * a * a * 200 + 3 * a * a * t * 262 + 3 * a * t * t * 238 + t * t * t * 300, y = (3 * a * t * t + t * t * t) * Y;
    return [x, y, 0];
  }
  const odn = side => `M200 0C262 0 238 ${side === 1 ? -150 : 150} 300 ${side === 1 ? -150 : 150}`;
  function wozek(id, ser) { return `<g data-p="woz${id}"><g transform="translate(0 -31) scale(.27)">${R.wozek("wz" + id, (ser ? `<g transform="translate(0 -176) scale(.95)">${R.ser()}</g>` : `<g transform="translate(0 -66)">${P.szczur("wsz" + id, {f: "hsl(210 34% 66%)", k: "#ffb547", s: .84})}</g>`))}</g></g>`; }
  /* o: {D, x, s, bu:{1,-1}, de, fl, got, wr, gold?, cel} */
  function chaos(o, id) {
    id = id || "";
    const D = o.D, zyw = "M0 0H200" + [1, -1].map(d => odn(d) + `H${o.bu[d] * 100}`).join(""), slepe = [1, -1].map(d => o.bu[d] < D ? `M${o.bu[d] * 100} ${-150 * d}H${D * 100}` : "").join("");
    let pola = "", kol = "", lod = "";
    for (const d of [1, -1]) {
      const y = -150 * d, st = o.wr === d ? "pusta" : o.serW === d ? "ser" : "";
      for (let i = 3; i <= D; i++) {
        if (i > o.bu[d]) pola += `<rect x="${i * 100 - 44}" y="${y - 27}" width="88" height="54" rx="14" fill="#fff" fill-opacity=".04" stroke="#8fb0c9" stroke-opacity=".45" stroke-width="4" stroke-dasharray="11 9"/>`;
        else kol += kolnierz(i * 100 - (i === 3 ? 0 : 50), y, false, true);
      }
      if (o.bu[d] < D) kol += otwarty(o.bu[d] * 100 - 38, y, 1, true);
      lod += `<g transform="translate(${D * 100 + 84} ${y + 58}) scale(.3)" opacity="${o.wr === d ? .55 : 1}">` + (!st ? R.lodowka("ch" + d + id, d === 1 ? "A" : "B") : `<g ${L} stroke-width="9"><rect x="-136" y="-412" width="250" height="406" rx="30" fill="url(#sz-lodowka)"/></g><rect x="-112" y="-388" width="202" height="358" rx="16" fill="${st === "ser" ? "#ffe27a" : "url(#sz-wnetrze)"}"/><path d="M118 -400L196 -372V22L118 -10Z" fill="#8fb6c8" ${L} stroke-width="9"/>` + (st === "pusta" ? `<g transform="translate(0 -330)">${R.skarpeta("csk" + d + id)}</g>` : "")) + "</g>";
      if (o.de === d && !o.got) lod += `<g class="sz-celownik" transform="translate(${D * 100 + 82} ${y - 5}) scale(1.35 1.5)"><path d="M-50 -30V-50H-30M50 -30V-50H30M-50 30V50H-30M50 30V50H30"/></g>`;
    }
    for (let i = 1; i <= 2; i++) kol += kolnierz(i * 100 - 50, 0, false, true);
    const nry = [1, 2].map(i => [i, 0]).concat(...[1, -1].map(d => Array.from({length: D - 2}, (_, i) => [i + 3, -150 * d]))).map(([i, y]) => `<text x="${i * 100}" y="${y + 52}" text-anchor="middle" font-family="Big Shoulders Display,Arial Narrow,Impact,sans-serif" font-weight="800" font-size="25" fill="#9fb4c9">${i}</text>`).join("");
    const pr = o.fl === 1 ? "" : " wstecz", strz = (x, y) => `<path d="M${x - 9} ${y - 11}L${x + 7} ${y}L${x - 9} ${y + 11}"${o.fl === 1 ? "" : ` transform="rotate(180 ${x} ${y})"`}/>`;
    const strzalki = strz(100, 0) + [1, -1].map(d => { let s = ""; for (let i = 3; i <= o.bu[d]; i++) s += strz(i * 100 + (i === o.bu[d] ? -14 : 0), -150 * d); return s; }).join("");
    const [wx, wy] = punkt(o.x, o.s);
    return {vb: [-92, -300, D * 100 + 260, 530], svg: `${pola}${slepe ? `<path d="${slepe}" stroke="#8fb0c9" stroke-opacity=".25" stroke-width="5" stroke-dasharray="4 14" fill="none"/>` : ""}${warstwy(zyw, CZYNNE)}<path class="sz-prad${pr}" d="${zyw}" fill="none" stroke="#b9fff0" stroke-width="7" stroke-linecap="round" stroke-dasharray="7 18"/>${kol}<g fill="none" stroke="#fff7d6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${strzalki}</g>${nry}` +
      `<g transform="translate(0 0)"><circle r="58" fill="#2b2145" stroke="${INK}" stroke-width="6"/><circle r="58" fill="none" stroke="#ffb547" stroke-width="6" stroke-dasharray="12 10.78"/><path d="M-30 6L0 -26L30 6V32H-30Z" fill="#ffd45c" ${L} stroke-width="5"/><path d="M-10 32V12a10 10 0 0 1 20 0V32Z" fill="${INK}"/></g>${lod}${o.duch ? `<g opacity=".5" transform="translate(${punkt(...o.duch).slice(0, 2).join(" ")})">${wozek("d" + id, o.got)}</g>` : ""}<g data-p="jazda${id}" transform="translate(${wx} ${wy})">${wozek(id, o.got)}</g>`};
  }
  window.SZCZURY_PLANSZA = {klasyczna, chaos, rura, punkt, xy, granice, kolnierz};
})();
