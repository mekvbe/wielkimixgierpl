/* Odsetek wygranych ekipy liczony silnikiem gry, do zestawienia z Balans.cjs.
   node tools/szczury/porownaj.cjs C|H [gier na skład] [alt]
   Boty są te same co w symulatorze. Ruch, którego gra nie dopuszcza, zamieniamy jak w meczu na jazdę. */
const Z = require("../../szczury/silnik.js"), tryb = process.argv[2] === "H" ? "H" : "C", G = +process.argv[3] || 3000, alt = process.argv.includes("alt");
for (let n = Z.MIN; n <= Z.MAX; n++) {
  let w = 0, tur = 0, zam = 0;
  for (let i = 0; i < G; i++) {
    if (tryb === "C") { const z = Z.nowaKlasyczna({n, starter: i % n, los: Math.random}); while (!z.done) { Z.ruchKlasyczny(z, Z.botKlasyczny(z, Math.random, alt ? 4 : 3)); tur++; } w += z.win ? 1 : 0; continue; }
    const g = Z.nowyChaos({n});
    while (!g.done) {
      const v = Z.botChaosu(JSON.parse(JSON.stringify(g)), Math.random, alt), k = Z.kolej(g), wolno = Z.wybory(g, g.used[k], g.watched.includes(k), v.d);
      if (!wolno.includes(v.id)) { v.id = wolno.includes("drive") ? "drive" : wolno[0]; zam++; }
      if (v.mark != null && !Z.doPilnowania(g, k, g.used[k]).includes(v.mark)) v.mark = null;
      Z.turaChaosu(g, v); tur++;
    }
    w += g.win ? 1 : 0;
  }
  console.log(`${tryb} ${n}: ${(100 * w / G).toFixed(1)}% wygranych ekipy, średnio ${(tur / G).toFixed(1)} tur${tryb === "H" ? `, zamienione ruchy ${(100 * zam / tur).toFixed(1)}%` : ""}`);
}
