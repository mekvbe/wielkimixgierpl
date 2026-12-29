// node tests/glupie-zdania.cjs. Pełna gra w Głupie zdania z botami, bez sieci i bez Firebase.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = p => fs.readFileSync(p, "utf8");

// Treści: jedna luka w zdaniach, dwie w „dwa”, żadnej w pytaniach, bez powtórek.
const deck = JSON.parse(read("gz/glupie-zdania.json"));
const gaps = s => s.split("___").length - 1;
for (const [key, n] of [["zdania",1],["zdania18",1],["dwa",2],["dwa18",2],["ktoZNas",0],["ktoZNas18",0],["odpowiedzi",0],["odpowiedzi18",0]]) {
  assert.ok(deck[key].length, key);
  for (const s of deck[key]) assert.equal(gaps(s), n, key + ": " + s);
  assert.equal(new Set(deck[key]).size, deck[key].length, "powtórki w " + key);
}
for (const f of deck.prawda) { assert.equal(gaps(f.z), 1, f.z); assert.ok(f.p && f.p.length <= 70, f.z); }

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
  fetch: async url => url === "gz/glupie-zdania.json" ? {ok: true, json: async () => deck} : {ok: false},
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
    window.gz={start:gzStart, act:gzAct, key:gzKey, board:gzBoard, canVote:gzCanVote, isTruth:gzIsTruth, deck:gzDeck, orderAll:GZ_ORDER,
      bots:addBots, begin(){ _S.app="gz"; gzStart(); }, engine:()=>becomeEngine()};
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
  const S = () => ctx.__wmg.S(), g = () => ctx.__wmg.payload().g;
  ctx.gz.bots(11);
  assert.equal(S().roster.length, 12);
  assert.ok(ctx.gz.deck("zdania").length > 40, "nie wczytano treści z pliku");
  S().cfg.gz.adult = true;
  assert.ok(ctx.gz.deck("zdania").length > 60, "talia 18+ nie działa");
  S().cfg.gz.adult = false;
  S().cfg.gz.per = 2;   // Ala nie odpowiada: jeden pojedynek może być walkowerem, drugi już nie

  // Prawda wpisana jako kłamstwo: rozpoznana mimo pisowni, zwykłe kłamstwa przechodzą.
  for (const [a, b] of [["łajka", "Łajka"], ["LAJKA!", "Łajka"], ["3 serca", "trzy serca"], ["w głowie", "głowie"], ["40 minut", "około 40 minut"]])
    assert.ok(ctx.gz.isTruth(a, b), a);
  for (const [a, b] of [["Burek", "Łajka"], ["cztery serca", "trzy serca"], ["w", "głowie"], ["", "głowie"], ["constructor", "głowie"], ["30 minut", "około 40 minut"]])
    assert.ok(!ctx.gz.isTruth(a, b), a);
  for (const f of deck.prawda) assert.ok(ctx.gz.isTruth(f.p, f.p), f.p);

  ctx.gz.begin();
  let tried = 0;
  const seen = new Set(); let biggest = 0, stale = "";
  const done = await advance(40 * 60 * 1000, () => {
    const z = S().gz, p = g(), k = p.k;
    biggest = Math.max(biggest, ctx.__wmg.bytes());
    if (z.phase === "final") return true;
    seen.add(z.mode + ":" + z.phase);
    if (z.mode === "liar" && z.phase === "write" && tried < 1) {
      tried++;
      ctx.gz.act(0, k, "moje kłamstwo"); assert.equal(z.ans[0], "moje kłamstwo");
      ctx.gz.act(0, k, " " + z.truth.toUpperCase() + " "); assert.equal(z.ans[0], undefined, "przyjęto prawdę jako kłamstwo");
      const q = JSON.parse(JSON.stringify(g()));
      assert.deepEqual(q.tr, [[0, 1]]); assert.ok(!q.dn.includes(0));
      assert.ok(!JSON.stringify(q).toLowerCase().includes(z.truth.toLowerCase()), "stan zdradza prawdę");
      ctx.gz.act(0, k, "inne kłamstwo"); assert.equal(z.ans[0], "inne kłamstwo");
    }
    if (z.mode === "liar" && z.phase === "vote") assert.equal(p.ans.filter(x => ctx.gz.isTruth(x, z.truth)).length, 1, "prawda na liście nie dokładnie raz");
    // Przed wynikiem stan nie może zdradzać autora, wyboru ani prawdy.
    if (z.phase === "guess") { assert.equal(p.au, undefined); assert.equal(p.hit, undefined); }
    if (z.phase === "pick") { assert.equal(p.ch, undefined); assert.equal(p.gs, undefined); }
    if (z.phase === "vote") {
      const kind = z.mode === "chain" ? "object" : "string";
      assert.ok(p.ans.length && p.ans.every(x => typeof x === kind && (kind === "string" || x.length === 2)));
      assert.ok(!JSON.stringify(p).includes("truth"));
      if (stale !== k) {
        stale = k;
        z.order.forEach((a, j) => { if (a >= 0 && z.mode !== "duel") assert.equal(ctx.gz.canVote(a, j), false, "głos na siebie"); });
        ctx.gz.act(0, "stary:klucz", 0);
        assert.equal(z.vote[0], undefined, "przyjęto spóźnioną akcję");
      }
    }
    return false;
  });
  assert.equal(tried, 1);
  assert.ok(done, "gra się nie skończyła");
  for (const x of ["who:write","who:guess","who:reveal","pick:pick","pick:reveal","liar:vote","liar:reveal","kzn:point","kzn:reveal","chain:write2","chain:vote","chain:reveal","duel:write","duel:vote","duel:reveal","best:vote","best:reveal","best:score"])
    assert.ok(seen.has(x), "brak etapu " + x);
  const board = ctx.gz.board();
  assert.equal(board.length, 12);
  assert.ok(board[0][1] > 0 && board.every((x, i) => !i || board[i - 1][1] >= x[1]));
  assert.deepEqual(JSON.parse(JSON.stringify(g().lb[0])), JSON.parse(JSON.stringify(board[0])));
  assert.ok(biggest < 65536, "za duży stan: " + biggest);

  // Za mało graczy albo brak rund: gra nie startuje.
  const all = ctx.gz.orderAll;
  S().gz = {phase: "setup"};
  all.forEach(m => S().cfg.gz[m] = false);
  ctx.gz.begin();
  assert.equal(S().gz.phase, "setup");
  all.forEach(m => S().cfg.gz[m] = true);
  S().roster.length = 2;
  ctx.gz.begin();
  assert.equal(S().gz.phase, "setup");
  console.log(`OK: 7 rund, 12 graczy, tajne odpowiedzi, talia 18+, największy stan ${biggest} B`);
})().catch(e => { console.error(e); process.exitCode = 1; });
