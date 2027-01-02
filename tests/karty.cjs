// node tests/karty.cjs. Pełna gra w Karty bez cenzury z botami, bez sieci i bez Firebase.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = p => fs.readFileSync(p, "utf8");

// Talia: najwyżej dwie luki, bez powtórek, dość kart na 12 rąk po 10.
const deck = JSON.parse(read("gz/karty.json"));
const gaps = s => s.split("___").length - 1;
for (const s of [...deck.czarne, ...deck.czarneLagodne]) assert.ok(gaps(s) <= 2 && s.length <= 140, s);
for (const s of [...deck.biale, ...deck.bialeLagodne]) assert.ok(!gaps(s) && s.length <= 80, s);
for (const k of ["czarne", "biale", "czarneLagodne", "bialeLagodne"]) assert.equal(new Set(deck[k].map(x => x.toLowerCase())).size, deck[k].length, "powtórki: " + k);
assert.ok(deck.biale.length >= 200 && deck.czarne.length >= 50 && deck.czarne.some(x => gaps(x) === 2));
assert.ok(deck.bialeLagodne.length >= 200 && deck.czarneLagodne.length >= 50 && deck.czarneLagodne.some(x => gaps(x) === 2));
// Talia z cenzurą: bez wulgaryzmów, seksu, alkoholu i narkotyków.
const BRZYDKIE = /kurw|jeb|pierd|chuj|cip[aąeęy]|fiut|kutas|dup[aąęyi]|cyck|suty?k|sra[ćjł]|sracz|gówn|rzyg|szcza|kib[el]l|ruch[au]j|seks|sex|orgazm|orgi|erekcj|wzwód|porno|nudes|dildo|wibrator|kondom|masturb|łechtacz|penis|jądr|string|striptiz|burdel|nago|goł[aąey]|wódk|bimber|bimbr|piw[oaku]|promil|flaszk|drink|wina?\b|pijan|kac[ae]?\b|zioło|dopalacz|narkot|viagr/i;
for (const s of [...deck.czarneLagodne, ...deck.bialeLagodne]) assert.ok(!BRZYDKIE.test(s), "za ostre do talii z cenzurą: " + s);
assert.ok(deck.biale.filter(s => BRZYDKIE.test(s)).length > 80);

let time = 1700000000000;
const timers = [], storage = new Map(), noop = () => {};
const element = new Proxy(noop, {get: (_, key) => key === "then" ? undefined : element, apply: () => element});
const schedule = (fn, ms = 0, repeat = false) => {
  const t = {fn, ms: Math.max(ms, 1), at: time + Math.max(ms, 1), repeat};
  timers.push(t); return t;
};
const localStorage = {getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k)};
storage.set("wmg.phone", JSON.stringify({code: "MIX1", role: "player", joined: true, name: "Ala", ja: time}));
const ctx = vm.createContext({
  console, TextEncoder, TextDecoder, URL, URLSearchParams, crypto, queueMicrotask,
  Date: class extends Date { static now() { return time; } },
  navigator: {}, localStorage, sessionStorage: localStorage, document: element,
  location: {pathname: "/Ala", hash: "#graj", search: "", reload() { throw Error("unexpected reload"); }},
  BroadcastChannel: class { postMessage() {} close() {} },
  addEventListener: noop, requestAnimationFrame: noop,
  fetch: async url => url === "gz/karty.json" ? {ok: true, json: async () => deck} : {ok: false},
  setInterval: (fn, n) => schedule(fn, n, true), setTimeout: schedule,
  clearTimeout: t => { if (t) t.at = Infinity; }, clearInterval: t => { if (t) t.at = Infinity; },
  performance: {now: () => time}, matchMedia: () => ({matches: false})
});
ctx.window = ctx;
const html = read("index.html").split("<script>").pop().split("</script>")[0];
assert.ok(html.includes("\n  route();"));
vm.runInContext(html
  .replace("var TEST = false;", "var TEST = true;")
  .replace("\n  route();", `
    renderHost=renderPhone=renderChips=wakeWant=paintLive=()=>{};
    window.gz={act:gzAct, key:gzKey, board:gzBoard, priv:gzPriv, gaps:gzGaps, id:gzId, deck:()=>GZC, deal:gzDeal, payload:gzPayload, spin:gzSpin, live:gzLive, tick:gzTick, bots:addBots,
      begin(){ _S.app="gz"; gzStart(); }, engine:()=>becomeEngine()};
    route();`), ctx, {filename: "index.js"});
