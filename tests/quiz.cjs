// node tests/quiz.cjs. Odczyt liczb wpisywanych w Quizie.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const src = fs.readFileSync("index.html", "utf8").match(/  function qzNum\(v, n\) \{[\s\S]*?\n  \}/)[0];
const qzNum = vm.runInNewContext("(" + src.trim() + ")");
for (const [text, answer, want] of [
  ["8.849", 8849, 8849], ["8849", 8849, 8849], ["8 849", 8849, 8849], ["1.000.000", 5, 1000000], ["1.234,5", 5, 1234.5],
  ["42.195", 42.195, 42.195], ["42,195", 42.195, 42.195], ["1.000.000", 42.195, 1000000],
  ["3.5", 3, 3.5], ["0.125", 1, .125], ["-5", 1, -5], ["36.", 36, 36], [8.849, 8849, 8.849], [365, 365, 365]
]) assert.equal(qzNum(text, answer), want, text + " przy odpowiedzi " + answer);
for (const bad of ["", " ", "-", ".", "abc", "1e5", "0x10", "Infinity", "1,2,3", null, undefined, [], {}])
  assert.ok(Number.isNaN(qzNum(bad, 1)), String(bad));
console.log("OK: odczyt liczb w Quizie");
