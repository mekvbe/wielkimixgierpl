// node tests/samouczek.cjs. Plansza z zasadami przed każdą grą: pytanie, pokazanie, start. Bez sieci.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = p => fs.readFileSync(p, "utf8");
const deck = JSON.parse(read("gz/karty.json"));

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
for (const f of ["silnik", "film", "gra", "postacie"]) vm.runInContext(read(`szczury/${f}.js`), ctx, {filename: f + ".js"});
const html = read("index.html").split("<script>").pop().split("</script>")[0];
assert.ok(html.includes("\n  route();"));
vm.runInContext(html
  .replace("var TEST = false;", "var TEST = true;")
  .replace("\n  route();", `
    renderHost=renderPhone=renderChips=wakeWant=paintLive=()=>{};
    window.tu={start:startGame, show:tutShow, go:tutGo, back:tutBack, step:tutStep, text:tutText, opts:tutOpts, svg:tutSvg, ac:TUT_AC, nb:tutNb, games:GAMES.map(g=>g.id), clean:sanitize, menu:toMenu,
      bots:addBots, teams:()=>{ _S.teams[0].m=[0,2,4]; _S.teams[1].m=[1,3,5]; }, engine:()=>becomeEngine()};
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
  if (!ctx.__wmg.engine()) ctx.tu.engine();
  await advance(300);
  const S = () => ctx.__wmg.S(), P = () => ctx.__wmg.payload(), U = ctx.tu;
  U.bots(5); U.teams();

  // Treść: każdy wariant ma 1-4 karty na stronie, osobny ekran „Kto wygrywa”, istniejące obrazki i żadnych dziur w tekście.
  const src = read("index.html"), arts = new Set([...src.slice(src.indexOf("function tutSvg"), src.indexOf("function InstructionIllustration")).matchAll(/^ {6}([a-z]\d+[a-z]?): \(\) =>/gm)].map(m => m[1]));
  let boards = 0;
  const check = (id, set = {}) => {
    const old = {...S().cfg[id]}; Object.assign(S().cfg[id], set);
    const text = JSON.parse(JSON.stringify(U.text(id, U.opts(id)))), {pages, win} = text;
    Object.assign(S().cfg[id], old);
    const holes = t => assert.ok(!/undefined|NaN|null|\b0 s\b/.test(t), id + ": " + t);
    assert.ok(pages.length >= 1, id);
    const used = new Set(), heads = new Set();
    for (const [title, steps] of pages){
      assert.equal(new Set(steps.map(x => U.ac[x[0]])).size, steps.length, `${id}: karty na stronie „${title}” mają ten sam kolor`);
      assert.ok(title.length >= 4 && title.length <= 20, id + ": " + title);
      assert.ok(steps.length >= 1 && steps.length <= 4, `${id}: ${steps.length} kart na stronie`);
      for (const [art, head, body] of steps) {
        assert.ok(arts.has(art), "brak obrazka " + art);
        assert.ok(!used.has(art) && !heads.has(head), id + ": powtórka " + head);
        used.add(art); heads.add(head);
        assert.ok(U.ac[art], "brak koloru karty " + art);
        // *gwiazdki* wyróżniają najważniejsze słowa: zawsze parami i w każdym opisie
        assert.ok(body.split("*").length % 2 === 1 && body.includes("*"), `${id}: ${head}: wyróżnienie`);
        const plain = body.replace(/\*/g, "");
        assert.ok(head.length <= 28 && plain.length >= 30 && plain.length <= 90, `${id}: ${head} (${plain.length})`);
        holes(head + body);
      }
    }
    assert.ok(win[0].length > 5 && win[0].length <= 50, id + ": " + win[0]);
    assert.ok(win[1].length >= 2 && win[1].length <= 4, id + ": punktacja");
    for (const [v, why, icon] of win[1]) { assert.ok(U.svg(icon).length > 40, `${id}: brak ikony ${icon}`); assert.ok(v.length <= 16 && why.length >= 5 && why.length <= 44, `${id}: ${v} ${why}`); holes(v + why); }
    boards++;
    return JSON.stringify(text);
  };
  for (const id of U.games) check(id);
  // Rysunki nie mają dziur ani urwanych szablonów, a krótkie słowa nie wiszą na końcu wiersza.
  for (const k of [...arts, "w1"]) { const g = U.svg(k); assert.ok(g.length > 40 && !/undefined|NaN|\$\{/.test(g), "obrazek " + k); }
  assert.equal(U.nb("Ser i kot w rurze, na czas 20 s"), "Ser i\u00a0kot w\u00a0rurze, na\u00a0czas 20\u00a0s");
  const differs = (id, a, b) => assert.notEqual(check(id, a), check(id, b), id + ": te same zasady mimo innych ustawień");
  differs("quiz", {mode: "team"}, {mode: "solo"});
  differs("gz", {all: false}, {all: true});
  differs("gz", {goal: 3}, {goal: 7});
  differs("gz", {swap: true}, {swap: false});
  differs("gz", {rando: true}, {rando: false});
  differs("pm", {rounds: 1}, {rounds: 3});
  differs("sz", {tryb: "C"}, {tryb: "H"});
  differs("ank", {buzz: true}, {buzz: false});
  differs("floor", {presenter: ""}, {presenter: "Ala"});
  differs("floor", {time: 25}, {time: 30});

  for (const id of U.games.filter(x => x !== "fam")) {
    // „Nie”: gra rusza od razu.
    S().browse = id; S().browseOn = S().cfgOpen = true;
    U.start(id);
    assert.ok(S().tut && S().tut.ask && S().app === "menu" && !P().tut, id + ": brak pytania");
    U.go();
    assert.ok(S().tut, id + ": podwójne dotknięcie nie może odpowiedzieć na pytanie");
    await advance(400);
    U.go();
    assert.ok(!S().tut && S().app === id, id + ": gra nie ruszyła po „Nie”");

    // „Tak” po rozegranej grze (rewanż): plansza, zegary stoją, potem start.
    S()[id].phase = id === "floor" ? "champion" : "final";
    U.start(id); await advance(400); U.show();
    const p = P();
    assert.equal(p.app, "menu"); assert.equal(p.tut.g, id); assert.ok(!p.g && !p.pv, id + ": wyciek stanu gry");
    assert.equal(U.clean(p).tut.g, id);
    // Strony: „Dalej” aż do ekranu „Kto wygrywa”, potem wstecz. Podwójne dotknięcie nie przeskakuje strony.
    const last = U.text(id, U.opts(id)).pages.length;
    U.step(1); assert.equal(P().tut.p, 0, id + ": podwójne dotknięcie");
    for (let i = 1; i <= last + 1; i++) { await advance(400); U.step(1); assert.equal(P().tut.p, Math.min(i, last), id); }
    assert.equal(U.clean(P()).tut.p, last);
    await advance(400); U.back();
    assert.equal(P().tut.p, last - 1, id + ": wstecz wraca o stronę");
    await advance(20000);
    assert.ok(S().tut && !S().tut.ask && P().tut, id + ": plansza zniknęła sama");
    U.go();
    assert.ok(!S().tut && S().app === id && !["final", "champion", "setup"].includes(S()[id].phase), id + ": gra nie ruszyła po planszy");
    assert.ok(!P().tut);
    U.menu(); await advance(100);
  }

  // Cofnięcie, wyjście do menu i za mało graczy po planszy.
  U.start("gz"); U.back(); assert.ok(!S().tut && S().app === "menu");
  U.start("gz"); U.menu(); assert.ok(!S().tut);
  U.start("gz"); await advance(400); U.show(); await advance(400);
  S().cfg.gz.goal = 5; const full = S().roster; S().roster = Array.from({length: 13}, (_, i) => full[i % 6]);
  U.go();
  assert.ok(!S().tut && S().app === "menu" && S().cfgOpen && S().browse === "gz", "za dużo graczy: powrót do ustawień");
  S().roster = full;
  // Uszkodzona wiadomość nie psuje TV.
  for (const tut of ["x", {g: "nie-ma"}, {}, 5]) assert.equal(U.clean({app: "menu", code: "MIX1", ros: [], tut}).tut, null);
  assert.equal(U.clean({app: "menu", ros: [], tut: {g: "gz"}}).tut.g, "gz");
  for (const [p, want] of [[99, 2], [-3, 0], ["x", 0]]) assert.equal(U.clean({app: "menu", ros: [], tut: {g: "gz", p}}).tut.p, want);

  console.log(`OK: samouczek w ${U.games.length} grach, sprawdzone plansze: ${boards}, pytanie, strony, start i cofnięcie`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