async function advance(ms, each) {
  const end = time + ms;
  while (time < end) {
    await new Promise(setImmediate);
    time += 50;
    for (const t of timers) if (t.at <= time) { t.at = t.repeat ? time + t.ms : Infinity; t.fn(); }
    if (each && each()) return true;
  }
  return false;
}

(async () => {
  await advance(300);
  if (!ctx.__wmg.engine()) ctx.gz.engine();
  await advance(300);
  const S = () => ctx.__wmg.S(), g = () => JSON.parse(JSON.stringify(ctx.__wmg.payload().g)), G = ctx.gz;
  G.bots(11);
  assert.equal(S().roster.length, 12);
  assert.equal(G.deck().biale.length, deck.biale.length, "nie wczytano talii z pliku");

  // Rozgrywka do 3 punktów. Ala (0) to telefon, reszta to boty.
  async function play(opts) {
    Object.assign(S().cfg.gz, {goal: 3, rt: 60, all: false, rando: false, swap: true}, opts);
    G.begin();
    const seen = new Set(), judges = []; let biggest = 0, lastKey = "", swapped = false, two = false;
    const done = await advance(60 * 60 * 1000, () => {
      const z = S().gz;
      if (z.phase === "final") return true;
      const p = g(), raw = JSON.stringify(p), hands = Object.values(z.hands);
      biggest = Math.max(biggest, ctx.__wmg.bytes()); seen.add(z.phase);
      if (z.phase === "round" || z.phase === "play") {
        assert.ok(hands.length === 12 && hands.every(h => h.length === 10), "ręka nie ma 10 kart");
        assert.equal(new Set(hands.flat()).size, 120, "ta sama karta na dwóch rękach");
        for (const c of hands.flat()) assert.ok(!raw.includes(JSON.stringify(c)), "wspólny stan zdradza rękę");
      }
      if (z.phase === "play") for (const k of ["cur", "ans", "win"]) assert.equal(p[k], undefined);
      if (z.phase === "read") { assert.equal(p.ans, undefined); assert.deepEqual(p.cur, [...z.plays[z.order[z.sh - 1]]]); }
      if (z.phase === "judge" || z.phase === "vote") { assert.ok(p.ans.every(a => a.every(c => typeof c === "string"))); assert.equal(p.win, undefined); }
      if (z.key + z.rn + z.phase === lastKey) return false;
      lastKey = z.key + z.rn + z.phase;
      const k = G.key(), need = G.gaps(z.black);
      if (z.phase === "play") {
        two = two || need === 2;
        if (!opts.all) judges.push(z.jd);
        const mine = z.hands[0].slice(0, need), other = z.hands[1].slice(0, need);
        if (z.jd === 0) { G.act(0, k, mine); assert.equal(z.plays[0], undefined, "sędzia zagrał kartę"); return false; }
        if (z.pts[0] > 0 && !swapped) {
          const before = z.pts[0], old = z.hands[0].slice(); swapped = true;
          G.act(0, k, "swap"); assert.equal(z.pts[0], before - 1); assert.ok(z.hands[0].length === 10 && !old.some(c => z.hands[0].includes(c)));
          G.act(0, k, "swap"); assert.equal(z.pts[0], before - 1, "druga wymiana w tej samej rundzie");
        } else if (!z.pts[0]) { const old = z.hands[0].slice(); G.act(0, k, "swap"); assert.deepEqual([...z.hands[0]], [...old], "wymiana bez punktu"); }
        for (const bad of [other, [], mine.concat(mine), "x", null, [1]]) G.act(0, k, bad);
        G.act(0, "stary:klucz", mine); assert.equal(z.plays[0], undefined, "przyjęto złe zagranie");
        G.act(0, k, z.hands[0].slice(0, need)); G.act(0, k, z.hands[0].slice(2, 2 + need));
        assert.deepEqual([...z.plays[0]], [...z.hands[0].slice(2, 2 + need)], "nie można zmienić karty");
        assert.deepEqual([...G.priv(0).gz.pl], [...z.plays[0]]);
      }
      if (z.phase === "read" && z.jd === 0) G.act(1, k, "next"), assert.equal(z.sh, 1, "kartę odkrył ktoś inny niż sędzia");
      if (z.phase === "judge") {
        const bad = z.jd === 0 ? 1 : 0; G.act(bad, k, 0); assert.equal(z.phase, "judge", "wybrał ktoś inny niż sędzia");
        if (z.jd === 0) { G.act(0, k, 99); assert.equal(z.phase, "judge"); const sum = Object.values(z.pts).reduce((a, b) => a + b, 0), w = z.order[0]; G.act(0, k, 0);
          assert.equal(z.phase, "win"); assert.equal(Object.values(z.pts).reduce((a, b) => a + b, 0), sum + (w >= 0 ? 1 : 0)); }
      }
      if (z.phase === "vote" && z.order.includes(0)) { G.act(0, k, z.order.indexOf(0)); assert.equal(z.vote[0], undefined, "głos na siebie"); }
      return false;
    });
    assert.ok(done, "gra się nie skończyła");
    for (let i = 1; i < judges.length; i++) assert.equal(judges[i], (judges[i - 1] + 1) % 12, "zła kolejność sędziów");
    const b = G.board();
    assert.ok(b[0][1] >= 3 && b.every((x, i) => !i || b[i - 1][1] >= x[1]));
    assert.ok(biggest < 65536, "za duży stan: " + biggest);
    return {seen, biggest, rounds: S().gz.rn, two};
  }
  const a = await play({});
  for (const x of ["round", "play", "read", "judge", "win"]) assert.ok(a.seen.has(x), "brak etapu " + x);
  const b = await play({all: true, rando: true});
  assert.ok(b.seen.has("vote") && !b.seen.has("judge"));

  // Sędzia nie wybiera na czas: decydują wszyscy, a gra idzie dalej.
  Object.assign(S().cfg.gz, {all: false, rando: false});
  G.begin();
  S().gz.jd = 0;
  assert.ok(await advance(4 * 60 * 1000, () => S().gz.phase === "vote"), "brak głosowania po bierności sędziego");
  assert.equal(g().late, 1);
  assert.ok(await advance(2 * 60 * 1000, () => S().gz.phase === "round" || S().gz.phase === "final"));

  // Stos białych się kończy: odrzucone wracają, bez powtórek na rękach.
  Object.assign(S().cfg.gz, {goal: 15}); G.begin();
  S().gz.uw = deck.biale.map(G.id);
  const start = S().gz.rn;
  assert.ok(await advance(15 * 60 * 1000, () => S().gz.rn > start && S().gz.phase === "play"));
  const all = Object.values(S().gz.hands).flat();
  assert.equal(all.length, 120); assert.equal(new Set(all).size, 120, "powtórki po przetasowaniu");

  // „Treści 18+” wyłączone: cała gra tylko z talii z cenzurą, także po przetasowaniu; zmiana w trakcie działa od następnej gry.
  const mild = new Set([...deck.czarneLagodne, ...deck.bialeLagodne]), only = ok => {
    const z = S().gz; assert.ok(ok(z.black), z.black); for (const h of Object.values(z.hands)) for (const c of h) assert.ok(ok(c), c);
  };
  assert.equal(S().cfg.gz.adult, true);
  S().cfg.gz.adult = false; G.begin(); assert.equal(S().gz.mild, true); only(x => mild.has(x));
  S().cfg.gz.adult = true;
  for (let i = 0; i < 4; i++) { S().gz.hands = {}; G.deal(); only(x => mild.has(x)); }
  assert.equal(G.payload().cz, 1);
  const hard = new Set([...deck.czarne, ...deck.biale]); G.begin(); assert.equal(S().gz.mild, false); only(x => hard.has(x)); assert.equal(G.payload().cz, 0);

  // Ruletka: koło tylko w pierwszej rundzie i tylko z sędzią, a etap trwa dokładnie tyle, co animacja.
  assert.ok(G.spin(1, 0).wheel && !G.spin(2, 0).wheel && !G.spin(1, -1).wheel);
  for (const p of [G.spin(1, 0), G.spin(2, 0), G.spin(1, -1)]) assert.ok(p.from < p.end && p.card < p.end && p.end < p.ms && (!p.wheel || p.got < p.card));
  G.begin(); assert.equal(S().gz.t, G.spin(1, S().gz.jd).ms); assert.equal(G.payload().bk, S().gz.black);

  // Cel „Auto” maleje z liczbą graczy.
  const full = S().roster.slice(); S().cfg.gz.goal = 0;
  for (const [n, goal] of [[12, 3], [9, 3], [8, 4], [6, 5], [4, 7], [3, 7]]) { S().roster.length = n; G.begin(); assert.equal(S().gz.goal, goal, n + " graczy"); while (S().roster.length < 12) S().roster.push(full[S().roster.length]); }

  // Za mało graczy: gra nie startuje.
  S().gz = {phase: "setup"}; S().roster.length = 2; G.begin();
  assert.equal(S().gz.phase, "setup");
  console.log(`OK: 12 graczy, tajne ręce, sędzia (${a.rounds} rund) i głosowanie (${b.rounds} rund), największy stan ${Math.max(a.biggest, b.biggest)} B`);
})().catch(e => { console.error(e); process.exitCode = 1; });
