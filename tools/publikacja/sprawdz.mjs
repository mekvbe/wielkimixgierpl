// Sprawdza dist/ po zbudowaniu: blokadę domen, brak plików roboczych i komplet plików, które wczytuje strona.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../dist");
const read = p => fs.readFileSync(path.join(DIST, p), "utf8");
const all = fs.readdirSync(DIST, {recursive: true}).map(p => p.split(path.sep).join("/"));

const extra = all.filter(p => /^(tools|tests|\.git|\.github)(\/|$)|\.(md|cjs|mjs|py|yml|map)$|rules\.json$|\.DS_Store$/.test(p));
assert.deepEqual(extra, [], "pliki robocze w dist");

for (const p of ["index.html", "tv/index.html", "rodzina/proba.html"]) {
  const html = read(p), lock = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  const ok = hostname => {
    const ctx = {location: {hostname}, document: {addEventListener() {}}};
    ctx.window = ctx;
    vm.runInNewContext(lock, ctx);
    return !!ctx.__wmgOk;
  };
  for (const h of ["www.wielkimixgier.pl", "wielkimixgier.pl", "WWW.wielkimixgier.pl.", "localhost"]) assert.ok(ok(h), `${p}: ${h} powinien działać`);
  for (const h of ["example.com", "wielkimixgier.pl.example.com", "xwielkimixgier.pl", "kopia.github.io", "127.0.0.1", ""]) assert.ok(!ok(h), `${p}: ${h} powinien być zablokowany`);
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)) {
    if (/^https?:/.test(m[1])) continue;
    const file = path.posix.join(path.posix.dirname(p), m[1].split(/[?#]/)[0]);
    assert.ok(all.includes(file), `${p}: brak ${file}`);
  }
}
// Pliki wskazane w kodzie gry pełną ścieżką.
const code = all.filter(p => /\.(js|html)$/.test(p)).map(read).join("\n");
for (const [, p] of code.matchAll(/["'`]((?:audio|gz|mx|pm|rodzina|sfx|szczury)\/[\w./-]+\.(?:mp3|m4a|json|txt|jpg|png|webp|html))/g)) assert.ok(all.includes(p), `brak ${p}`);
assert.ok(!/^\s*\/\/ /m.test(read("index.html")), "komentarze w index.html");
console.log("OK: blokada domen, brak plików roboczych, komplet plików strony");
