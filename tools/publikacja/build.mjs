// Buduje wersję strony do publikacji w dist/: tylko pliki gry, zminifikowany kod, blokada obcych domen.
// Użycie: npm ci --prefix tools/publikacja && node tools/publikacja/build.mjs
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {transform} from "esbuild";
import {minify} from "terser";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "../.."), DIST = path.join(ROOT, "dist");

// localhost pozwala sprawdzić gotową wersję na własnym komputerze.
const DOMENY = ["www.wielkimixgier.pl", "wielkimixgier.pl", "localhost"];
const STRONY = ["index.html", "tv/index.html", "rodzina/proba.html"];
const ZASOBY = ["audio", "gz", "mx", "pm", "rodzina", "sfx", "szczury"];
const MEDIA = /\.(jpe?g|png|webp|gif|svg|mp3|m4a|ogg|wav|mp4|webm|woff2?|txt|json)$/;
const POMIN = /\.(md|js|css|html)$/; // kod trafia do dist tylko wtedy, gdy wczytuje go któraś strona
const NIEUZYWANE = new Set(["pm/dostepnosc.json"]);
const BIBLIOTEKI = /^(firebase\/|polyfills\.js$|qr\.js$)/; // cudzy kod kopiujemy bez zmian, razem z licencją
// Te skrypty nie ruszają pod obcym adresem.
const CHRONIONE = new Set(["firebase-config.js", "net-firebase.js"]);
const NOTA = "© 2026 WIELKIMIXGIERPL. Wszelkie prawa zastrzeżone. Kopiowanie i publikowanie bez zgody zabronione. Szczegóły: /licencja.txt";
const STOP = 'if(!window.__wmgOk)throw Error("Nieoficjalna kopia gry");\n';

const read = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const write = (p, data) => {
  const to = path.join(DIST, p);
  fs.mkdirSync(path.dirname(to), {recursive: true});
  fs.writeFileSync(to, data);
};
const skrot = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

// Bez toplevel i bez zmiany nazw pól: skrypty widzą się nawzajem przez zmienne globalne.
// ecma 5: Terser nie wprowadza nowszej składni, bo starsze telewizory by jej nie wczytały.
async function js(code, name) {
  const out = await minify({[name]: code}, {ecma: 5, compress: {passes: 2}, mangle: true, format: {comments: /@license|@preserve/i, inline_script: true}});
  return out.code;
}
// Tylko białe znaki i komentarze: reguły zapasowe dla starszych telewizorów muszą zostać.
const css = async code => (await transform(code, {loader: "css", minifyWhitespace: true, charset: "utf8", legalComments: "none"})).code.trim();

const blokada = await js(read("tools/publikacja/blokada.js").replaceAll("__DOMENY__", JSON.stringify(DOMENY.map(skrot))), "blokada.js");
const kod = new Set();

async function strona(p) {
  const html = read(p), parts = [];
  const lokalny = url => path.posix.join(path.posix.dirname(p), url.split(/[?#]/)[0]);
  let at = 0, guarded = false;
  const markup = s => s.replace(/\n\s*/g, "\n").replace(/\n+/g, "\n");
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    parts.push(markup(html.slice(at, m.index)));
    at = m.index + m[0].length;
    const [, tag, attrs, body] = m;
    if (!tag) continue;
    if (tag === "style") { parts.push(`<style${attrs}>${await css(body)}</style>`); continue; }
    const src = /\bsrc="([^"]+)"/.exec(attrs);
    if (src) {
      if (!/^https?:/.test(src[1])) kod.add(lokalny(src[1]));
      parts.push(m[0]);
      continue;
    }
    // Główny skrypt gry to ostatni skrypt strony.
    const last = html.indexOf("<script", at) < 0;
    parts.push(`<script${attrs}>${last ? STOP : ""}${await js(body, p)}</script>`);
  }
  parts.push(markup(html.slice(at)));
  const out = parts.join("")
    .replace(/<meta charset="utf-8">/i, m => { guarded = true; return `${m}<!-- ${NOTA} --><script>${blokada}</script>`; });
  if (!guarded) throw Error(`${p}: brak <meta charset="utf-8">, nie ma gdzie wstawić blokady`);
  for (const m of html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)) {
    const href = /\bhref="([^"]+)"/.exec(m[0])[1];
    if (!/^https?:/.test(href)) kod.add(lokalny(href));
  }
  write(p, out);
}

fs.rmSync(DIST, {recursive: true, force: true});
for (const p of STRONY) await strona(p);
for (const p of kod) {
  const src = read(p);
  if (BIBLIOTEKI.test(p)) write(p, src);
  else if (p.endsWith(".css")) write(p, await css(src));
  else write(p, `/* ${NOTA} */\n${CHRONIONE.has(p) ? STOP : ""}${await js(src, p)}`);
}

// Tylko pliki zapisane w repozytorium: robocze śmieci z dysku nie trafią na stronę.
const pliki = execFileSync("git", ["ls-files", "-z", "--", ...ZASOBY], {cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26}).split("\0").filter(Boolean);
for (const p of pliki) {
  if (POMIN.test(p) || NIEUZYWANE.has(p)) continue;
  if (!MEDIA.test(p)) throw Error(`Nieznany rodzaj pliku: ${p}. Dopisz go do MEDIA albo POMIN w build.mjs.`);
  if (p.endsWith(".json")) write(p, JSON.stringify(JSON.parse(read(p))));
  else { fs.mkdirSync(path.dirname(path.join(DIST, p)), {recursive: true}); fs.copyFileSync(path.join(ROOT, p), path.join(DIST, p)); }
}
write("licencja.txt", read("LICENSE"));
write("CNAME", read("CNAME"));
write(".nojekyll", "");

const size = p => (fs.statSync(path.join(DIST, p)).size / 1024).toFixed(0) + " KB";
console.log(`dist/: ${fs.readdirSync(DIST, {recursive: true}).length} pozycji, index.html ${size("index.html")} (źródło ${(Buffer.byteLength(read("index.html")) / 1024).toFixed(0)} KB)`);
